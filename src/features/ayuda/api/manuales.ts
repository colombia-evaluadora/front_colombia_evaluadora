import { queryOptions } from "@tanstack/react-query"

import { api } from "@/lib/api-client"
import { armarModulos, type ModuloAyuda } from "@/features/ayuda/lib/manuales"

/** Manuales de la ayuda (Sección 13.8): markdown guardado en la base, uno por archivo. */
export interface ManualesAyuda {
  modulos: ModuloAyuda[]
  /** Fecha de la última carga (AAAA-MM-DD), o null. */
  actualizada: string | null
}

const VACIO: ManualesAyuda = { modulos: [], actualizada: null }

function comoObjeto(valor: unknown): Record<string, unknown> | null {
  if (typeof valor === "string") {
    try {
      return comoObjeto(JSON.parse(valor))
    } catch {
      return null
    }
  }
  return valor && typeof valor === "object" && !Array.isArray(valor) ? (valor as Record<string, unknown>) : null
}

/** Acepta el objeto suelto, `{rows:[obj]}` o una fila con la columna `resultado`. */
export function parseManualesAyuda(body: unknown): ManualesAyuda {
  let actual = comoObjeto(body)
  if (Array.isArray((actual as { rows?: unknown } | null)?.rows)) {
    actual = comoObjeto((actual as { rows: unknown[] }).rows[0])
  }
  if (actual && "resultado" in actual) actual = comoObjeto(actual.resultado)
  if (!actual || !Array.isArray(actual.manuales)) return VACIO

  const archivos: Record<string, string> = {}
  for (const m of actual.manuales) {
    const o = comoObjeto(m)
    if (typeof o?.archivo === "string" && typeof o.contenido === "string") archivos[o.archivo] = o.contenido
  }
  return {
    modulos: armarModulos(archivos),
    actualizada: typeof actual.actualizada === "string" ? actual.actualizada : null,
  }
}

export const manualesAyudaQueryOptions = queryOptions({
  queryKey: ["ayuda", "manuales"] as const,
  queryFn: () => api.get<unknown>("/eval-col/ayuda/manuales").then(parseManualesAyuda),
  staleTime: Infinity,
})
