import { Badge } from "@/components/ui/badge"
import { ChatTextIcon, LockIcon, TrashIcon } from "@/components/ui/icons"
import { cn } from "@/lib/utils"
import { useOnlineOnly } from "@/lib/offline/use-online-only"
import { useOfflineWritable } from "@/lib/offline/outbox/hooks"
import { AccionesFila } from "@/features/gestion-estudiantil/commons/components/acciones-fila"
import { BotonAdaptacion } from "@/features/planeador/components/planilla/dialog-adaptacion-estudiante"
import { abreviarEstadoMatricula } from "@/features/planeador/lib/estado-matricula"

import type { AsistenciaActividadInput } from "@/features/planeador/api/mutations/use-asistencia-actividad"
import type { Actividad } from "@/features/planeador/api/types/actividad"
import type { CalificacionEstudiante } from "@/features/planeador/api/types/calificacion"
import { bloqueoCalificar, tieneResultadoReal } from "@/features/planeador/api/types/calificacion"
import { todayDateOnly } from "@/features/academic-management/commons/utils/fechas"
import type { DestinoDuplicado } from "@/features/planeador/components/planilla/dialog-duplicar-observacion"
import { CeldaObservacionTrigger } from "@/features/planeador/components/planilla/celda-observacion-trigger"
import {
  AsistenciaSelect,
  ExcusaField,
  NoPresentoCheckbox,
} from "@/features/planeador/components/planilla/asistencia-controles"

interface CalificacionFilaProps {
  actividad: Actividad
  estudiante: CalificacionEstudiante
  onGuardado: () => void
  onGuardarAsistencia: (pkTactividadEstudiante: number, tipo: AsistenciaActividadInput["tipo"]) => void
  guardandoAsistencia: boolean
  actividadSinComenzar: boolean
  periodoCerrado: boolean
  onEliminar: (estudiante: CalificacionEstudiante) => void
  tieneEspacio: boolean
  onVerAdaptacion: (estudiante: CalificacionEstudiante) => void
  onVerParticipaciones: (estudiante: CalificacionEstudiante) => void
  /** Pendientes de calificar de la actividad: destinos de «Duplicar en…». */
  destinosDuplicar: DestinoDuplicado[]
}

/** Fila de una actividad formativa: asistencia y observación (las evaluativas usan `PlanillaCriterios`). */
export function CalificacionFila({
  actividad,
  estudiante,
  onGuardado,
  onGuardarAsistencia,
  guardandoAsistencia,
  actividadSinComenzar,
  periodoCerrado,
  onEliminar,
  tieneEspacio,
  onVerAdaptacion,
  onVerParticipaciones,
  destinosDuplicar,
}: CalificacionFilaProps) {
  const soloEnLinea = useOfflineWritable()
  const enLinea = useOnlineOnly()
  const cursando = estudiante.cursando !== false
  const mostrarJustificacion =
    estudiante.asistencia.estado === "llego-tarde" || estudiante.asistencia.estado === "no-asistio"
  const nombreCompleto = `${estudiante.nombres} ${estudiante.apellidos}`.trim()
  const noPresento = estudiante.noPresento === true
  const noAsistido =
    estudiante.estadoResultado?.startsWith("NO_ASISTIO") === true ||
    (estudiante.asistencia.estado === "no-asistio" && !tieneResultadoReal(estudiante))
  const tieneResultado = Boolean(estudiante.observacion?.trim())
  const bloqueo = bloqueoCalificar(estudiante)
  // Con resultado la asistencia de la actividad queda congelada.
  const asistenciaEditable = estudiante.asistenciaEditable !== false && !tieneResultado && cursando
  const estadoFormativo = noPresento
    ? { etiqueta: "No presentó", color: "neutral" as const }
    : noAsistido
      ? { etiqueta: "No asistido", color: "neutral" as const }
      : estudiante.registrado || tieneResultado
        ? { etiqueta: "Registrado", color: "success" as const }
        : { etiqueta: "Pendiente de registro", color: "warning" as const }
  const eliminable = estudiante.puedeEliminar === true || estudiante.esOrigenRefuerzo === true
  const puedeEliminar = cursando && eliminable
  const motivoEliminar = !cursando
    ? "El estudiante ya no está Cursando."
    : !eliminable
      ? "No tiene resultado para eliminar."
      : (enLinea.tooltip ?? null)

  return (
    <tr className={cn("transition-colors", !cursando && "bg-muted/30")}>
      <td className="px-4 py-1.5 align-middle font-medium" title={nombreCompleto}>
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          <span className={cn("truncate", !cursando && "text-muted-foreground")}>{nombreCompleto}</span>
          {estudiante.tieneAdaptacion && (
            <BotonAdaptacion estudiante={nombreCompleto} actividad={actividad.nombre} onClick={() => onVerAdaptacion(estudiante)} />
          )}
          {!cursando && (
            <>
              {estudiante.estadoMatricula && (
                <Badge variant="soft" color="neutral" title={estudiante.estadoMatricula} aria-label={estudiante.estadoMatricula}>
                  {abreviarEstadoMatricula(estudiante.estadoMatricula)}
                </Badge>
              )}
              <span title="Solo lectura" className="inline-flex">
                <LockIcon className="text-muted-foreground size-4" aria-label="Solo lectura" />
              </span>
            </>
          )}
        </div>
      </td>
      <td className="w-96 px-4 py-1.5">
        <div className="flex min-w-0 items-center gap-2">
          <AsistenciaSelect
            estado={estudiante.asistencia.estado}
            justificada={noAsistido ? estudiante.estadoResultado === "NO_ASISTIO_JUSTIFICADA" : undefined}
            guardando={guardandoAsistencia}
            actividadSinComenzar={actividadSinComenzar}
            congelada={!asistenciaEditable}
            onChange={
              !actividadSinComenzar && asistenciaEditable && !soloEnLinea.disabled
                ? (tipo) => onGuardarAsistencia(estudiante.id, tipo)
                : undefined
            }
          />
          {mostrarJustificacion && (
            <ExcusaField
              adjuntos={estudiante.asistencia.adjuntos}
              fkSoporteArchivo={estudiante.asistencia.fkSoporteArchivo}
            />
          )}
          {!noAsistido && cursando && (
            <NoPresentoCheckbox
              actividadId={actividad.id}
              pkTactividadEstudiante={estudiante.id}
              checked={noPresento}
              periodoCerrado={periodoCerrado}
              motivoDeshabilitado={
                soloEnLinea.disabled
                  ? soloEnLinea.tooltip
                  : actividadSinComenzar
                    ? "Esta actividad todavía no comienza."
                    : estudiante.asistencia.estado === "sin-registrar"
                      ? "Disponible cuando la asistencia esté registrada."
                      : tieneResultado
                        ? "Ya tiene resultado: quite la nota para marcar No presentó."
                        : null
              }
            />
          )}
        </div>
      </td>
      <td className="px-4 py-1.5 align-middle">
        <div className="flex min-w-0 items-center gap-1.5">
          <CeldaObservacionTrigger
            pkTactividadEstudiante={estudiante.id}
            actividadId={actividad.id}
            contexto={actividad.nombre}
            fecha={estudiante.fechaAsistencia ?? null}
            estudianteNombre={nombreCompleto}
            observacionActual={estudiante.observacion ?? null}
            evidenciasActuales={[]}
            enlaceActual={estudiante.evidenciaEnlace}
            momentoActual={estudiante.momento}
            actividadSinComenzar={actividad.fechaInicio > todayDateOnly()}
            onGuardado={onGuardado}
            bloqueo={cursando ? bloqueo : "El estudiante ya no está Cursando."}
            propuesta={estudiante.solicitudPendiente ? estudiante.calificacionPropuesta : undefined}
            periodoCerrado={periodoCerrado}
            destinosDuplicar={destinosDuplicar.filter((d) => d.id !== estudiante.id)}
          />
          {estudiante.observacion?.trim() ? (
            <span className="min-w-0 max-w-[77ch] flex-1 truncate text-xs" title={estudiante.observacion}>
              {estudiante.observacion}
            </span>
          ) : (
            <span className="text-muted-foreground">Agregar observación</span>
          )}
          {cursando && (
            <Badge variant="soft" color={estadoFormativo.color} className="shrink-0">
              {estadoFormativo.etiqueta}
            </Badge>
          )}
        </div>
      </td>
      <td className="w-12 px-2 py-1.5 align-middle">
        {(cursando || tieneEspacio) && (
          <AccionesFila
            modo="menu"
            etiqueta={`Más acciones de ${nombreCompleto}`}
            acciones={[
              ...(tieneEspacio
                ? [
                    {
                      id: "participaciones",
                      label: "Ver participaciones",
                      icon: <ChatTextIcon />,
                      onSelect: () => onVerParticipaciones(estudiante),
                    },
                  ]
                : []),
              {
                id: "eliminar",
                label: "Eliminar resultado",
                icon: <TrashIcon />,
                destructiva: true,
                disabled: !puedeEliminar || enLinea.disabled,
                motivo: motivoEliminar,
                onSelect: () => onEliminar(estudiante),
              },
            ]}
          />
        )}
      </td>
    </tr>
  )
}
