import type {
  ParticipanteRow,
  SesionAsistenteVista,
  SesionVista,
} from "@/features/gestion-estudiantil/actividades-extracurriculares/api/types"
import { formatHoras } from "@/features/gestion-estudiantil/actividades-extracurriculares/utils/formatos-actividad"

export interface ParticipanteSesion {
  id: number
  estudiante_nombre: string
  grado_grupo: string
  retirado: boolean
}

/**
 * A quién se puede marcar en una sesión: los participantes no retirados y, al corregir, quien ya figuraba aunque
 * después se haya retirado (el backend lo acepta, y sin él en la lista se perdería al guardar).
 */
export function participantesDeSesion(
  participantes: Pick<ParticipanteRow, "id" | "estudiante_nombre" | "grado_grupo" | "estado_valor">[],
  asistentes: SesionAsistenteVista[] = [],
): ParticipanteSesion[] {
  const asistieron = new Set(asistentes.map((x) => x.participante))
  const lista = participantes
    .filter((p) => p.estado_valor !== "RETIRADO" || asistieron.has(p.id))
    .map((p) => ({
      id: p.id,
      estudiante_nombre: p.estudiante_nombre,
      grado_grupo: p.grado_grupo,
      retirado: p.estado_valor === "RETIRADO",
    }))
  const enLista = new Set(lista.map((p) => p.id))
  const ausentes = asistentes
    .filter((x) => !enLista.has(x.participante))
    .map((x) => ({ id: x.participante, estudiante_nombre: x.estudiante, grado_grupo: "", retirado: true }))
  return [...lista, ...ausentes]
}

/** Horas distintas de la duración; las demás siguen a la duración si se corrige. */
export const horasPropias = (s: Pick<SesionVista, "asistentes" | "duracion_horas">): Record<number, string> =>
  Object.fromEntries(
    s.asistentes.filter((x) => x.horas !== s.duracion_horas).map((x) => [x.participante, formatHoras(x.horas)]),
  )
