/**
 * Registro del Service Worker de la PWA y aviso de nueva versión (plan §7.10,
 * spec `app-shell`).
 *
 * - No se registra con MSW activo (sólo debe existir el worker de MSW).
 * - Con el modo offline en `off` (kill-switch) se DESREGISTRA el SW de la app
 *   (no el de MSW) y se borran sus caches; IndexedDB no se toca.
 * - `registerType: "prompt"`: la versión nueva queda en espera y se muestra un
 *   banner persistente con "Actualizar". Nunca se activa sola, y "Actualizar" no
 *   aplica mientras haya una sincronización en curso (`isSyncInProgress`).
 */
import { env } from "@/config/env"
import { getOfflineMode, resolveOfflineMode } from "@/lib/offline/offline-mode"

/** Revisa si hay una versión nueva cada hora en pestañas que quedan abiertas. */
const UPDATE_CHECK_MS = 60 * 60 * 1000

/**
 * `true` mientras la outbox esté enviando un lote u ops `inflight` (D-F2-13).
 */
export function isSyncInProgress(): boolean {
  return syncInProgressProbe()
}

let syncInProgressProbe: () => boolean = () => false

/** La outbox registra su sonda (evita que este módulo dependa de ella). */
export function setSyncInProgressProbe(probe: () => boolean) {
  syncInProgressProbe = probe
}

let applyUpdate: (() => Promise<void>) | null = null
let updateDeferred = false

/**
 * La outbox (Fase 2) debe llamarla al terminar un lote: si el usuario pidió
 * actualizar mientras sincronizaba, la versión nueva se aplica ahora.
 */
export function notifySyncIdle() {
  if (updateDeferred && applyUpdate && !isSyncInProgress()) {
    updateDeferred = false
    void applyUpdate()
  }
}

type VersionNueva = "ninguna" | "lista" | "esperando"

let versionNueva: VersionNueva = "ninguna"
const oyentes = new Set<() => void>()

function cambiarVersionNueva(estado: VersionNueva) {
  versionNueva = estado
  for (const oyente of oyentes) oyente()
}

/** Lo lee `NewVersionBanner`. `esperando`: se aplica al terminar de sincronizar. */
export const versionNuevaStore = {
  get: () => versionNueva,
  subscribe(oyente: () => void) {
    oyentes.add(oyente)
    return () => {
      oyentes.delete(oyente)
    }
  },
}

export function actualizarVersion() {
  if (isSyncInProgress()) {
    updateDeferred = true
    cambiarVersionNueva("esperando")
    return
  }
  void applyUpdate?.()
}

/** Desregistra el SW de la PWA (deja el de MSW) y borra sus caches. */
export async function unregisterAppServiceWorker() {
  if (!("serviceWorker" in navigator)) return
  const registrations = await navigator.serviceWorker.getRegistrations()
  await Promise.all(
    registrations
      .filter((r) => {
        const url = (r.active ?? r.waiting ?? r.installing)?.scriptURL ?? ""
        return !url.endsWith("/mockServiceWorker.js")
      })
      .map((r) => r.unregister()),
  )
  if ("caches" in window) {
    const keys = await caches.keys()
    await Promise.all(keys.filter((k) => k.startsWith("workbox-")).map((k) => caches.delete(k)))
  }
}

/** Se llama una vez al arrancar (`main.tsx`). Nunca tira ni bloquea el render. */
export async function setupServiceWorker() {
  if (env.ENABLE_API_MOCKING || !import.meta.env.PROD) return
  if (!("serviceWorker" in navigator)) return
  try {
    if (getOfflineMode() === "off" || (await resolveOfflineMode()) === "off") {
      await unregisterAppServiceWorker()
      return
    }
    const { registerSW } = await import("virtual:pwa-register")
    const updateSW = registerSW({
      onNeedRefresh: () => cambiarVersionNueva("lista"),
      onRegisteredSW(_url, registration) {
        if (!registration) return
        setInterval(() => {
          if (navigator.onLine) void registration.update().catch(() => undefined)
        }, UPDATE_CHECK_MS)
      },
    })
    applyUpdate = () => updateSW(true)
  } catch (error) {
    console.warn("[sw] no se pudo registrar el service worker", error)
  }
}
