import { queryOptions } from "@tanstack/react-query"

import { api } from "@/lib/api-client"

export const politicaDatosKeys = {
  all: ["politica-datos"] as const,
  pendiente: ["politica-datos", "pendiente"] as const,
}

export interface PoliticaPendiente {
  pendiente: boolean
  primerIngreso: boolean
  version: number | null
  vigenteDesde: string | null
  resumen: string | null
}

export const SIN_POLITICA_PENDIENTE: PoliticaPendiente = {
  pendiente: false,
  primerIngreso: false,
  version: null,
  vigenteDesde: null,
  resumen: null,
}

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

/** Acepta el objeto suelto, `{rows:[obj]}` o una fila con la columna `resultado` (objeto o JSON). */
export function parsePoliticaPendiente(body: unknown): PoliticaPendiente {
  let actual = comoObjeto(body)
  if (Array.isArray((actual as { rows?: unknown } | null)?.rows)) {
    actual = comoObjeto((actual as { rows: unknown[] }).rows[0])
  }
  if (actual && "resultado" in actual) actual = comoObjeto(actual.resultado)
  if (!actual || actual.pendiente !== true) return SIN_POLITICA_PENDIENTE

  const version = Number(actual.version)
  return {
    pendiente: true,
    primerIngreso: actual.primerIngreso === true,
    version: Number.isFinite(version) && actual.version != null ? version : null,
    vigenteDesde: typeof actual.vigenteDesde === "string" ? actual.vigenteDesde : null,
    resumen: typeof actual.resumen === "string" ? actual.resumen : null,
  }
}

/** Si la consulta falla (red, back sin desplegar) no se bloquea el acceso. */
export function fetchPoliticaPendiente(): Promise<PoliticaPendiente> {
  return api
    .get<unknown>("/eval-col/politica-datos/pendiente")
    .then(parsePoliticaPendiente)
    .catch(() => SIN_POLITICA_PENDIENTE)
}

export const politicaPendienteQueryOptions = queryOptions({
  queryKey: politicaDatosKeys.pendiente,
  queryFn: fetchPoliticaPendiente,
  staleTime: Infinity,
})

/** "2026-12-01" -> "01/12/2026". */
export function formatVigenteDesde(fecha: string | null): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(fecha ?? "")
  return m ? `${m[3]}/${m[2]}/${m[1]}` : null
}
