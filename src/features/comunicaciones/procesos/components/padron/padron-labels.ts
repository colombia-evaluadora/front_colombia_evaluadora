import type { PersonaPadron } from "@/features/comunicaciones/procesos/api/procesos"

/** El padrón guarda la población de origen (ESTUDIANTES, ACUDIENTES, FUNCIONARIOS). */
const VINCULO_LABEL: Record<string, string> = {
  ESTUDIANTES: "Estudiante",
  ACUDIENTES: "Acudiente",
  FUNCIONARIOS: "Funcionario",
}

/** «Nombre · curso» (M.4.PAD.1): el curso solo lo tienen los estudiantes. */
export const nombreConCurso = (p: { nombre: string; curso?: string | null }) => (p.curso ? `${p.nombre} · ${p.curso}` : p.nombre)

/** Búsqueda por nombre, curso o número de documento (sin distinguir mayúsculas). */
export function coincidePersona(p: { nombre: string; curso?: string | null; documento?: string | null }, texto: string) {
  const t = texto.trim().toLocaleLowerCase("es")
  if (!t) return true
  return [p.nombre, p.curso, p.documento].some((v) => v?.toLocaleLowerCase("es").includes(t))
}

export const vinculoPadron = (v: string) => VINCULO_LABEL[v] ?? v

/**
 * Regla aplicada (9.3) derivada de las columnas existentes: sin motivo = Elegible por la regla del padrón;
 * con motivo y habilitada = Inclusión excepcional; excluida = Excluida con su motivo. «Votación asistida»
 * no tiene dato en el esquema actual.
 */
export function reglaPadron(p: PersonaPadron) {
  if (p.condicion !== "HABILITADA") return p.motivo ? `Excluida · ${p.motivo}` : "Excluida"
  return p.motivo ? "Inclusión excepcional" : "Elegible"
}
