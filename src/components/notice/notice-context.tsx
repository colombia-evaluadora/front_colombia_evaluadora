"use no memo"

// El React Compiler asume que las variables que lee un efecto son puras
// respecto al render (props/estado/refs) y no una variable mutable de
// MÓDULO como `pendingNotice`, escrita imperativamente por `queueNotice()`
// desde OTRO componente. Al compilar `NoticeProvider`, el compilador
// eliminó la copia local `const queued = pendingNotice` (la vio como
// redundante) y sustituyó sus usos directamente por `pendingNotice` —
// pero para entonces la línea siguiente ya la había puesto en `null`, así
// que el `if (queued)` quedaba compilado como `if (pendingNotice)`
// evaluado DESPUÉS de vaciarla: siempre `false`. Resultado en producción:
// `queueNotice()` nunca disparaba el aviso en la pantalla de destino —ni
// el de "Actividad creada/actualizada correctamente" del Planeador, ni el
// de "Unidad creada/actualizada"— aunque en el código fuente el orden de
// las líneas es correcto. Esta directiva deja el archivo fuera de la
// optimización para que el swap "leer y vaciar" corra tal como está
// escrito.
//
// Hoy ese swap vive dentro de `pendingNoticeStore.take()` (una llamada a
// función, que el compilador no puede reordenar), pero la directiva se
// mantiene: el efecto de `NoticeProvider` sigue tocando estado de módulo
// (`activeNoticeProviders`) y no vale la pena el riesgo de reintroducir el
// bug por un archivo tan chico.

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react"
import { createPortal } from "react-dom"

import { useAnfitrionEnModal } from "@/components/notice/anfitrion-en-modal"
import { NoticeBanner, type Notice, type NoticeVariant } from "@/components/notice/notice-banner"
import { elegirDuenoOutlet, type OutletRegistration } from "@/components/notice/outlet-owner"
import { pendingNoticeStore, type NotifyOptions } from "@/components/notice/pending-notice"
import { setSuppressGlobalErrorToast } from "@/lib/api-client"
import { avisar, avisarSinBanner, registrarAvisador } from "@/lib/avisar"
import { resolveSuccessMessage } from "@/lib/server-message"
import { esReporteNoConfigurado } from "@/lib/reporte-no-configurado"

interface NoticeDispatch {
  notify: (message: string, options?: NotifyOptions) => void
  dismiss: () => void
}

const DEFAULT_AUTO_CLOSE: Record<NoticeVariant, number> = {
  info: 7000,
  success: 7000,
  warning: 12000,
  error: 12000,
}

const FALLBACK: NoticeDispatch = {
  notify: (localMessage, options) => {
    if (esReporteNoConfigurado(localMessage)) return
    avisar(resolveSuccessMessage(localMessage, options?.variant), options)
  },
  dismiss: () => {},
}

interface ActiveNotice extends Notice {
  variant: NoticeVariant
  autoCloseMs: number
}

const NoticeDispatchContext = createContext<NoticeDispatch>(FALLBACK)
const NoticeStateContext = createContext<ActiveNotice | null>(null)

interface OutletRegistry {
  duenoId: string | null
  register: (registro: OutletRegistration) => () => void
}

// Sin provider no hay aviso que pintar; el valor por defecto no restringe nada.
const OutletRegistryContext = createContext<OutletRegistry | null>(null)

export function useNotify(): NoticeDispatch {
  return useContext(NoticeDispatchContext)
}

/** Al montarse, quita un aviso de la pantalla anterior que aquí ya no aplica. */
export function useRetirarAviso(mensajes: readonly string[]) {
  const notice = useContext(NoticeStateContext)
  const { dismiss } = useContext(NoticeDispatchContext)
  useEffect(() => {
    if (notice && mensajes.includes(notice.message)) dismiss()
    // Solo al montar: después, el mismo aviso puede ser nuevo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
}

let activeNoticeProviders = 0

/**
 * Encola un aviso para que lo muestre el `NoticeProvider` de la pantalla de
 * DESTINO al montarse (patrón "guardar y navegar"; ver `pending-notice.ts`).
 */
export function queueNotice(message: string, options?: NotifyOptions) {
  pendingNoticeStore.set({ message: resolveSuccessMessage(message, options?.variant), options })
}

interface NoticeProviderProps {
  children: ReactNode
  /**
   * El de `provider.tsx`: recoge lo que avisan las pantallas sin provider propio y el código fuera de React
   * (`avisar`). No silencia los errores generales de axios, los muestra.
   */
  raiz?: boolean
}

export function NoticeProvider({ children, raiz = false }: NoticeProviderProps) {
  const [notice, setNotice] = useState<ActiveNotice | null>(null)
  const idRef = useRef(0)
  const registrosRef = useRef<OutletRegistration[]>([])
  const [duenoId, setDuenoId] = useState<string | null>(null)

  // Aunque la página y una `TableScreenToolbar` monten cada una su
  // `NoticeOutlet`, sólo uno pinta: el prioritario (la toolbar) y, si no hay,
  // el primero registrado. Si el dueño se desmonta, pasa al siguiente.
  const register = useCallback((registro: OutletRegistration) => {
    registrosRef.current = [...registrosRef.current, registro]
    setDuenoId(elegirDuenoOutlet(registrosRef.current))
    return () => {
      registrosRef.current = registrosRef.current.filter((r) => r.id !== registro.id)
      setDuenoId(elegirDuenoOutlet(registrosRef.current))
    }
  }, [])
  const anfitrion = useAnfitrionEnModal(raiz ? notice?.id : undefined)
  const registry = useMemo(
    () => ({ duenoId: anfitrion ? null : duenoId, register }),
    [anfitrion, duenoId, register],
  )

  const mostrar = useCallback((message: string, options?: NotifyOptions) => {
    // P.10: ese error ya lo muestra el modal global; no se repite como aviso breve.
    if (esReporteNoConfigurado(message)) return
    // Una pantalla con provider pero sin `NoticeOutlet` no tendría dónde pintarlo: sale en el aviso general.
    if (registrosRef.current.length === 0) return raiz ? avisarSinBanner(message, options) : avisar(message, options)
    const variant = options?.variant ?? "success"
    idRef.current += 1
    setNotice({
      id: idRef.current,
      message,
      variant,
      autoCloseMs: options?.autoCloseMs ?? DEFAULT_AUTO_CLOSE[variant],
      action: options?.action,
    })
  }, [raiz])

  // El texto del servidor (header X-Mensaje, sso V590) gana sobre el local.
  const notify = useCallback(
    (message: string, options?: NotifyOptions) => mostrar(resolveSuccessMessage(message, options?.variant), options),
    [mostrar],
  )

  useEffect(() => (raiz ? registrarAvisador(mostrar) : undefined), [raiz, mostrar])

  useEffect(() => {
    if (raiz) return
    activeNoticeProviders += 1
    setSuppressGlobalErrorToast(true)
    // El aviso encolado lo comparte cualquier `NoticeProvider` montado al
    // mismo tiempo (StrictMode re-invoca este efecto, y dos pantallas pueden
    // solaparse un instante durante la navegación): `take()` lo lee y lo
    // vacía en una sola operación, así que se muestra una sola vez.
    const queued = pendingNoticeStore.take()
    if (queued) {
      notify(queued.message, queued.options)
    }
    return () => {
      activeNoticeProviders -= 1
      if (activeNoticeProviders === 0) setSuppressGlobalErrorToast(false)
    }
  }, [notify, raiz])

  // El vencimiento vive acá y no en el banner: un `NoticeOutlet` que se
  // desmonta y vuelve a montar (un diálogo que se cierra y se reabre, un
  // formulario del que se sale a la tabla del mismo layout) reiniciaba el
  // temporizador y el aviso viejo reaparecía completo. Así vence a su hora
  // aunque nadie lo esté mostrando. `autoCloseMs: 0` = no vence.
  useEffect(() => {
    if (!notice?.autoCloseMs) return
    const { id, autoCloseMs } = notice
    const timeout = setTimeout(() => setNotice((current) => (current?.id === id ? null : current)), autoCloseMs)
    return () => clearTimeout(timeout)
  }, [notice])

  const dismiss = useCallback(() => setNotice(null), [])

  const dispatch = useMemo(() => ({ notify, dismiss }), [notify, dismiss])

  return (
    <NoticeDispatchContext.Provider value={dispatch}>
      <NoticeStateContext.Provider value={notice}>
        <OutletRegistryContext.Provider value={registry}>{children}</OutletRegistryContext.Provider>
        {anfitrion &&
          createPortal(<NoticeBanner notice={notice} onClose={dismiss} variant={notice?.variant} />, anfitrion)}
      </NoticeStateContext.Provider>
    </NoticeDispatchContext.Provider>
  )
}

export function NoticeOutlet({ className, prioritario = false }: { className?: string; prioritario?: boolean }) {
  const notice = useContext(NoticeStateContext)
  const { dismiss } = useContext(NoticeDispatchContext)
  const registry = useContext(OutletRegistryContext)
  const id = useId()
  const register = registry?.register

  useEffect(() => register?.({ id, prioritario }), [register, id, prioritario])

  if (registry && registry.duenoId !== id) return null

  return (
    <NoticeBanner
      key={notice?.id}
      notice={notice}
      onClose={dismiss}
      variant={notice?.variant}
      className={className}
    />
  )
}
