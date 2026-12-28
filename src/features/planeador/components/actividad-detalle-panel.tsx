import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  AccessibilityIcon,
  ArrowLeftIcon,
  ClipboardCheckIcon,
  EyeIcon,
  InfoIcon,
  PencilIcon,
  CheckSquareOffsetIcon,
  WarningCircleIcon,
} from "@/components/ui/icons"
import { articuloDefinidoRotulo } from "@/features/academic-management/commons/utils/rotulos"
import {
  ROTULO_ACTIVIDAD_FALLBACK,
  rotuloEnMinuscula,
} from "@/features/planeador/api/query/use-rotulo-actividad-query"
import { primeraMayuscula } from "@/features/planeador/lib/calendario-niveles"
import { formatDate } from "@/features/academic-management/commons/utils/fechas"
import { LoadingLabel } from "@/components/offline/loading-label"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { Link } from "@tanstack/react-router"
import { paths } from "@/config/paths"

import { useConfiguracionEspacioQuery } from "@/features/comunicaciones/espacios/api/query/use-espacios-query"
import { useActividadDetalleQuery } from "@/features/planeador/api/query/use-actividad-detalle-query"
import { CalificacionesAprobacionView } from "@/features/planeador/components/calificaciones-aprobacion-view"
import { CalificacionesView } from "@/features/planeador/components/calificaciones-view"
import { DetailSections } from "@/features/planeador/components/detail-sections"
import { DialogDeleteActividad } from "@/features/planeador/components/dialogs/dialog-delete-actividad"
import { ValidacionCoordinadorFooter } from "@/features/planeador/components/validacion-coordinador"
import { esActividadFormativa } from "@/features/planeador/lib/actividad-formativa"
import { usePlaneadorSoloLectura } from "@/features/planeador/hooks/use-planeador-solo-lectura"
import { getErrorMessage } from "@/lib/api-client"
import { useOnlineOnly } from "@/lib/offline/use-online-only"
import { motivoNoEditable } from "@/features/planeador/lib/actividad-editable"

const ACCIONES = [
  { id: "marcar", label: "Marcar", Icon: CheckSquareOffsetIcon },
  { id: "aprobar", label: "Aprobar", Icon: ClipboardCheckIcon },
] as const

// "Marcar" se muestra como "Registrar resultados"; "Aprobar" nunca aplica a formativa.
function labelFor(id: string, label: string): string {
  if (id === "marcar") return "Registrar resultados"
  if (id === "aprobar") return "Calificar múltiple"
  return label
}

interface ActividadDetallePanelProps {
  actividadId: number
  /** "info" detalle, "grades" calificaciones (Marcar), "approval" aprobación bulk (Aprobar). */
  mode: "info" | "grades" | "approval"
  /** Cierra el panel y devuelve el calendario a la columna derecha. */
  onClose: () => void
  /** Pasa a `mode="grades"` (chulito Marcar). */
  onShowGrades: () => void
  /** Pasa a `mode="approval"` (Aprobar). */
  onShowApproval: () => void
  /** Abre el detalle de otra actividad (el Refuerzo). */
  onAbrirActividad?: (id: number) => void
}

/** Detalle embebido en lugar del calendario; consulta `/detalle/:id` porque el listado no trae todas las secciones. */
export function ActividadDetallePanel({
  actividadId,
  mode,
  onClose,
  onShowGrades,
  onShowApproval,
  onAbrirActividad,
}: ActividadDetallePanelProps) {
  // Plan offline §8.8: en `?modo=approval` se puede revisar sin red, no decidir.
  const aprobacionSinRed = useOnlineOnly(
    "Las aprobaciones necesitan conexión. Puedes revisarlas, pero no decidir sin internet.",
  )
  const { data: actividad, isPending, isError, error, refetch } = useActividadDetalleQuery(actividadId)
  const { puedeEditar, puedeVer, soloLectura, viendoOtroDocente } = usePlaneadorSoloLectura()
  // Solo lectura (Coordinador o Regla 37): el link abre sin editar. Planeador de otro docente: sin link,
  // la edición no conoce `?docente=` y a un Super Admin le abriría el form editable.
  const bloqueoEdicion = motivoNoEditable(actividad)
  const rotuloEjecucion = actividad?.rotuloEjecucion ?? ROTULO_ACTIVIDAD_FALLBACK
  const editable = puedeEditar && !bloqueoEdicion
  // En solo lectura, `?modo=grades|approval` también muestra el detalle.
  const enDetalle = mode === "info" || soloLectura
  // Solo si la actividad tiene espacio y el visor tiene acceso; si no, el backend responde "sin espacio".
  const { data: configEspacio } = useConfiguracionEspacioQuery(actividadId)
  // Bloqueada por una regla (ACT.3): sin Modificar; el aviso dice por qué.
  const accionEditar = editable ? "Modificar" : !bloqueoEdicion && (puedeEditar || (puedeVer && !viendoOtroDocente)) ? "Ver" : null
  const tooltipEditar = bloqueoEdicion && puedeEditar
    ? bloqueoEdicion
    : actividad
      ? `${accionEditar} ${actividad.nombre}`
      : accionEditar

  return (
    // `flex-1` y no `h-full`: el padre acota con `max-h`, contra el que `height: 100%` no resuelve.
    <div className="flex min-h-0 flex-1 flex-col rounded-md border bg-card">
      <div className="bg-muted/10 flex items-center justify-between gap-2 border-b p-3">
        <div className="flex min-w-0 items-center gap-2">
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="ghost"
                  color="neutral"
                  size="icon-sm"
                  onClick={onClose}
                  aria-label="Cerrar detalle"
                />
              }
            >
              <ArrowLeftIcon className="size-6" />
            </TooltipTrigger>
            <TooltipContent>Cerrar detalle</TooltipContent>
          </Tooltip>
          <div className="min-w-0">
            <h2 className="truncate text-base font-bold">
              {actividad?.nombre ?? "Cargando…"}
            </h2>
            {actividad && (
              <p className="text-muted-foreground text-xs">
                {actividad.asignatura} {actividad.grado} {actividad.grupo} ·{" "}
                {actividad.unidad.nombre} · {actividad.tipo}
              </p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          {configEspacio?.espacioId && (
            <Button
              variant="outline"
              color="neutral"
              size="sm"
              nativeButton={false}
              render={<Link to={paths.app.comunicacionesEspacio.getHref(String(configEspacio.espacioId))} />}
            >
              Abrir espacio
            </Button>
          )}
          {/* Al registrar resultados el acceso está en la cabecera de la planilla. */}
          {enDetalle && actividad && actividad.adaptaciones.length > 0 && (
            <Button
              variant="outline"
              color="neutral"
              size="sm"
              nativeButton={false}
              render={<Link to={paths.app.planeadorSeguimientoAdaptaciones.getHref(String(actividadId))} />}
            >
              <AccessibilityIcon data-icon="inline-start" />
              Seguimiento de adaptaciones
            </Button>
          )}
          {/* Label con el nombre para distinguir la actividad; mientras carga queda "Editar". */}
          {accionEditar && (
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    variant="ghost"
                    color="neutral"
                    size="icon-sm"
                    nativeButton={false}
                    render={<Link to={paths.app.planeadorActividadEditar.getHref(String(actividadId))} />}
                    aria-label={actividad ? `${accionEditar} ${actividad.nombre}` : accionEditar}
                  />
                }
              >
                {editable ? <PencilIcon /> : <EyeIcon />}
              </TooltipTrigger>
              <TooltipContent>{tooltipEditar}</TooltipContent>
            </Tooltip>
          )}
          {ACCIONES.filter(
            (a) =>
              // Paréntesis explícitos: sin ellos el `||` mostraba Marcar/Aprobar en solo lectura.
              !soloLectura &&
              // "Aprobar" no aplica en preescolar: "Marcar" ya cubre observación + asistencia.
              (a.id !== "aprobar" || !actividad || !esActividadFormativa(actividad)),
          ).map(({ id, label, Icon }) => {
            const handler =
              id === "marcar"
                ? onShowGrades
                : id === "aprobar"
                  ? onShowApproval
                  : undefined
            const displayLabel = labelFor(id, label)
            const labelConNombre = actividad ? `${displayLabel} ${actividad.nombre}` : displayLabel
            return (
              <Tooltip key={id}>
                <TooltipTrigger
                  render={
                    <Button
                      variant="ghost"
                      color="neutral"
                      size="icon-sm"
                      disabled={!handler}
                      onClick={handler}
                      aria-label={labelConNombre}
                    />
                  }
                >
                  <Icon />
                </TooltipTrigger>
                <TooltipContent>{labelConNombre}</TooltipContent>
              </Tooltip>
            )
          })}
          {/* Solo con la actividad cargada (el dialog necesita el nombre); al terminar, `onClose` vuelve al calendario. */}
          {actividad && (
            <DialogDeleteActividad actividad={actividad} onDeleted={onClose} />
          )}
        </div>
      </div>

      {/* Header fijo; solo scrollea el contenido. */}
      <div className="scrollbar-slim min-h-0 flex-1 overflow-y-auto p-3">
        {isPending && (
          <div className="text-muted-foreground flex items-center justify-center gap-2 px-6 py-12 text-sm">
            <LoadingLabel>Cargando…</LoadingLabel>
          </div>
        )}

        {isError && (
          <div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
            <p className="text-red text-sm">{getErrorMessage(error)}</p>
            <Button variant="outline" color="neutral" size="sm" onClick={() => refetch()}>
              Reintentar
            </Button>
          </div>
        )}

        {actividad && (
          // `?modo=grades|approval` puede llegar escrito a mano en la URL:
          // en solo lectura se ignora y se muestra el detalle.
          mode === "grades" && !soloLectura ? (
            <CalificacionesView actividad={actividad} />
          ) : mode === "approval" && !soloLectura ? (
            <>
              {aprobacionSinRed.disabled && (
                <p role="status" className="mb-3 rounded-md bg-navy-22 px-3 py-2 text-sm text-navy">
                  {aprobacionSinRed.reason}
                </p>
              )}
              <CalificacionesAprobacionView actividad={actividad} />
            </>
          ) : (
            <div className="flex flex-col gap-3">
              {actividad.adaptacionesPendientesCierre && actividad.adaptacionesPendientesCierre.length > 0 && (
                <Alert variant="warning">
                  <WarningCircleIcon />
                  <AlertTitle>
                    {primeraMayuscula(articuloDefinidoRotulo(rotuloEjecucion))} {rotuloEnMinuscula(rotuloEjecucion)} llegó a su cierre previsto ({formatDate(actividad.fechaCierrePrevista)}) y tiene{" "}
                    {actividad.adaptacionesPendientesCierre.length}{" "}
                    {actividad.adaptacionesPendientesCierre.length === 1 ? "adaptación Pendiente" : "adaptaciones Pendientes"} de
                    registrar.
                  </AlertTitle>
                  <AlertDescription>
                    <ul className="flex flex-col gap-1">
                      {actividad.adaptacionesPendientesCierre.map((a, i) => (
                        <li key={i} className="flex flex-wrap items-center gap-2">
                          <Badge variant="soft" color="warning">
                            Pendiente de registrar
                          </Badge>
                          <span>
                            {a.estudiante} · {a.tipo}
                          </span>
                        </li>
                      ))}
                    </ul>
                    <p className="text-xs">No afecta el cálculo de las calificaciones.</p>
                    <Button
                      variant="outline"
                      color="neutral"
                      size="sm"
                      className="mt-2"
                      nativeButton={false}
                      render={
                        <Link to={paths.app.planeadorSeguimientoAdaptaciones.getHref(String(actividadId))} />
                      }
                    >
                      Abrir Seguimiento de adaptaciones
                    </Button>
                  </AlertDescription>
                </Alert>
              )}
              {bloqueoEdicion && (
                <Alert variant="info">
                  <InfoIcon />
                  <AlertDescription>
                    {bloqueoEdicion}
                    {actividad.refuerzo && onAbrirActividad && (
                      <>
                        {" "}
                        <Button
                          variant="link"
                          size="xs"
                          onClick={() => onAbrirActividad(actividad.refuerzo!.id)}
                        >
                          Ver Refuerzo: {actividad.refuerzo.titulo}
                        </Button>
                      </>
                    )}
                  </AlertDescription>
                </Alert>
              )}
              <DetailSections actividad={actividad} />
            </div>
          )
        )}
      </div>

      {/* Fuera del scroll: como sticky dejaba un hueco por el que asomaba el contenido. */}
      {actividad && enDetalle && (
        <ValidacionCoordinadorFooter
          className="static rounded-b-md"
          actividadId={actividad.id}
          requiereValidacion={actividad.requiereValidacion}
        />
      )}
    </div>
  )
}
