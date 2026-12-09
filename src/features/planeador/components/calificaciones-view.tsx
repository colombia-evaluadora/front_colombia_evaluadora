import { useState } from "react"
import { useQueryClient } from "@tanstack/react-query"

import { Button } from "@/components/ui/button"
import { LoadingLabel } from "@/components/offline/loading-label"
import { AccessibilityIcon } from "@/components/ui/icons"
import { useNotify } from "@/components/notice/notice-context"
import { getErrorMessage } from "@/lib/api-client"

import {
  type AsistenciaActividadInput,
  useAsistenciaActividadMutation,
} from "@/features/planeador/api/mutations/use-asistencia-actividad"
import { useCalificacionesQuery } from "@/features/planeador/api/query/use-calificaciones-query"
import { useRegistroResumenQuery } from "@/features/planeador/api/query/use-registro-resumen-query"
import type { Actividad } from "@/features/planeador/api/types/actividad"
import { todayDateOnly } from "@/features/academic-management/commons/utils/fechas"
import { ListaTarjetasFormativas } from "@/features/planeador/components/planilla/lista-tarjetas-formativas"
import { PlanillaCriterios } from "@/features/planeador/components/planilla/planilla-criterios"
import { CalificacionesCabecera } from "@/features/planeador/components/planilla/calificaciones-cabecera"
import { EliminarResultadosDialogos } from "@/features/planeador/components/planilla/eliminar-resultados-dialogos"
import { columnasDeInstrumento } from "@/features/planeador/components/planilla/celdas-criterio"
import { DialogAdaptacionEstudiante } from "@/features/planeador/components/planilla/dialog-adaptacion-estudiante"
import { SheetParticipacionesEstudiante } from "@/features/planeador/components/planilla/sheet-participaciones-estudiante"
import {
  detalleCapturado,
  etiquetaEstadoResultado,
  valorActualEstudiante,
} from "@/features/planeador/components/planilla/resultado-estudiante"
import { useInstrumentoActividadQuery } from "@/features/planeador/api/query/use-instrumento-actividad-query"
import type { CalificacionEstudiante } from "@/features/planeador/api/types/calificacion"
import { esActividadFormativa } from "@/features/planeador/lib/actividad-formativa"
import { planeadorKeys } from "@/features/planeador/api/query-keys"
import { invalidarRegistroResultados } from "@/features/planeador/api/mutations/invalidar-registro-resultados"
import { useEliminarResultados } from "@/features/planeador/hooks/use-eliminar-resultados"
import { usePeriodoCerrado } from "@/features/planeador/hooks/use-solicitud-periodo-cerrado"

interface CalificacionesViewProps {
  actividad: Actividad
}

export function CalificacionesView({ actividad }: CalificacionesViewProps) {
  const { data: calificaciones = [], isPending, isError, error, refetch } =
    useCalificacionesQuery(actividad.id, actividad.fechaInicio)
  const { data: resumen } = useRegistroResumenQuery(actividad.id)
  const queryClient = useQueryClient()
  const { notify } = useNotify()
  const formativa = esActividadFormativa(actividad)
  const actividadSinComenzar = actividad.fechaInicio > todayDateOnly()
  const [guardandoId, setGuardandoId] = useState<number | null>(null)
  const [adaptacionDe, setAdaptacionDe] = useState<CalificacionEstudiante | null>(null)
  const [participacionesDe, setParticipacionesDe] = useState<CalificacionEstudiante | null>(null)
  const { data: instrumento } = useInstrumentoActividadQuery(formativa ? undefined : actividad.id)
  const marcarAsistencia = useAsistenciaActividadMutation()
  const invalidarCalificaciones = () => invalidarRegistroResultados(queryClient, actividad.id)

  // El resumen del backend manda; mientras carga, la fecha de la actividad contra los periodos.
  const noCalificablePorFecha = usePeriodoCerrado(actividad.fechaCierre || actividad.fechaInicio)
  const periodoCerrado = resumen ? !resumen.periodoCalificable : noCalificablePorFecha
  const esRecuperacion = resumen?.esRecuperacion === true
  const tieneEspacio = resumen?.tieneEspacio === true
  const eliminar = useEliminarResultados(actividad.id)
  const hayAdaptaciones = calificaciones.some((c) => c.tieneAdaptacion)
  const conResultado = calificaciones.filter((c) => c.registrado === true && c.cursando !== false)
  const origenesRefuerzo = conResultado.filter((c) => c.esOrigenRefuerzo).map((c) => `${c.nombres} ${c.apellidos}`.trim())

  /** Asistencia de UN estudiante en esta actividad (Regla 73): no toca la
   *  Vista Asistencias. La excusa se adjunta allá; acá solo se refleja. */
  async function guardarAsistencia(pkTactividadEstudiante: number, tipo: AsistenciaActividadInput["tipo"]) {
    if (actividadSinComenzar) return
    setGuardandoId(pkTactividadEstudiante)
    try {
      await marcarAsistencia.mutateAsync({ pkTactividadEstudiante, tipo })
      // Se espera la recarga para que el select ya muestre el valor nuevo.
      await queryClient.invalidateQueries({ queryKey: planeadorKeys.actividad.calificaciones(actividad.id) })
      notify("Asistencia registrada.")
    } catch (error) {
      notify(getErrorMessage(error), { variant: "error" })
    } finally {
      setGuardandoId(null)
    }
  }

  if (isPending) {
    return (
      <div className="text-muted-foreground flex items-center justify-center gap-2 px-6 py-12 text-sm">
        <LoadingLabel>Cargando calificaciones…</LoadingLabel>
      </div>
    )
  }

  if (isError) {
    return (
      <div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
        <p className="text-red text-sm">{getErrorMessage(error)}</p>
        <Button variant="outline" color="neutral" size="sm" onClick={() => refetch()}>
          Reintentar
        </Button>
      </div>
    )
  }

  if (calificaciones.length === 0) {
    return (
      <div className="text-muted-foreground px-6 py-12 text-center text-sm">
        Esta actividad todavía no tiene estudiantes asignados.
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      <CalificacionesCabecera
        actividad={actividad}
        resumen={resumen}
        periodoCerrado={periodoCerrado}
        onEliminarTodos={() => eliminar.pedir({ tipo: "todos" }, origenesRefuerzo)}
      />
      {!formativa ? (
        <PlanillaCriterios
          actividad={actividad}
          estudiantes={calificaciones}
          periodoCerrado={periodoCerrado}
          esRecuperacion={esRecuperacion}
          periodoNombre={resumen?.periodoNombre ?? null}
          tieneEspacio={tieneEspacio}
          onEliminar={(e) => eliminar.pedir({ tipo: "uno", estudiante: e })}
          onVerAdaptacion={setAdaptacionDe}
          onVerParticipaciones={setParticipacionesDe}
          onGuardado={invalidarCalificaciones}
        />
      ) : (
        <ListaTarjetasFormativas
          actividad={actividad}
          estudiantes={calificaciones}
          guardandoId={guardandoId}
          actividadSinComenzar={actividadSinComenzar}
          periodoCerrado={periodoCerrado}
          tieneEspacio={tieneEspacio}
          onGuardado={invalidarCalificaciones}
          onGuardarAsistencia={guardarAsistencia}
          onEliminar={(e) => eliminar.pedir({ tipo: "uno", estudiante: e })}
          onVerAdaptacion={setAdaptacionDe}
          onVerParticipaciones={setParticipacionesDe}
        />
      )}
      {formativa && hayAdaptaciones && (
        <p className="text-muted-foreground flex items-center gap-1.5 text-xs">
          <AccessibilityIcon className="text-primary size-4" />
          Adaptación activa: el estudiante tiene una versión modificada del instrumento.
        </p>
      )}
      <EliminarResultadosDialogos
        eliminar={eliminar}
        actividad={actividad}
        resumen={resumen}
        cantidad={conResultado.length}
        periodoCerrado={periodoCerrado}
        valorActual={(id) => {
          const e = calificaciones.find((c) => c.id === id)
          return e ? valorActualEstudiante(e, actividad) || etiquetaEstadoResultado(e.estadoResultado) : ""
        }}
        detalleActual={(id) => {
          const e = calificaciones.find((c) => c.id === id)
          if (!e) return ""
          const total = valorActualEstudiante(e, actividad) || etiquetaEstadoResultado(e.estadoResultado)
          return [detalleCapturado(columnasDeInstrumento(instrumento), e.notas), total].filter(Boolean).join(", ")
        }}
      />
      <DialogAdaptacionEstudiante
        open={adaptacionDe != null}
        estudiante={adaptacionDe ? `${adaptacionDe.nombres} ${adaptacionDe.apellidos}`.trim() : ""}
        actividad={actividad.nombre}
        adaptaciones={adaptacionDe?.adaptaciones ?? []}
        onCerrar={() => setAdaptacionDe(null)}
      />
      <SheetParticipacionesEstudiante
        estudiante={
          participacionesDe
            ? { id: participacionesDe.id, nombre: `${participacionesDe.nombres} ${participacionesDe.apellidos}`.trim() }
            : null
        }
        onCerrar={() => setParticipacionesDe(null)}
      />
    </div>
  )
}
