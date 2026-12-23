import type { FilaHorario } from "@/features/portal/academico/api/types"

export const NOMBRES_DIAS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"]

/** Lunes a viernes siempre; el sábado solo si alguna fila trae algo. */
export function diasVisibles(filas: FilaHorario[]) {
  const haySabado = filas.some((f) => f.tipo === "BLOQUE" && (f.dias[5]?.asignatura || f.dias[5]?.docente))
  return NOMBRES_DIAS.slice(0, haySabado ? 6 : 5).map((nombre, indice) => ({ nombre, indice }))
}

/** «9:45 – 10:15 · Descanso»: la leyenda del back cuando viene. */
export const rotuloReceso = (fila: Pick<FilaHorario, "franja" | "leyenda">) =>
  `${fila.franja} · ${fila.leyenda || "Descanso"}`

/** «Jornada Mañana · Responsable de grupo: Carolina Medina.» */
export function pieHorario(filas: FilaHorario[], jornada: string) {
  const responsable = filas.find((f) => f.responsable)?.responsable
  const partes = [jornada ? `Jornada ${jornada}` : null, responsable ? `Responsable de grupo: ${responsable}` : null]
  const texto = partes.filter(Boolean).join(" · ")
  return texto ? `${texto}.` : ""
}
