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
import { DialogosRevisionCuestionario } from "@/features/planeador/components/cuestionario-revision/dialogos-revision-cuestionario"
import { RevisionCuestionarioView } from "@/features/planeador/components/cuestionario-revision/revision-cuestionario-view"
import type { RegistroEstudiante } from "@/features/planeador/components/cuestionario-revision/acciones-cuestionario"
import { DialogCorregirResultado } from "@/features/planeador/components/planilla/dialog-corregir-resultado"
import { useEstadoResultadoEstudiante } from "@/features/planeador/hooks/use-estado-resultado-estudiante"
import { useOnlineOnly } from "@/lib/offline/use-online-only"
import { useEliminarResultados } from "@/features/planeador/hooks/use-eliminar-resultados"
import { useRevisionCuestionario } from "@/features/planeador/hooks/use-revision-cuestionario"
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
  const [asistenciaPendiente, setAsistenciaPendiente] = useState<AsistenciaActividadInput | null>(null)
  const [adaptacionDe, setAdaptacionDe] = useState<CalificacionEstudiante | null>(null)
  const [participacionesDe, setParticipacionesDe] = useState<CalificacionEstudiante | null>(null)
  const { data: instrumento } = useInstrumentoActividadQuery(formativa ? undefined : actividad.id)
  const marcarAsistencia = useAsistenciaActividadMutation()
  const invalidarCalificaciones = () => invalidarRegistroResultados(queryClient, actividad.id)

  // El resumen del backend manda; mientras carga, la fecha de la actividad contra los periodos.
  const noCalificablePorFecha = usePeriodoCerrado(actividad.fechaCierre || actividad.fechaInicio)
  const periodoCerrado = resumen ? !resumen.periodoCalificable : noCalificablePorFecha
  const tieneCuestionario = calificaciones.some((c) => c.notaPorCuestionario === true)
  const cuestionario = useRevisionCuestionario({ actividadId: actividad.id, habilitado: tieneCuestionario, periodoCerrado })
  const esRecuperacion = resumen?.esRecuperacion === true
  const tieneEspacio = resumen?.tieneEspacio === true
  const eliminar = useEliminarResultados(actividad.id)
  const enLinea = useOnlineOnly()
  const estado = useEstadoResultadoEstudiante({ actividadId: actividad.id, periodoCerrado, esRecuperacion })
  const registro: RegistroEstudiante = {
    estudianteDe: (pk) => calificaciones.find((c) => c.id === pk),
    tieneEspacio,
    sinRed: enLinea,
    ocupado: estado.guardando,
    pedirEstado: estado.pedir,
    onEliminar: (e) => eliminar.pedir({ tipo: "uno", estudiante: e }),
    onVerParticipaciones: setParticipacionesDe,
  }
  const hayAdaptaciones = calificaciones.some((c) => c.tieneAdaptacion)
  const conResultado = calificaciones.filter((c) => c.registrado === true && c.cursando !== false)
  const origenesRefuerzo = conResultado.filter((c) => c.esOrigenRefuerzo).map((c) => `${c.nombres} ${c.apellidos}`.trim())

  /** Asistencia de UN estudiante en esta actividad (Regla 73): no toca la
   *  Vista Asistencias. La excusa se adjunta allá; acá solo se refleja. */
  async function guardarAsistencia(
    pkTactividadEstudiante: number,
    tipo: AsistenciaActividadInput["tipo"],
    motivo?: string,
  ) {
    if (actividadSinComenzar) return
    // Con el periodo No calificable el cambio va a aprobación y exige motivo.
    if (periodoCerrado && !motivo) {
      setAsistenciaPendiente({ pkTactividadEstudiante, tipo })
      return
    }
    setGuardandoId(pkTactividadEstudiante)
    try {
      await marcarAsistencia.mutateAsync({ pkTactividadEstudiante, tipo, motivo })
      // Se espera la recarga para que el select ya muestre el valor nuevo.
      await queryClient.invalidateQueries({ queryKey: planeadorKeys.actividad.calificaciones(actividad.id) })
      notify(motivo ? "Corrección enviada a aprobación del Supervisor de sede." : "Asistencia registrada.")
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
      {tieneCuestionario ? (
        <RevisionCuestionarioView
          control={cuestionario}
          registro={registro}
          conAprobacion={esRecuperacion || calificaciones.some((c) => c.estadoAprobacion != null)}
        />
      ) : !formativa ? (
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
      <DialogosRevisionCuestionario control={cuestionario} />
      <DialogCorregirResultado
        open={estado.pendiente != null}
        enviando={estado.guardando}
        descripcion={
          <p>
            {periodoCerrado
              ? `El ${resumen?.periodoNombre ?? "periodo"} ya está No calificable.`
              : "Esta recuperación ya fue revisada por el Supervisor de sede."}{" "}
            La corrección de{" "}
            {estado.pendiente ? `${estado.pendiente.estudiante.nombres} ${estado.pendiente.estudiante.apellidos}`.trim() : ""} en el
            estado del resultado ({etiquetaEstadoResultado(estado.pendiente?.estudiante.estadoResultado)} →{" "}
            {etiquetaEstadoResultado(estado.pendiente?.estado)}) necesita la aprobación del Supervisor de sede. Mientras tanto, sigue
            vigente el valor anterior.
          </p>
        }
        onEnviar={estado.confirmar}
        onCancelar={estado.cancelar}
      />
      <DialogCorregirResultado
        open={asistenciaPendiente != null}
        enviando={marcarAsistencia.isPending}
        descripcion={
          <p>
            El {resumen?.periodoNombre ?? "periodo"} ya está No calificable. El cambio de asistencia necesita la aprobación
            del Supervisor de sede. Mientras tanto, sigue vigente el valor anterior.
          </p>
        }
        onEnviar={(motivo) => {
          const p = asistenciaPendiente
          setAsistenciaPendiente(null)
          if (p) void guardarAsistencia(p.pkTactividadEstudiante, p.tipo, motivo)
        }}
        onCancelar={() => setAsistenciaPendiente(null)}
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
