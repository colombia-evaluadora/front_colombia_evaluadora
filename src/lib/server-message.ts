/**
 * Mensaje de éxito que da el SERVIDOR para una escritura.
 *
 * query-service lee la etiqueta de negocio que declaró la función de escritura
 * (`fn_audit_declarar` → `app.etiqueta`, p. ej. "Creación de la sede Norte") y
 * la devuelve en el header `X-Mensaje` (URL-encoded; sso V590). La misma
 * etiqueta llega a la campana como notificación `APP_ACCION` en tiempo real.
 *
 * El interceptor de `api-client` anota cada `X-Mensaje` de una escritura y
 * `notify()`/`queueNotice()` de éxito lo prefieren sobre el texto local
 * (`SUCCESS_MESSAGES` queda solo como respaldo mientras migran los endpoints
 * que aún no declaran etiqueta). Reglas para no mostrar un mensaje ajeno:
 * - caduca a los `TTL_MS` (el aviso sale justo después del `await`);
 * - se consume al usarlo;
 * - si se acumuló más de un mensaje distinto (borrado múltiple, guardado de
 *   varios pasos) se usa el texto local, que resume la operación completa;
 * - en Gestión Estudiantil no se anota (`usaTextoDeLaPantalla`): su etiqueta es
 *   para la bitácora («Prevención y retención: registra un contacto…») y la
 *   especificación del módulo fija el texto exacto de cada aviso; al asignar el
 *   evaluador de rectores tampoco: el aviso depende de cuántos cambiaron; ni al
 *   quitar un soporte ni al matricular una asignatura: su etiqueta no dice qué pasó;
 *   ni en las acciones por lote de Matrícula: su etiqueta nombra solo a un estudiante;
 *   ni al guardar la configuración de Actualización de datos, por lo mismo que las asignaturas.
 */

import { marcarSiAvisoCola } from "@/lib/offline/outbox/aviso-cola"

const TTL_MS = 8000

let pending: { messages: string[]; at: number } | null = null

/** Escrituras cuyo aviso de éxito es siempre el de la pantalla: su `X-Mensaje` es solo la etiqueta de la bitácora. */
export const usaTextoDeLaPantalla = (url: string | undefined) => url != null && /\/gestion-estudiantil(\/|$|\?)|\/ciclos-rectores\/\d+\/evaluadores$|\/actualizacion-datos\/configuracion$|\/matricula\/lote\/[a-z-]+$|\/matricula\/\d+\/(soportes\/\d+\/quitar|asignaturas)$/.test(url)

export function noteServerMessage(header: string | undefined | null) {
  if (!header) return
  let message: string
  try {
    message = decodeURIComponent(header).trim()
  } catch {
    return
  }
  if (!message) return
  const now = Date.now()
  if (!pending || now - pending.at > TTL_MS) pending = { messages: [], at: now }
  if (!pending.messages.includes(message)) pending.messages.push(message)
  pending.at = now
}

/** Devuelve (y descarta) el mensaje del servidor pendiente, o `null`. */
export function takeServerMessage(): string | null {
  const current = pending
  pending = null
  if (!current || Date.now() - current.at > TTL_MS) return null
  return current.messages.length === 1 ? current.messages[0] : null
}

/** Texto de un aviso de éxito: el del servidor si lo hay, si no el local. */
export function resolveSuccessMessage(localMessage: string, variant: string | undefined): string {
  // Aviso de la pantalla de "guardado en la cola": el aviso general (`query-client`) ya no se repite.
  marcarSiAvisoCola(localMessage)
  if (variant && variant !== "success") return localMessage
  return takeServerMessage() ?? localMessage
}
