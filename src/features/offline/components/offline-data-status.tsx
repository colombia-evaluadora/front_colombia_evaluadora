import { useEffect, useRef, useState, useSyncExternalStore, type ReactElement } from "react"
import { formatDistanceToNowStrict } from "date-fns"
import { es } from "date-fns/locale"
import { useQueryClient } from "@tanstack/react-query"

import { avisar } from "@/lib/avisar"
import {
  BACKGROUND_TOAST,
  PrepareFailedList,
  PrepareOfflineDialog,
} from "@/components/offline/prepare-offline-dialog"
import { prepareFreshness, type PrepareFreshness } from "@/components/offline/prepare-offline-plan"
import { Button } from "@/components/ui/button"
import { CloudAlertIcon, CloudCheckIcon, CloudOffIcon, CloudSyncIcon, XIcon } from "@/components/ui/icons"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { Progress } from "@/components/ui/progress"
import { getOfflineMode } from "@/lib/offline/offline-mode"
import { hasVault } from "@/lib/offline/vault"
import { getActivePersistUser, getDeviceMode } from "@/lib/offline/query-persister"
import { useOnlineOnly } from "@/lib/offline/use-online-only"
import { cn } from "@/lib/utils"
import { hasResumableCheckpoint,
  cancelPrepare,
  listenPrepareChannel,
  prepareStore,
  preparePercent,
  type PrepareSnapshot,
} from "@/features/offline/lib/prepare-engine"
import { retryFailedPrepare } from "@/features/offline/lib/prepare-job"
import { failedCountText } from "@/features/offline/lib/prepare-labels"

const TONO: Record<PrepareFreshness, string> = {
  fresca: "text-green",
  envejeciendo: "text-yellow",
  vieja: "text-red",
}

/** "hace 5 minutos" (se refresca cada minuto). */
function useHaceCuanto(at: number | null): string | null {
  const [, setTick] = useState(0)
  useEffect(() => {
    if (at == null) return
    const timer = setInterval(() => setTick((n) => n + 1), 60_000)
    return () => clearInterval(timer)
  }, [at])
  if (at == null) return null
  return formatDistanceToNowStrict(at, { addSuffix: true, locale: es })
}

/**
 * Aviso al terminar una corrida de ESTA pestaña: siempre si fue a mano o la
 * primera automática; las automáticas siguientes son calladas salvo que algo
 * falle. "Parcial" lleva "Ver detalles", que abre el diálogo con la lista.
 */
function useCompletionToast(snapshot: PrepareSnapshot, onDetails: () => void) {
  const prev = useRef(snapshot)
  useEffect(() => {
    const antes = prev.current
    prev.current = snapshot
    if (!antes.running || snapshot.running) return
    const pedida = antes.origin === "manual" || antes.firstRun
    switch (snapshot.lastOutcome) {
      case "ok":
        if (pedida) avisar("Listo. Este equipo puede usarse sin conexión.")
        break
      case "parcial":
        avisar(`${failedCountText(snapshot.failed.length)} Lo demás quedó guardado.`, {
          variant: "warning",
          action: { label: "Ver detalles", onClick: onDetails },
          autoCloseMs: 15_000,
        })
        break
      case "sin-conexion":
        if (pedida)
          avisar('Preparación detenida sin conexión. Usa "Continuar" cuando vuelva la red.', { variant: "error" })
        break
      case "sin-espacio":
        avisar("No se terminó de preparar: el almacenamiento del equipo está casi lleno.", { variant: "error" })
        break
      case "cancelada":
        avisar("Preparación cancelada. Lo descargado quedó guardado.", { variant: "info" })
        break
      // "sesion": se cerró o venció la sesión. Sin aviso: la persona va a
      // /login y el diálogo muestra "detenida: sesión" al volver.
    }
  }, [snapshot, onDetails])
}

/**
 * Estado de los datos guardados en el header (D-14). Sin corrida: "Datos
 * guardados: hace X" (verde < 7 días, amarillo < 30, rojo después) o "Datos
 * sin guardar", y abre "Preparar sin conexión". Con una corrida en segundo
 * plano (de esta pestaña u otra): "Preparando… 45 %" con un popover de
 * detalle y "Cancelar", sin bloquear nada. Al terminar avisa con un toast.
 * Se ve siempre que el modo offline esté encendido; en un equipo compartido (pestaña del navegador) dice
 * «Usar sin conexión» y el diálogo explica cómo instalar la aplicación.
 */
export function OfflineDataStatus() {
  const queryClient = useQueryClient()
  const snapshot = useSyncExternalStore(
    prepareStore.subscribe,
    prepareStore.getSnapshot,
    prepareStore.getSnapshot,
  )
  const [open, setOpen] = useState(false)
  const [popoverOpen, setPopoverOpen] = useState(false)
  const onlineOnly = useOnlineOnly()
  const hace = useHaceCuanto(snapshot.lastPrepareAt)
  useEffect(() => listenPrepareChannel(), [])
  useCompletionToast(snapshot, () => setOpen(true))
  // Sin PIN nada se prepara solo: se invita una vez por sesión (se puede dejar para después).
  useEffect(() => {
    if (getDeviceMode() !== "personal" || getOfflineMode() === "off" || onlineOnly.disabled) return
    const t = setTimeout(() => {
      const sub = getActivePersistUser()
      if (!sub || sessionStorage.getItem("ce-pin-invitado")) return
      void hasVault(sub).then((tiene) => {
        if (tiene) return
        sessionStorage.setItem("ce-pin-invitado", "1")
        setOpen(true)
      })
    }, 4_000)
    return () => clearTimeout(t)
  }, [onlineOnly.disabled])
  if (getOfflineMode() === "off") return null
  // Visible siempre en el encabezado: es el acceso a «Preparar sin conexión» (ya no va en la barra de las pantallas).
  // En una pestaña del navegador (equipo compartido) no se guarda nada: dice «Usar sin conexión» y el diálogo
  // explica cómo instalar la aplicación.
  const compartido = getDeviceMode() !== "personal"

  const enCurso = !compartido && (snapshot.running || snapshot.remote != null)
  const porcentaje = preparePercent(snapshot)
  const progreso = snapshot.remote ?? snapshot
  let texto: string
  let Icon = CloudOffIcon
  let tono = "text-muted-foreground"
  if (compartido) {
    texto = "Usar sin conexión"
  } else if (enCurso) {
    texto = snapshot.paused
      ? `En pausa sin conexión… ${porcentaje} %`
      : `Preparando… ${porcentaje} %`
    Icon = CloudSyncIcon
    tono = "text-blue"
  } else if (snapshot.lastPrepareAt != null && hace) {
    // Con elementos que fallaron no se puede decir "guardados" en verde. El
    // checkpoint sobrevive a la recarga: solo se borra en una corrida completa.
    const faltantes = snapshot.failed.length > 0 || hasResumableCheckpoint()
    texto = faltantes ? `Datos guardados con faltantes: ${hace}` : `Datos guardados: ${hace}`
    Icon = faltantes ? CloudAlertIcon : CloudCheckIcon
    tono = faltantes ? "text-yellow" : TONO[prepareFreshness(snapshot.lastPrepareAt)]
  } else {
    texto = "Datos sin guardar"
  }

  // Solo ícono sin borde, como los demás del encabezado: el estado va en el tooltip y en el color;
  // mientras prepara, además, el porcentaje.
  const chipProps = {
    variant: "ghost",
    color: "neutral",
    size: enCurso ? "sm" : "icon",
    "data-slot": "offline-data-status",
    "data-estado": texto,
    "aria-label": `Estado de los datos del equipo: ${texto}`,
    className: cn("gap-1", tono),
  } as const
  const contenido = (
    <>
      <Icon
        aria-hidden
        className={cn("size-5", enCurso && "animate-pulse motion-reduce:animate-none")}
      />
      {enCurso && (
        <span aria-hidden className="text-xs font-medium tabular-nums">
          {porcentaje}%
        </span>
      )}
    </>
  )
  const conTooltip = (trigger: ReactElement) => (
    <Tooltip>
      <TooltipTrigger render={trigger}>{contenido}</TooltipTrigger>
      <TooltipContent>{texto}</TooltipContent>
    </Tooltip>
  )

  let control
  if (enCurso) {
    control = (
      <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
        {conTooltip(<PopoverTrigger render={<Button {...chipProps} />} />)}
        <PopoverContent
          align="end"
          className="w-80 max-w-[calc(100vw-2rem)]"
          data-slot="prepare-popover"
        >
          <div className="flex min-w-0 flex-col gap-2">
            <p className="font-semibold">Preparando sin conexión</p>
            <Progress value={porcentaje} aria-label="Progreso de la preparación">
              <span className="text-xs text-muted-foreground tabular-nums">
                {progreso.done} de {progreso.total}
                {snapshot.remote ? " · en otra pestaña" : ""}
                {snapshot.paused ? " · esperando conexión" : ""}
              </span>
            </Progress>
            <p className="text-xs text-muted-foreground">
              Corre en segundo plano: puedes seguir trabajando. Te avisamos al terminar.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                color="neutral"
                size="sm"
                onClick={() => {
                  setPopoverOpen(false)
                  setOpen(true)
                }}
              >
                Ver detalles
              </Button>
              <Button
                variant="ghost"
                color="destructive"
                size="sm"
                onClick={() => {
                  cancelPrepare()
                  setPopoverOpen(false)
                }}
              >
                <XIcon data-icon="inline-start" />
                Cancelar
              </Button>
            </div>
          </div>
        </PopoverContent>
      </Popover>
    )
  } else if (snapshot.lastOutcome === "parcial") {
    control = (
      <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
        {conTooltip(<PopoverTrigger render={<Button {...chipProps} />} />)}
        <PopoverContent
          align="end"
          className="w-80 max-w-[calc(100vw-2rem)]"
          data-slot="prepare-popover"
        >
          <div className="flex min-w-0 flex-col gap-2">
            <p className="font-semibold text-red">{failedCountText(snapshot.failed.length)}</p>
            <PrepareFailedList snapshot={snapshot} />
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                disabled={onlineOnly.disabled}
                onClick={() => {
                  void retryFailedPrepare(queryClient)
                  avisar(BACKGROUND_TOAST, { variant: "info" })
                  setPopoverOpen(false)
                }}
              >
                Reintentar lo que falló
              </Button>
              <Button
                variant="outline"
                color="neutral"
                size="sm"
                onClick={() => {
                  setPopoverOpen(false)
                  setOpen(true)
                }}
              >
                Preparar sin conexión
              </Button>
            </div>
          </div>
        </PopoverContent>
      </Popover>
    )
  } else {
    control = conTooltip(<Button {...chipProps} onClick={() => setOpen(true)} />)
  }

  return (
    <>
      {control}
      <PrepareOfflineDialog open={open} onOpenChange={setOpen} />
    </>
  )
}
