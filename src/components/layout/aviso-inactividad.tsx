import { useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { useQueryClient } from "@tanstack/react-query"
import { useRouter } from "@tanstack/react-router"

import { Button } from "@/components/ui/button"
import { CheckIcon, SpinnerIcon, WarningIcon } from "@/components/ui/icons"
import {
  CLAVE_ACTIVIDAD,
  CLAVE_CIERRE,
  CLAVE_LATIDO,
  calcularFase,
  mensajeInactividad,
  tocaLatido,
} from "@/components/layout/aviso-inactividad-estado"
import { useRetirarAviso } from "@/components/notice/notice-context"
import { paths } from "@/config/paths"
import { refreshAccessToken, setAuthToken } from "@/lib/api-client"
import { avisar } from "@/lib/avisar"
import { getUser, useLogout } from "@/lib/auth"
import { NetworkSessionError } from "@/lib/network-error"

const EVENTOS = ["pointerdown", "pointermove", "keydown", "wheel", "touchstart", "scroll"] as const
/** Sin escribir en localStorage en cada evento: basta una vez cada 15 s. */
const ESCRITURA_MS = 15_000

const MENSAJE_INACTIVIDAD = "Su sesión se cerró por inactividad. Vuelva a iniciar sesión."
const MENSAJE_SESION_MUERTA = "Su sesión ya no está activa. Vuelva a iniciar sesión."
const MENSAJES_DE_CIERRE = [MENSAJE_INACTIVIDAD, MENSAJE_SESION_MUERTA]

function leer(clave: string): number {
  try {
    return Number(localStorage.getItem(clave) ?? 0) || 0
  } catch {
    return 0
  }
}

function escribir(clave: string, valor: number) {
  try {
    localStorage.setItem(clave, String(valor))
  } catch {
    // Sin almacenamiento: cuenta solo esta pestaña.
  }
}

/** Donde empieza el contenido: el aviso no tapa el menú lateral, abierto o contraído. */
function inicioDelContenido(): number {
  const contenido = document.querySelector<HTMLElement>("[data-slot=app-content]")
  if (!contenido) return 0
  return contenido.getBoundingClientRect().left + parseFloat(getComputedStyle(contenido).paddingLeft)
}

/**
 * Aviso de inactividad (Guía de Diseño UX §8.5, regla 27) como franja fija
 * bajo la cabecera, al ancho del contenido. No bloquea la pantalla, así que escribir o hacer clic también renueva:
 * a quien sigue trabajando no se le cierra la sesión. La actividad de cualquier pestaña cuenta
 * (localStorage).
 *
 * «Seguir conectado» renueva la sesión con `POST /auth/refresh`. Si el servidor
 * ya no la reconoce se cierra la sesión local y se va al login con `redirectTo`,
 * en vez de quedarse con un mensaje y sin salida. Lo que pasaba en testv2: otra
 * pestaña (o este mismo temporizador, atrasado por estar la pestaña oculta)
 * cerraba la sesión por inactividad; `POST /auth/logout` revoca la familia y
 * borra la cookie `sso_refresh` para TODAS las pestañas, y la que quedaba con el
 * aviso abierto hacía un refresh sin cookie (401 `no_refresh_cookie`).
 * El cierre se difunde a las demás pestañas (`CLAVE_CIERRE`). auth-center aplica
 * también los 30 minutos (`session_idle`), contados desde la última renovación: por
 * eso la actividad renueva la sesión cada 10 minutos (`LATIDO_MS`).
 */
export function AvisoInactividad() {
  const logout = useLogout()
  const queryClient = useQueryClient()
  const router = useRouter()
  const ultimo = useRef(Date.now())
  const cerrando = useRef(false)
  const abiertoRef = useRef(false)
  const [restanteMs, setRestanteMs] = useState<number | null>(null)
  const [izquierda, setIzquierda] = useState(0)
  const [renovando, setRenovando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  useRetirarAviso(MENSAJES_DE_CIERRE)

  /**
   * Cierre limpio + login con vuelta a la ruta actual. `avisarOtras` deja la
   * marca para que las demás pestañas hagan lo mismo (no la deja quien
   * reacciona a la marca, para no rebotar).
   */
  async function cerrarSesion(mensaje: string, { avisarOtras = true } = {}) {
    if (cerrando.current) return
    cerrando.current = true
    const redirectTo = router.state.location.href
    if (avisarOtras) escribir(CLAVE_CIERRE, Date.now())
    try {
      await logout.mutateAsync(undefined)
    } catch {
      // El servidor rechazó el logout: igual se limpia este equipo, la sesión
      // ya no se puede usar desde acá.
      setAuthToken(null)
      queryClient.clear()
    }
    abiertoRef.current = false
    setRestanteMs(null)
    avisar(mensaje, { variant: "info", autoCloseMs: 60_000 })
    await router.navigate({ to: paths.auth.login.path, search: { redirectTo } })
  }

  function registrarActividad() {
    const ahora = Date.now()
    ultimo.current = ahora
    escribir(CLAVE_ACTIVIDAD, ahora)
    // Latido: con actividad, renovar en el servidor cada 10 min para que su corte de 30 no
    // alcance a quien sigue trabajando (ver LATIDO_MS). Un fallo lo resuelve la siguiente
    // petición (401) o el aviso; aquí no se cierra nada.
    if (tocaLatido(ahora, leer(CLAVE_LATIDO))) {
      escribir(CLAVE_LATIDO, ahora)
      refreshAccessToken().catch(() => {})
    }
  }

  function revisar() {
    if (cerrando.current) return
    // El servidor cuenta los 30 min desde el último latido, no desde la última actividad (que puede
    // ir hasta LATIDO_MS por delante): contar desde el más antiguo evita un cierre sin aviso.
    const actividad = Math.max(ultimo.current, leer(CLAVE_ACTIVIDAD))
    const latido = leer(CLAVE_LATIDO)
    const { fase, restanteMs: resta } = calcularFase(Date.now(), latido > 0 ? Math.min(actividad, latido) : actividad)
    if (fase === "expirado") {
      void cerrarSesion(MENSAJE_INACTIVIDAD)
      return
    }
    abiertoRef.current = fase === "aviso"
    setRestanteMs(fase === "aviso" ? resta : null)
    if (fase === "aviso") setIzquierda(inicioDelContenido())
    if (fase !== "aviso") setError(null)
  }

  useEffect(() => {
    registrarActividad()
    const marcar = (e: Event) => {
      if (cerrando.current) return
      if (abiertoRef.current) {
        // Mover el mouse o desplazarse no alcanza con el aviso a la vista.
        if (e.type !== "keydown" && e.type !== "pointerdown") return
        if (e.target instanceof Element && e.target.closest("[data-aviso-inactividad]")) return
        registrarActividad()
        revisar()
        return
      }
      if (Date.now() - ultimo.current < ESCRITURA_MS) return
      registrarActividad()
    }
    const enStorage = (e: StorageEvent) => {
      if (e.key === CLAVE_CIERRE && e.newValue) void cerrarSesion(MENSAJE_INACTIVIDAD, { avisarOtras: false })
      else if (e.key === CLAVE_ACTIVIDAD) revisar()
    }
    EVENTOS.forEach((e) => window.addEventListener(e, marcar, { passive: true, capture: true }))
    window.addEventListener("storage", enStorage)
    // Al volver a la pestaña (o despertar el equipo) se revisa enseguida: los
    // temporizadores de pestañas ocultas se atrasan.
    document.addEventListener("visibilitychange", revisar)
    const timer = window.setInterval(revisar, 1_000)
    return () => {
      EVENTOS.forEach((e) => window.removeEventListener(e, marcar, { capture: true }))
      window.removeEventListener("storage", enStorage)
      document.removeEventListener("visibilitychange", revisar)
      window.clearInterval(timer)
    }
    // El efecto corre una vez por montaje; las funciones leen refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function seguirConectado() {
    // Primero la actividad: así el temporizador no cierra mientras se renueva.
    registrarActividad()
    setRenovando(true)
    setError(null)
    try {
      const usuario = await queryClient.fetchQuery({ queryKey: ["auth-user"], queryFn: getUser, staleTime: 0 })
      if (usuario) {
        abiertoRef.current = false
        setRestanteMs(null)
      } else await cerrarSesion(MENSAJE_SESION_MUERTA)
    } catch (e) {
      // Solo un error de red deja la sesión en duda: se puede reintentar.
      if (e instanceof NetworkSessionError) setError("No se pudo renovar la sesión. Revise su conexión e intente de nuevo.")
      else await cerrarSesion(MENSAJE_SESION_MUERTA)
    } finally {
      setRenovando(false)
    }
  }

  if (restanteMs == null) return null

  // Por encima de los modales (z-50): se tiene que ver también con uno abierto.
  const aviso = (
    <div
      role="alert"
      data-aviso-inactividad
      style={{ left: izquierda }}
      className="border-yellow-stroke bg-card fixed top-16 right-4 z-[60] overflow-hidden rounded-lg border shadow-md motion-safe:animate-in motion-safe:fade-in"
    >
      <div className="bg-yellow-22 flex flex-wrap items-center gap-x-4 gap-y-2 px-3 py-2 text-sm">
        <WarningIcon className="text-yellow size-5 shrink-0" aria-hidden />
        <p className="min-w-0 flex-1 basis-60">
          {mensajeInactividad(restanteMs)}
          {error ? <span className="text-red block">{error}</span> : null}
        </p>
        <Button color="primary" size="sm" disabled={renovando} aria-busy={renovando} onClick={() => void seguirConectado()}>
          {renovando ? <SpinnerIcon data-icon="inline-start" className="animate-spin" /> : <CheckIcon data-icon="inline-start" />}
          {renovando ? "Renovando…" : "Seguir conectado"}
        </Button>
      </div>
    </div>
  )
  return (
    <>
      {/* Reserva el alto de la franja fija para que no tape el título de la pantalla. */}
      <div aria-hidden className="h-18 shrink-0 max-sm:h-30" />
      {createPortal(aviso, document.body)}
    </>
  )
}
