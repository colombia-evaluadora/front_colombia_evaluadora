import { AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ChatTextIcon, CopyIcon, LockIcon, TrashIcon } from "@/components/ui/icons"
import { cn } from "@/lib/utils"
import { useOnlineOnly } from "@/lib/offline/use-online-only"
import { AccionesFila } from "@/features/gestion-estudiantil/commons/components/acciones-fila"

import type { AsistenciaActividadInput } from "@/features/planeador/api/mutations/use-asistencia-actividad"
import type { Actividad } from "@/features/planeador/api/types/actividad"
import type { CalificacionEstudiante } from "@/features/planeador/api/types/calificacion"
import { bloqueoCalificar } from "@/features/planeador/api/types/calificacion"
import { BotonAdaptacion } from "@/features/planeador/components/planilla/dialog-adaptacion-estudiante"
import { TarjetaAsistencia } from "@/features/planeador/components/planilla/tarjeta-asistencia"
import { TarjetaRegistro } from "@/features/planeador/components/planilla/tarjeta-registro"
import { abreviarEstadoMatricula } from "@/features/planeador/lib/estado-matricula"
import { AYUDA_NOTA_ANTERIOR, estadoFormativo } from "@/features/planeador/lib/registro-formativo"

export interface TarjetaFormativaProps {
  actividad: Actividad
  estudiante: CalificacionEstudiante
  actividadSinComenzar: boolean
  periodoCerrado: boolean
  tieneEspacio: boolean
  guardandoAsistencia: boolean
  onGuardado: () => void
  onGuardarAsistencia: (pkTactividadEstudiante: number, tipo: AsistenciaActividadInput["tipo"]) => void
  onDuplicar: (estudiante: CalificacionEstudiante) => void
  onEliminar: (estudiante: CalificacionEstudiante) => void
  onVerAdaptacion: (estudiante: CalificacionEstudiante) => void
  onVerParticipaciones: (estudiante: CalificacionEstudiante) => void
}

/** Tarjeta plegable de un estudiante en el Registro de resultados formativo (A.2.REG.14). */
export function TarjetaFormativa({
  actividad,
  estudiante,
  actividadSinComenzar,
  periodoCerrado,
  tieneEspacio,
  guardandoAsistencia,
  onGuardado,
  onGuardarAsistencia,
  onDuplicar,
  onEliminar,
  onVerAdaptacion,
  onVerParticipaciones,
}: TarjetaFormativaProps) {
  const enLinea = useOnlineOnly()
  const cursando = estudiante.cursando !== false
  const nombre = `${estudiante.nombres} ${estudiante.apellidos}`.trim()
  const estado = estadoFormativo(estudiante)
  const grupoAnterior = estudiante.homologada ? estudiante.homologadaDetalle?.grupo : null
  const eliminable = estudiante.puedeEliminar === true || estudiante.esOrigenRefuerzo === true
  const puedeEliminar = cursando && eliminable
  const motivoEliminar = !cursando
    ? "El estudiante ya no está Cursando."
    : !eliminable
      ? "No tiene resultado para eliminar."
      : (enLinea.tooltip ?? null)
  const puedeDuplicar = cursando && Boolean(estudiante.observacion?.trim())

  return (
    <AccordionItem value={String(estudiante.id)} className={cn(!cursando && "bg-muted/30")}>
      <AccordionTrigger
        accion={
          <div className="flex items-center gap-2">
            {estudiante.tieneAdaptacion && (
              <BotonAdaptacion estudiante={nombre} actividad={actividad.nombre} onClick={() => onVerAdaptacion(estudiante)} />
            )}
            <Button
              type="button"
              variant="outline"
              color="neutral"
              size="sm"
              disabled={!puedeDuplicar || enLinea.disabled}
              title={
                enLinea.tooltip ??
                (puedeDuplicar ? undefined : "Guarde la observación del estudiante para poder duplicarla.")
              }
              onClick={() => onDuplicar(estudiante)}
            >
              <CopyIcon data-icon="inline-start" />
              Duplicar en…
            </Button>
            {(cursando || tieneEspacio) && (
              <AccionesFila
                modo="menu"
                etiqueta={`Más acciones de ${nombre}`}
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
          </div>
        }
      >
        <span className="flex min-w-0 flex-wrap items-center gap-2">
          <span className={cn(!cursando && "text-muted-foreground")}>{nombre}</span>
          {grupoAnterior && (
            <span className="text-muted-foreground text-sm font-normal">
              · viene de {grupoAnterior}: su registro anterior se ve en solo lectura
            </span>
          )}
          {!cursando ? (
            <>
              {estudiante.estadoMatricula && (
                <Badge variant="soft" color="neutral" title={estudiante.estadoMatricula} aria-label={estudiante.estadoMatricula}>
                  {abreviarEstadoMatricula(estudiante.estadoMatricula)}
                </Badge>
              )}
              <LockIcon className="text-muted-foreground size-4" aria-label="Solo lectura" />
            </>
          ) : (
            <Badge variant="soft" color={estado.color}>
              {estado.etiqueta}
            </Badge>
          )}
          {estudiante.notaAnterior && (
            <span
              className="text-muted-foreground inline-flex items-center gap-1 text-sm font-normal"
              title={[AYUDA_NOTA_ANTERIOR, estudiante.notaAnteriorDetalle].filter(Boolean).join("\n")}
            >
              <LockIcon className="size-4" aria-hidden />
              Nota anterior: {estudiante.notaAnterior}
            </span>
          )}
        </span>
      </AccordionTrigger>
      <AccordionContent>
        <div className="flex flex-col gap-4 pt-4">
          <TarjetaAsistencia
            actividadId={actividad.id}
            estudiante={estudiante}
            guardando={guardandoAsistencia}
            actividadSinComenzar={actividadSinComenzar}
            periodoCerrado={periodoCerrado}
            onGuardarAsistencia={onGuardarAsistencia}
          />
          <TarjetaRegistro
            actividad={actividad}
            estudiante={estudiante}
            periodoCerrado={periodoCerrado}
            bloqueo={cursando ? bloqueoCalificar(estudiante) : "El estudiante ya no está Cursando: su registro está en solo lectura."}
            onGuardado={onGuardado}
          />
        </div>
      </AccordionContent>
    </AccordionItem>
  )
}
