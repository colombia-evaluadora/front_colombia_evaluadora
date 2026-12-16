import { HttpResponse } from "msw"

export const rows = <T>(data: T[]) => HttpResponse.json({ rows: data, outParams: {} })
export const error = (message: string, status = 400) => HttpResponse.json({ message }, { status })

export const sinTildes = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()

/** Como query-service: un parámetro JSONB solo se lee si llega como texto; un objeto anidado llega vacío. */
export const jsonbDelCuerpo = <T>(valor: unknown): T | null => (typeof valor === "string" && valor !== "" ? (JSON.parse(valor) as T) : null)

/** Cuerpo de prueba con sus objetos y listas ya como texto. */
export const conJsonbEnTexto = (cuerpo: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(cuerpo).map(([clave, valor]) => [clave, valor != null && typeof valor === "object" ? JSON.stringify(valor) : valor]))
