import type { AxiosRequestConfig } from "axios"

import { runOrQueue } from "@/lib/offline/outbox/engine"
import { outboxHeaders } from "@/lib/offline/outbox/headers"
import { registerOutboxHandler } from "@/lib/offline/outbox/registry"
import type { OutboxDescription, OutboxHandler } from "@/lib/offline/outbox/types"

/**
 * Fase 2 offline: convierte una escritura JSON de un feature en una que se encola sin red
 * (cola cifrada con el PIN) y se envía sola al reconectar. `send` recibe la config de axios con
 * la `Idempotency-Key` FIJA de la op (el reintento no duplica) y debe pasarla a su llamada.
 *
 * Para escrituras de un solo request con body serializable. Lo que necesita archivos, varios
 * pasos o superponer el cambio en el cache registra su handler a mano (ver Observador, Matrícula).
 *
 * Devuelve la función de mutación: con red resuelve con la respuesta del servidor; encolada,
 * con `{ queued: true }` (sin los datos de la respuesta, que todavía no existe).
 */
export function encolable<P, R>(def: {
  kind: string
  /** Misma entidad = se envían en orden (FIFO); una alta nueva debe dar una clave propia. */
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
    entityKey: def.entityKey,
    coalesce: def.coalesce,
    applyOptimistic: def.applyOptimistic,
    invalidates: def.invalidates,
    describe: def.describe,
    send: (p, ctx) => def.send(p, { headers: outboxHeaders(ctx), background: ctx.background }),
  })
  return async (p: P) => {
    const r = await runOrQueue<P, R>(def.kind, p)
    return r.queued ? ({ queued: true } as R & { queued: boolean }) : (r.result as R & { queued?: boolean })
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
