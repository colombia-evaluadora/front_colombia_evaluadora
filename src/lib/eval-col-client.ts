import type { AxiosRequestConfig } from "axios"

import { api } from "@/lib/api-client"

/**
 * Cliente del microservicio `eval-col` (roles, menús y planes).
 *
 * Dos cosas lo separan del resto de las llamadas a `api`:
 *
 * 1. **Prefijo.** El gateway rutea este microservicio bajo `/api/eval-col`;
 *    `api` ya trae `/api` como baseURL, así que acá solo se agrega `/eval-col`.
 *
 * 2. **Sobre `{rows}`.** Todo lo que sale por path-dispatch lo envuelve
 *    `QueryPathController` en `{rows: [...], outParams: {...}}`, incluso cuando
 *    el DTO documentado es un objeto suelto o una lista de escalares: una fila
 *    de una sola columna no colapsa a escalar, llega como `{id: 1}`. Los DTOs
 *    de `docs/roles-permisos-dtos.md` describen lo de adentro de `rows`, no el
 *    body completo — desenvolverlo acá es lo que hace que las queries y
 *    mutaciones sigan viendo el contrato documentado.
 *
 * Los arrays sueltos también se aceptan: así el mismo código sirve contra los
 * handlers de MSW aunque alguno todavía responda sin sobre.
 */

const PREFIX = "/eval-col"

interface RowsEnvelope<T> {
  rows?: T[]
  outParams?: Record<string, unknown>
}

function toRows<T>(body: unknown): T[] {
  if (Array.isArray(body)) return body as T[]
  return (body as RowsEnvelope<T> | null | undefined)?.rows ?? []
}

/**
 * Primera fila de la respuesta. Un alta o una edición que responde sin filas
 * es un error del backend, no un resultado vacío: se corta acá para que la
 * pantalla no siga con un objeto a medio armar.
 */
function toRow<T>(body: unknown, url: string): T {
  const [row] = toRows<T>(body)
  if (row === undefined) {
    throw new Error(`La respuesta de ${url} no trajo datos.`)
  }
  return row
}

export const evalCol = {
  /** GET que devuelve una lista (`{rows:[...]}` → `T[]`). */
  async getRows<T>(url: string, config?: AxiosRequestConfig): Promise<T[]> {
    return toRows<T>(await api.get(`${PREFIX}${url}`, config))
  },

  /** GET que devuelve un único recurso (`{rows:[dto]}` → `dto`); tira si no hay filas. */
  async getRow<T>(url: string): Promise<T> {
    return toRow<T>(await api.get(`${PREFIX}${url}`), url)
  },

  /** POST que devuelve un único recurso (`{rows:[dto]}` → `dto`). */
  async postRow<T>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T> {
    return toRow<T>(await api.post(`${PREFIX}${url}`, data, config), url)
  },

  /** POST que devuelve una lista. Los endpoints de Informes son todos POST
   *  —incluidos los de lectura— porque cuatro reciben arreglos y en este
   *  esquema ningún GET los acepta. */
  async postRows<T>(url: string, data?: unknown): Promise<T[]> {
    return toRows<T>(await api.post(`${PREFIX}${url}`, data, { readOnly: true }))
  },

  /** POST de ESCRITURA que devuelve una lista (p. ej. un alta que crea una fila por estudiante):
   *  a diferencia de `postRows`, lleva `Idempotency-Key` (la de la outbox si se pasa en `config`). */
  async postWriteRows<T>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T[]> {
    return toRows<T>(await api.post(`${PREFIX}${url}`, data, config))
  },

  /** PATCH que devuelve un único recurso. */
  async patchRow<T>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T> {
    return toRow<T>(await api.patch(`${PREFIX}${url}`, data, config), url)
  },

  /** PUT que devuelve un único recurso (típicamente `{status, message}`). */
  async putRow<T>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T> {
    return toRow<T>(await api.put(`${PREFIX}${url}`, data, config), url)
  },

  /** PUT sin cuerpo de interés: alcanza con que no haya fallado. */
  async put(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<void> {
    await api.put(`${PREFIX}${url}`, data, config)
  },
}
