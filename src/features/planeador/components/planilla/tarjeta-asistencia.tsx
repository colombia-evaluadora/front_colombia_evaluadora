import { useOfflineWritable } from "@/lib/offline/outbox/hooks"
import type { AsistenciaActividadInput } from "@/features/planeador/api/mutations/use-asistencia-actividad"
import type { CalificacionEstudiante } from "@/features/planeador/api/types/calificacion"
import {
  AsistenciaSelect,
  ExcusaField,
  NoPresentoCheckbox,
} from "@/features/planeador/components/planilla/asistencia-controles"
import { esNoAsistido } from "@/features/planeador/lib/registro-formativo"

interface TarjetaAsistenciaProps {
  actividadId: number
  estudiante: CalificacionEstudiante
  guardando: boolean
  actividadSinComenzar: boolean
  periodoCerrado: boolean
  onGuardarAsistencia: (pkTactividadEstudiante: number, tipo: AsistenciaActividadInput["tipo"]) => void
}

/** Asistencia del día de la actividad y «No presentó»: sin asistencia el backend no deja registrar. */
export function TarjetaAsistencia({
  actividadId,
  estudiante,
  guardando,
  actividadSinComenzar,
  periodoCerrado,
  onGuardarAsistencia,
}: TarjetaAsistenciaProps) {
  const soloEnLinea = useOfflineWritable()
  const cursando = estudiante.cursando !== false
  const noAsistido = esNoAsistido(estudiante)
  const noPresento = estudiante.noPresento === true
  const tieneResultado = Boolean(estudiante.observacion?.trim())
  // Con resultado la asistencia de la actividad queda congelada.
  const editable = estudiante.asistenciaEditable !== false && !tieneResultado && cursando
  const mostrarJustificacion =
    estudiante.asistencia.estado === "llego-tarde" || estudiante.asistencia.estado === "no-asistio"
  const motivoNoPresento = soloEnLinea.disabled
    ? soloEnLinea.tooltip
    : actividadSinComenzar
      ? "Esta actividad todavía no comienza."
      : estudiante.asistencia.estado === "sin-registrar"
        ? "Disponible cuando la asistencia esté registrada."
        : tieneResultado
          ? "Ya tiene resultado: quite la nota para marcar No presentó."
          : null

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-3">
      <div className="w-72 max-w-full">
        <AsistenciaSelect
          estado={estudiante.asistencia.estado}
          justificada={noAsistido ? estudiante.estadoResultado === "NO_ASISTIO_JUSTIFICADA" : undefined}
          guardando={guardando}
          actividadSinComenzar={actividadSinComenzar}
          congelada={!editable}
          onChange={
            !actividadSinComenzar && editable && !soloEnLinea.disabled
              ? (tipo) => onGuardarAsistencia(estudiante.id, tipo)
              : undefined
          }
        />
      </div>
      {mostrarJustificacion && (
        <ExcusaField adjuntos={estudiante.asistencia.adjuntos} fkSoporteArchivo={estudiante.asistencia.fkSoporteArchivo} />
      )}
      {!noAsistido && cursando && (
        <NoPresentoCheckbox
          actividadId={actividadId}
          pkTactividadEstudiante={estudiante.id}
          checked={noPresento}
          periodoCerrado={periodoCerrado}
          motivoDeshabilitado={motivoNoPresento}
        />
      )}
    </div>
  )
}
