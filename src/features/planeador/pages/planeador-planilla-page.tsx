import { useRef, useState } from "react"
import { Link, useNavigate } from "@tanstack/react-router"

import { Button } from "@/components/ui/button"
import { NoticeProvider } from "@/components/notice/notice-context"
import { getErrorMessage } from "@/lib/api-client"
import { Field, FieldLabel } from "@/components/ui/field"
import { SearchQueryBar } from "@/components/search/search-query-bar"
import { LoadingLabel } from "@/components/offline/loading-label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  TableScreen,
  TableScreenActions,
  TableScreenBody,
  TableScreenHeader,
  TableScreenTitle,
  TableScreenToolbar,
} from "@/components/layout/table-screen"
import {
  CheckIcon,
  InboxIcon,
  WarningCircleIcon,
  PlusCircleIcon,
  SpinnerIcon,
} from "@/components/ui/icons"
import { paths } from "@/config/paths"

import {
  FiltroPlanillaCascada,
  type FiltroPlanillaValue,
} from "@/features/planeador/components/forms/filtro-planilla-cascada"
import { usePlanillaColumnasQuery } from "@/features/planeador/api/query/use-planilla-columnas-query"
import { usePlanillaCalificacionesQuery } from "@/features/planeador/api/query/use-planilla-calificaciones-query"
import {
  useAgrupacionPlanillaOptionsQuery,
  type AgrupacionPlanillaKey,
} from "@/features/planeador/api/query/use-agrupacion-planilla-catalog"
import { useUnidadInstrumentoLabel } from "@/features/planeador/lib/unidad-instrumento-label"
import {
  ROTULO_ACTIVIDAD_FALLBACK,
  rotuloEnMinuscula,
  useRotuloActividadQuery,
} from "@/features/planeador/api/query/use-rotulo-actividad-query"
import {
  CalificarActividadBulk,
  type EstadoGuardar,
} from "@/features/planeador/components/planilla/calificar-actividad-bulk"
import { DialogCorregirResultado } from "@/features/planeador/components/planilla/dialog-corregir-resultado"
import { DialogSolicitudEnviada } from "@/features/planeador/components/planilla/dialogs-solicitud-periodo-cerrado"
import { PlanillaGrid } from "@/features/planeador/components/planilla/planilla-grid"
import type { PlanillaColumna } from "@/features/planeador/api/types/planilla"
import { usePlaneadorSoloLectura } from "@/features/planeador/hooks/use-planeador-solo-lectura"
import { useSolicitudPeriodoCerrado } from "@/features/planeador/hooks/use-solicitud-periodo-cerrado"
import { DatosDelBadge } from "@/components/offline/datos-del-badge"
import { OfflineEmptyState } from "@/components/offline/offline-empty-state"
import { TTL_OFFLINE } from "@/lib/offline/query-meta"
import { isOfflineWithoutData } from "@/lib/offline/query-status"
import { useConnectivity } from "@/lib/offline/use-connectivity"
import { useOfflineWritable } from "@/lib/offline/outbox/hooks"

const VER_POR_FALLBACK: { key: AgrupacionPlanillaKey; label: string }[] = [
  { key: "actividad", label: "Actividades" },
  { key: "unidad", label: "Unidad" },
]
type VerPorOption = AgrupacionPlanillaKey

/**
 * "Planilla de calificación": grilla de notas por estudiante, con una
 * columna por actividad del Grado/Grupo/Asignatura/Periodo elegidos en
 * "Filtro". Columnas y celdas salen de los endpoints reales
 * (`/planilla/columnas`, `/planilla/calificaciones`) — el backend ya trae
 * el cruce grado/grupo/asignatura y las notas/definitiva calculadas, así
 * que acá no se recalcula nada; solo se filtra por texto y por rango de
 * fechas del periodo elegido (el endpoint no acepta esos dos como filtro
 * propio).
 *
 * Guardar una nota (celda a celda o en bloque) pega directo contra el
 * backend desde `CeldaNotaPopover`/`CalificarActividadBulk` — no hay
 * overrides locales: al guardar se invalida la query y la grilla vuelve a
 * traer la verdad del servidor.
 */
export function PlaneadorPlanillaPage() {
  const { puedeCrear, puedeEditar } = usePlaneadorSoloLectura()
  const navigate = useNavigate()
  const [verPor, setVerPor] = useState<VerPorOption>("actividad")
  const [buscar, setBuscar] = useState("")
  const [filtro, setFiltro] = useState<FiltroPlanillaValue | null>(null)
  const [columnaEnBulk, setColumnaEnBulk] = useState<PlanillaColumna | null>(null)
  // Estado del "Guardar" que reporta la vista de calificar masivo (null = sin cambios).
  const [estadoGuardarBulk, setEstadoGuardarBulk] = useState<EstadoGuardar | null>(null)
  const guardarBulkRef = useRef<(() => void) | null>(null)

  // Periodo cerrado (estado distinto de "1" Calificable): las notas se
  // acumulan y se envían juntas; el backend abre la solicitud (Regla 55).
  const periodoCerrado = filtro != null && filtro.periodoEvaluacion.estado !== "1"
  // "Guardar" (bulk o solicitud de periodo cerrado) va al servidor (§7.5).
  // Fase 2: "Guardar" (bloque y solicitud de periodo cerrado) se encola sin red.
  const soloEnLinea = useOfflineWritable()
  const solicitud = useSolicitudPeriodoCerrado()
  const { cambios, agregarCambio } = solicitud

  function cambiarFiltro(next: FiltroPlanillaValue | null) {
    solicitud.limpiarCambios()
    setFiltro(next)
  }

  const { data: verPorOptions } = useAgrupacionPlanillaOptionsQuery()
  // El catálogo `AGRUPACION_PLANILLA` etiqueta la opción como "Actividades" a
  // secas, pero acá SÍ se conoce el grado (una vez elegido el filtro), así
  // que se pisa con el rótulo real de ESE grado — nunca "Actividad" fijo.
  const { data: rotuloActividad } = useRotuloActividadQuery(filtro?.gradoId, filtro?.asignaturaId)
  const rotulo = rotuloActividad?.rotulo ?? ROTULO_ACTIVIDAD_FALLBACK
  const rotuloUnidad = useUnidadInstrumentoLabel(filtro?.gradoId)
  const opcionesVerPor = (verPorOptions?.length ? verPorOptions : VER_POR_FALLBACK).map((option) =>
    option.key === "actividad" ? { ...option, label: rotulo } : { ...option, label: rotuloUnidad },
  )

  // Recién con Grado, Grupo Y Asignatura elegidos hay contra qué pedir
  // columnas/calificaciones reales — antes de eso no tiene sentido pegarle
  // al backend adivinando.
  const params = filtro
    ? {
        grupoId: filtro.grupoId,
        asignaturaId: filtro.asignaturaId,
        gradoId: filtro.gradoId,
        periodoId: filtro.periodoEvaluacion.id,
      }
    : null

  const { data: todasLasColumnas = [], isPending: isPendingColumnas } = usePlanillaColumnasQuery(params)
  const {
    data: calificacionesResult,
    isPending: isPendingCalificaciones,
    error: errorCalificaciones,
    refetch: refetchCalificaciones,
    dataUpdatedAt: calificacionesUpdatedAt,
    fetchStatus: fetchStatusCalificaciones,
    isError: isErrorCalificaciones,
  } = usePlanillaCalificacionesQuery(params)
  const { status: conectividad } = useConnectivity()
  // Sin red y sin la planilla de este grupo guardada en el equipo (tarea 4.2).
  const sinDatosOffline =
    filtro !== null &&
    isOfflineWithoutData(
      { data: calificacionesResult, fetchStatus: fetchStatusCalificaciones, isError: isErrorCalificaciones },
      conectividad,
    )
  const filas = calificacionesResult?.rows ?? []
  const cargandoPlanilla = filtro !== null && !sinDatosOffline && (isPendingColumnas || isPendingCalificaciones)

  const columnas = (() => {
    if (!filtro) return []
    const term = buscar.trim().toLowerCase()
    return todasLasColumnas.filter((columna) => {
      if (!term) return true
      const campo = verPor === "unidad" ? (columna.unidad ?? "") : columna.titulo
      return campo.toLowerCase().includes(term)
    })
  })()

  const columnaIds = new Set(columnas.map((c) => c.pkTactividad))
  const filasFiltradas = filas.map((fila) => ({
        ...fila,
        celdas: fila.celdas.filter((celda) => columnaIds.has(celda.pkTactividad)),
      }))

  // Solo los asignados a la actividad: un no asignado no se califica.
  const estudiantesEnBulk = filas
    .filter((fila) => {
      if (!columnaEnBulk) return true
      const celda = fila.celdas.find((c) => c.pkTactividad === columnaEnBulk.pkTactividad)
      return celda != null && celda.estado !== "NO_ASIGNADA"
    })
    .map((fila) => ({
    id: fila.pkTestudiante,
    matriculaId: fila.pkTmatricula,
    nombres: fila.nombreEstudiante,
    apellidos: "",
  }))

  return (
    <NoticeProvider>
      <TableScreen>
        <TableScreenHeader>
          {/* «← Planeador» es la miga del título (regla de UI: el regreso no va como botón en la barra). */}
          <TableScreenTitle
            ruta="Planeador"
            onVolver={() => navigate({ to: paths.app.planeadorActividades.getHref() })}
          >
            Planilla de calificación
          </TableScreenTitle>

          {periodoCerrado && (
            <div
              role="status"
              className="border-orange-stroke bg-orange-22 text-orange mx-(--screen-spacing) mt-4 flex min-h-8 items-center gap-3 rounded-md border px-4 py-1 text-sm font-semibold"
            >
              <WarningCircleIcon className="size-5 shrink-0" />
              Periodo cerrado
            </div>
          )}

          <DatosDelBadge
            updatedAt={calificacionesUpdatedAt}
            ttl={TTL_OFFLINE.grupo}
            className="mx-(--screen-spacing) mt-4"
          />

          {/* Contexto de la planilla (como Sede/Año/Jornada en Informes): sin él no hay nada que mostrar. */}
          <div className="flex flex-wrap items-end gap-4 px-(--screen-spacing) pt-4">
            <Field variant="outlined" className="w-full sm:w-48">
              <FieldLabel>Ver por</FieldLabel>
              <Select value={verPor} onValueChange={(v) => v && setVerPor(v as VerPorOption)}>
                <SelectTrigger>
                  <SelectValue>
                    {(v) => opcionesVerPor.find((o) => o.key === v)?.label ?? rotulo}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {opcionesVerPor.map((option) => (
                    <SelectItem key={option.key} value={option.key}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>

            <Field variant="outlined" className="w-full sm:w-[28rem]">
              <FieldLabel>Filtro</FieldLabel>
              <FiltroPlanillaCascada value={filtro} onChange={cambiarFiltro} />
            </Field>
          </div>

          {/* Buscador común a la izquierda y acciones al final (CLAUDE.md §13): Guardar (solo con cambios) con
              borde y «Nueva actividad», el primario, al final. Con una columna en edición masiva, Guardar es la
              única acción y va como primario. */}
          <TableScreenToolbar>
            <SearchQueryBar
              id="buscar-planilla"
              label={verPor === "unidad" ? `Buscar por ${rotuloUnidad.toLowerCase()}` : `Buscar por ${rotuloEnMinuscula(rotulo)}`}
              placeholder={verPor === "unidad" ? `Buscar ${rotuloUnidad.toLowerCase()}` : `Buscar ${rotuloEnMinuscula(rotulo)}`}
              value={buscar}
              onValueChange={setBuscar}
              onClearAll={() => setBuscar("")}
              activeFilterCount={0}
            />
            <TableScreenActions>
              {puedeEditar &&
                (columnaEnBulk
                  ? estadoGuardarBulk && (
                    <Button
                      color="primary"
                      size="sm"
                      variant="fill"
                      disabled={estadoGuardarBulk.disabled || estadoGuardarBulk.guardando || soloEnLinea.disabled}
                      title={soloEnLinea.tooltip ?? undefined}
                      onClick={() => guardarBulkRef.current?.()}
                    >
                      {estadoGuardarBulk.guardando && (
                        <SpinnerIcon className="animate-spin" data-icon="inline-start" />
                      )}
                      Guardar
                    </Button>
                    )
                  : cambios.size > 0 && (
                    <Button
                      color="neutral"
                      size="sm"
                      variant="outline"
                      disabled={soloEnLinea.disabled}
                      title={soloEnLinea.tooltip ?? undefined}
                      onClick={solicitud.pedirConfirmacion}
                    >
                      <CheckIcon data-icon="inline-start" />
                      Guardar
                    </Button>
                    ))}
              {!columnaEnBulk && puedeCrear && (
                <Button
                  color="primary"
                  size="sm"
                  variant="fill"
                  nativeButton={false}
                  render={<Link to={paths.app.planeadorActividadCrear.getHref()} />}
                >
                  <PlusCircleIcon data-icon="inline-start" />
                  Nueva {rotuloEnMinuscula(rotulo)}
                </Button>
              )}
            </TableScreenActions>
          </TableScreenToolbar>
        </TableScreenHeader>

        <TableScreenBody>
          {!filtro && (
            <div className="flex flex-col items-center justify-center gap-3 py-24 text-center">
              <InboxIcon className="size-10 text-muted-foreground" />
              <p className="text-muted-foreground text-sm">Seleccione grado, grupo o asignatura</p>
            </div>
          )}

          {filtro && !columnaEnBulk && cargandoPlanilla && (
            <div className="text-muted-foreground flex items-center justify-center gap-2 py-24 text-sm">
              <LoadingLabel>Cargando planilla…</LoadingLabel>
            </div>
          )}

          {/* Sin esto un error se veía como "sin estudiantes asignados". */}
          {filtro && !columnaEnBulk && sinDatosOffline && (
            <OfflineEmptyState kind="sinDatosGuardados" onRetry={() => refetchCalificaciones()} />
          )}

          {filtro && !columnaEnBulk && !cargandoPlanilla && !sinDatosOffline && errorCalificaciones && (
            <div className="flex flex-col items-center gap-2 py-24 text-center">
              <p className="text-red text-sm">{getErrorMessage(errorCalificaciones)}</p>
              <Button variant="outline" color="neutral" size="sm" onClick={() => refetchCalificaciones()}>
                Reintentar
              </Button>
            </div>
          )}

          {filtro && !columnaEnBulk && !cargandoPlanilla && !sinDatosOffline && !errorCalificaciones && (
            <PlanillaGrid
              columnas={columnas}
              verPor={verPor}
              filas={filasFiltradas}
              onAbrirBulk={setColumnaEnBulk}
              gradoId={filtro.gradoId}
              cambios={periodoCerrado ? cambios : undefined}
              onCambio={periodoCerrado ? agregarCambio : undefined}
            />
          )}

          {filtro && columnaEnBulk && (
            <CalificarActividadBulk
              actividadId={columnaEnBulk.pkTactividad}
              titulo={columnaEnBulk.titulo}
              fecha={columnaEnBulk.fechaInicio}
              estudiantes={estudiantesEnBulk}
              onVolver={() => setColumnaEnBulk(null)}
              onEstadoGuardar={setEstadoGuardarBulk}
              guardarRef={guardarBulkRef}
              periodoCerrado={periodoCerrado}
            />
          )}
        </TableScreenBody>
      </TableScreen>

      <DialogCorregirResultado
        descripcion={<p>El periodo ya está No calificable. Las correcciones necesitan la aprobación del Supervisor de sede. Mientras tanto, siguen vigentes los valores anteriores.</p>}
        open={solicitud.confirmando}
        enviando={solicitud.enviando}
        onEnviar={solicitud.enviarSolicitud}
        onCancelar={solicitud.cancelarConfirmacion}
      />
      <DialogSolicitudEnviada open={solicitud.enviada} onCerrar={solicitud.cerrarEnviada} />
    </NoticeProvider>
  )
}
