import { isAxiosError } from "axios"

export const COMUNICADO_NO_DISPONIBLE = "El contenido ya no está disponible"

/** Anulado, cancelado o fuera del alcance de la persona: el back responde 410 (o 404/403 si ya no existe para ella). */
export function comunicadoNoDisponible(error: unknown): boolean {
  return isAxiosError(error) && [403, 404, 410].includes(error.response?.status ?? 0)
}

/** «20/05», como la lista del prototipo. */
export function fechaCorta(iso: string): string {
  const d = new Date(iso)
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`
}

/** «20/05/2027», como la cabecera del detalle. */
export function fechaCompleta(iso: string): string {
  return `${fechaCorta(iso)}/${new Date(iso).getFullYear()}`
}

/** «Para el estudiante» (o «Para los estudiantes») con su valor; sin estudiantes no hay línea. */
export function lineaParaEstudiantes(estudiantes: string[] | undefined): { etiqueta: string; valor: string } | null {
  if (!estudiantes?.length) return null
  return {
    etiqueta: estudiantes.length === 1 ? "Para el estudiante" : "Para los estudiantes",
    valor: estudiantes.join(", "),
  }
}
