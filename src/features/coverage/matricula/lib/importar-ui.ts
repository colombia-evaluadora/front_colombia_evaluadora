import type { ColumnDef, SortingState } from "@tanstack/react-table"

import type { ResultadoFila } from "@/features/coverage/matricula/api/importaciones"

export type ColorResultado = "success" | "neutral" | "warning" | "destructive" | "info"

export const RESULTADO_UI: Record<ResultadoFila, { label: string; color: ColorResultado }> = {
  NUEVO: { label: "Nuevo", color: "success" },
  SIN_CAMBIOS: { label: "Sin cambios", color: "neutral" },
  CON_DIFERENCIAS: { label: "Con diferencias", color: "warning" },
  CON_ERROR: { label: "Con error", color: "destructive" },
  CONCUERDA: { label: "Concuerda", color: "success" },
  DISCORDANTE: { label: "Discordante", color: "warning" },
  SOLO_SIMAT: { label: "Solo en el SIMAT", color: "info" },
  SOLO_PLATAFORMA: { label: "Solo en la plataforma", color: "neutral" },
}

export const RESUMEN: Record<"PLATAFORMA" | "SIMAT", ResultadoFila[]> = {
  PLATAFORMA: ["NUEVO", "SIN_CAMBIOS", "CON_DIFERENCIAS", "CON_ERROR"],
  SIMAT: ["CONCUERDA", "DISCORDANTE", "SOLO_SIMAT", "CON_ERROR", "SOLO_PLATAFORMA"],
}

/** Plural de las tarjetas del resumen del SIMAT (C.1.IMP.11 y 12). */
export const TITULO_TARJETA: Partial<Record<ResultadoFila, string>> = {
  CONCUERDA: "Concuerdan",
  DISCORDANTE: "Discordantes",
}

export const AYUDA_SOLO_PLATAFORMA =
  "Estudiantes con cupo contratado en la plataforma que no están en el archivo del SIMAT"

export const MAX_MB = 20

export const kb = (b: number) => `${Math.max(1, Math.round(b / 1024)).toLocaleString("es-CO")} KB`

export const plural = (n: number, uno: string, varios: string) =>
  `${n.toLocaleString("es-CO")} ${n === 1 ? uno : varios}`

/** «a», «a y b», «a, b y c». */
export const enumerar = (items: string[]) =>
  items.length > 1 ? `${items.slice(0, -1).join(", ")} y ${items.at(-1)}` : (items[0] ?? "")

/** Sin tildes ni mayúsculas, para buscar. */
export const normalizar = (t: string) =>
  t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()

/** Las listas de importación llegan completas: el orden de la tabla se aplica aquí. */
export function ordenarLocal<T>(filas: T[], sorting: SortingState, columns: ColumnDef<T>[]): T[] {
  const orden = sorting[0]
  const columna = columns.find((c) => c.id === orden?.id) as
    | { accessorFn?: (r: T, i: number) => unknown }
    | undefined
  if (!orden || !columna?.accessorFn) return filas
  const valor = (f: T) => columna.accessorFn!(f, 0)
  const signo = orden.desc ? -1 : 1
  return [...filas].sort((a, b) => {
    const x = valor(a)
    const y = valor(b)
    if (x == null) return y == null ? 0 : 1
    if (y == null) return -1
    if (typeof x === "number" && typeof y === "number") return (x - y) * signo
    return String(x).localeCompare(String(y), "es", { numeric: true }) * signo
  })
}
