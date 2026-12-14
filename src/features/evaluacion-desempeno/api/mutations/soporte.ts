import { postMultipart } from "@/lib/files"

import { BASE_DESEMPENO } from "@/features/evaluacion-desempeno/api/query/use-configuracion-query"

/**
 * `POST /evaluacion-desempeno/soporte` (file-service, campo `SOPORTE`, un archivo): como en Convivencia y
 * Compromisos, la llamada reserva el TARCHIVO y responde `{ pk_tarchivo }`. query-service no admite varios
 * archivos en un mismo campo, así que los formularios con varios soportes suben uno por uno y mandan los ids.
 */
export async function subirSoporteDesempeno(file: File): Promise<number> {
  const raw = await postMultipart<{ rows?: Record<string, unknown>[] } | Record<string, unknown>>(
    `/eval-col${BASE_DESEMPENO}/soporte`,
    {},
    { SOPORTE: file },
  )
  const fila = (raw && "rows" in raw && Array.isArray(raw.rows) ? raw.rows[0] : raw) as Record<string, unknown>
  const pk = fila?.pk_tarchivo ?? Object.values(fila ?? {}).find((v) => typeof v === "number")
  if (typeof pk !== "number") throw new Error("No se pudo cargar el soporte.")
  return pk
}

/** Sube los soportes en orden (el orden se conserva en el historial) y devuelve sus ids. */
export async function subirSoportesDesempeno(files: File[]): Promise<number[]> {
  const ids: number[] = []
  for (const file of files) ids.push(await subirSoporteDesempeno(file))
  return ids
}
