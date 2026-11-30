import type { AxiosRequestConfig } from "axios"

import { runOrQueue } from "@/lib/offline/outbox/engine"
import { registerOutboxHandler } from "@/lib/offline/outbox/registry"
import type { OutboxDescription, OutboxHandler, SendCtx } from "@/lib/offline/outbox/types"

/**
 * Fase 2 offline: convierte una escritura de un feature en una que se encola sin red (cola cifrada
 * con el PIN) y se envía sola al reconectar.
 *
 * - `send` recibe una config de axios que debe pasar a CADA request: con `idempotencyBase`, cada
 *   escritura lleva su propia `Idempotency-Key` derivada de la op y del request (ver
 *   `idempotencyKeyInterceptor`). Un reintento de una op de varios pasos repite cada paso con su
 *   clave y el gateway devuelve la respuesta guardada: no se duplica nada. (Multipart queda fuera
 *   de la idempotencia del gateway: una subida repetida deja un archivo huérfano, no un registro.)
 * - Los `File` del payload (a cualquier profundidad) se guardan cifrados en la cola y `send` los
 *   recibe de vuelta como `File`: los pasos que suben soportes funcionan igual desde la cola.
 * - `applyOptimistic` refleja el cambio en el cache antes de sincronizar (opcional).
 *
 * Devuelve la función de mutación: con red resuelve con la respuesta del servidor; encolada, con
 * `{ queued: true }` (sin los datos de la respuesta, que todavía no existe).
 */
export function encolable<P, R>(def: {
  kind: string
  /** Misma entidad = se envían en orden (FIFO); una alta nueva debe dar una clave propia (`altaNueva`). */
  entityKey: (p: P) => string
  describe: (p: P) => OutboxDescription
  invalidates: (p: P) => readonly (readonly unknown[])[]
  send: (p: P, req?: AxiosRequestConfig) => Promise<R>
  coalesce?: OutboxHandler<P>["coalesce"]
  applyOptimistic?: OutboxHandler<P>["applyOptimistic"]
}): (p: P) => Promise<R & { queued?: boolean }> {
  registerOutboxHandler<P>({
    kind: def.kind,
    version: 1,
    entityKey: (p) => def.entityKey(p),
    coalesce: def.coalesce,
    applyOptimistic: def.applyOptimistic ? (qc, p) => def.applyOptimistic!(qc, sinArchivos(p)) : undefined,
    invalidates: def.invalidates,
    describe: def.describe,
    send: async (p, ctx) => def.send(await conArchivos(p, ctx), configDeOp(ctx)),
  })
  return async (p: P) => {
    const { payload, files } = separarArchivos(p)
    const r = await runOrQueue<P, R>(def.kind, payload, { files })
    return r.queued ? ({ queued: true } as R & { queued: boolean }) : (r.result as R & { queued?: boolean })
  }
}

/** Config de axios para los requests de una op (clave por request, hora de captura, sin toasts desde la cola). */
export function configDeOp(ctx: Pick<SendCtx, "idempotencyKey" | "capturedAt" | "background">): AxiosRequestConfig {
  return {
    idempotencyBase: ctx.idempotencyKey,
    background: ctx.background,
    headers: ctx.capturedAt != null ? { "X-Client-Captured-At": new Date(ctx.capturedAt).toISOString() } : undefined,
  }
}

// ---- Archivos del payload ------------------------------------------------------

const MARCA = "__archivoCola"
type Ref = { [MARCA]: string; nombre: string }
const esRef = (v: unknown): v is Ref => typeof v === "object" && v != null && MARCA in v

function separarArchivos<P>(p: P): { payload: P; files: Record<string, File> } {
  const files: Record<string, File> = {}
  let n = 0
  const recorrer = (v: unknown): unknown => {
    if (v instanceof File) {
      const clave = `archivo-${n++}`
      files[clave] = v
      return { [MARCA]: clave, nombre: v.name } satisfies Ref
    }
    if (Array.isArray(v)) return v.map(recorrer)
    if (v && typeof v === "object" && Object.getPrototypeOf(v) === Object.prototype)
      return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, recorrer(x)]))
    return v
  }
  return { payload: recorrer(p) as P, files }
}

async function conArchivos<P>(p: P, ctx: SendCtx): Promise<P> {
  const recorrer = async (v: unknown): Promise<unknown> => {
    if (esRef(v)) return ctx.getFile(v[MARCA])
    if (Array.isArray(v)) return Promise.all(v.map(recorrer))
    if (v && typeof v === "object")
      return Object.fromEntries(await Promise.all(Object.entries(v).map(async ([k, x]) => [k, await recorrer(x)])))
    return v
  }
  return (await recorrer(p)) as P
}

/** Para el reflejo optimista: el payload con `null` donde iba un archivo (el cache no guarda blobs). */
function sinArchivos<P>(p: P): P {
  const recorrer = (v: unknown): unknown => {
    if (esRef(v)) return null
    if (Array.isArray(v)) return v.map(recorrer)
    if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, recorrer(x)]))
    return v
  }
  return recorrer(p) as P
}

/**
 * Sube cada `File` de `v` (a cualquier profundidad) con `subir` y lo reemplaza por su pk. Para los
 * soportes que el backend recibe como FK: la pantalla pasa el archivo en el payload, la cola lo
 * guarda cifrado y la subida ocurre al enviar, encadenada con el guardado (antes de él).
 */
export async function subirArchivos<T>(v: T, subir: (f: File) => Promise<number>): Promise<T> {
  const recorrer = async (x: unknown): Promise<unknown> => {
    if (x instanceof File) return subir(x)
    if (Array.isArray(x)) return Promise.all(x.map(recorrer))
    if (x && typeof x === "object" && Object.getPrototypeOf(x) === Object.prototype)
      return Object.fromEntries(await Promise.all(Object.entries(x).map(async ([k, y]) => [k, await recorrer(y)])))
    return x
  }
  return (await recorrer(v)) as T
}

/** `send` que primero sube los archivos del payload con `subir` (ver `subirArchivos`). */
export function conSoportes<P, R>(subir: (f: File) => Promise<number>, fn: (p: P, req?: AxiosRequestConfig) => Promise<R>) {
  return async (p: P, req?: AxiosRequestConfig): Promise<R> => fn(await subirArchivos(p, subir), req)
}

/**
 * Entidad por el primer id del payload (`casoId`, `procesoId`, `id`…): los cambios del mismo
 * registro salen en orden. Sin id es un alta (`altaNueva`).
 */
export function porId(prefijo: string) {
  return (p: unknown): string => {
    if (p && typeof p === "object") {
      for (const [k, v] of Object.entries(p)) {
        if ((k === "id" || /Id$/.test(k)) && (typeof v === "number" || typeof v === "string")) return `${prefijo}:${k}:${v}`
      }
    }
    return altaNueva(prefijo, p)
  }
}

/**
 * Entidad de una alta: determinística por su contenido (la cola la recalcula) y distinta entre
 * altas diferentes, para que una rechazada no bloquee a las demás.
 */
export function altaNueva(prefijo: string, payload: unknown): string {
  const texto = JSON.stringify(payload) ?? ""
  let h = 0
  for (let i = 0; i < texto.length; i++) h = (Math.imul(31, h) + texto.charCodeAt(i)) | 0
  return `${prefijo}:nueva:${(h >>> 0).toString(36)}`
}
