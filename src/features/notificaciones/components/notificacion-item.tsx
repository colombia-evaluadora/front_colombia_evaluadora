import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import type { Notificacion } from "@/features/notificaciones/api/types"
import {
  CATEGORIA_ICONS,
  CUERPO_ES_ENLACE,
  ENLACE_POR_TIPO,
  ETIQUETA_POR_TIPO,
  etiquetaPortal,
} from "@/features/notificaciones/api/ui-mappings"
import { fechaCorta, horaDelDia } from "@/features/notificaciones/lib/agrupar-por-dia"
import { lineasAviso } from "@/features/notificaciones/lib/lineas-aviso"
import { TIPO_INVITACION_GRUPO, esAvisoNoDisponible, tituloNotificacion } from "@/features/notificaciones/lib/deep-link"
import { InvitacionAcciones } from "@/features/notificaciones/components/invitacion-acciones"

interface NotificacionItemProps {
  notificacion: Notificacion
  onOpen: (notificacion: Notificacion) => void
  /**
   * `compact` (campana): fecha corta ("Hoy, 08:00"). Sin él (página, donde las
   * filas ya van agrupadas por día) se muestra la hora exacta: dos acciones
   * iguales con un minuto de diferencia no deben verse "a la vez".
   */
  compact?: boolean
  /** Campana del portal (W.16.ACU.2): «Tipo · fecha», título en negrita, ● azul sin leer y sin «Abrir». */
  portal?: boolean
  /** Tras aceptar una invitación desde la notificación (la campana se cierra). */
  onAccion?: () => void
}

/**
 * Contexto y enlaces extra ("Matrícula · 5-A · Abrir Retirar", AVI.1). Van fuera del
 * botón de la fila: cada enlace marca leída y navega a su propio destino.
 */
function AccionesLinea({
  notificacion: n,
  onOpen,
  compact = false,
}: {
  notificacion: Notificacion
  onOpen: (notificacion: Notificacion) => void
  compact?: boolean
}) {
  if (n.acciones.length === 0) return null
  const enlaces = [{ etiqueta: "Abrir", deepLink: n.deepLink }, ...n.acciones]
  return (
    <span className={cn("flex flex-wrap items-center gap-x-2", compact ? "px-3 pb-3 text-xs" : "pl-11 text-sm")}>
      {n.contexto && <span className="text-muted-foreground">{n.contexto} ·</span>}
      {enlaces.map((a) => (
        <button
          key={a.etiqueta}
          type="button"
          onClick={() => onOpen({ ...n, deepLink: a.deepLink })}
          className="font-medium text-primary underline-offset-2 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/30"
        >
          {a.etiqueta}
        </button>
      ))}
    </span>
  )
}

/** Contenido clicable de una entrada de la bandeja: compartido por la campana y la página. */
export function NotificacionItem({
  notificacion: n,
  onOpen,
  compact = false,
  portal = false,
  onAccion,
}: NotificacionItemProps) {
  const Icono = CATEGORIA_ICONS[n.categoria] ?? CATEGORIA_ICONS.SISTEMA
  const dosLineas = lineasAviso(n)
  const titulo = dosLineas?.titulo ?? tituloNotificacion(n)
  const cuerpo = dosLineas ? dosLineas.bajada : n.cuerpo
  // Si el título repite la etiqueta («Aviso del sistema»), se muestra solo el título con su ícono.
  const etiquetaTipo = ETIQUETA_POR_TIPO[n.tipo]
  const etiqueta = etiquetaTipo != null && titulo.trim() !== etiquetaTipo ? etiquetaTipo : undefined
  // AUTORIZACION_PENDIENTE: el cuerpo ("Abrir Mi cuenta · Autorizar ahora") es el enlace.
  const cuerpoEnlace = CUERPO_ES_ENLACE.has(n.tipo)

  // En la campana del portal solo el chat lleva a quien lo envía como prefijo; los avisos de matrícula y procesos van con su título.
  if (compact && portal) {
    const tituloPortal = n.tipo.startsWith("CHAT_") ? titulo : n.titulo
    return <AvisoPortal notificacion={n} titulo={tituloPortal} cuerpo={cuerpo} onOpen={onOpen} onAccion={onAccion} />
  }

  if (!compact) {
    // Fila de la página (Figma "Notificaciones/Bandeja"): ícono 32px, título
    // con la etiqueta "Sin leer" en la misma línea, bajada en `text-sm` y la
    // hora como columna aparte arriba a la derecha.
    return (
      <>
        <button
          type="button"
          onClick={() => onOpen(n)}
          className="flex w-full min-w-0 items-start gap-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
        >
          <span
            className={cn(
              "grid size-8 shrink-0 place-items-center rounded-full",
              n.leida ? "bg-muted-22 text-muted-foreground" : "bg-primary-22 text-primary",
            )}
          >
            <Icono aria-hidden className="size-4.5" />
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            {etiqueta && <span className="text-xs text-muted-foreground">{etiqueta}</span>}
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className={cn("min-w-0 text-sm text-foreground", dosLineas ? "font-semibold" : !n.leida && "font-medium")}>{titulo}</span>
              {n.leida ? (
                <span className="sr-only">Leída</span>
              ) : (
                <Badge
                  variant="soft"
                  color="primary"
                  className="rounded-full border-primary-stroke font-medium tracking-normal text-foreground"
                >
                  <span aria-hidden className="size-1.5 rounded-full bg-primary" />
                  Sin leer
                </Badge>
              )}
            </span>
            {cuerpo && (
              <span
                className={cn(
                  "line-clamp-2 text-sm whitespace-normal",
                  cuerpoEnlace ? "font-medium text-primary" : "text-muted-foreground",
                )}
              >
                {cuerpo}
              </span>
            )}
            {ENLACE_POR_TIPO[n.tipo] && (
              <span className="text-sm font-medium text-primary underline-offset-2 hover:underline">
                {ENLACE_POR_TIPO[n.tipo]}
              </span>
            )}
          </span>
          <time dateTime={n.creadaEn} className="shrink-0 text-xs text-muted-foreground tabular-nums">
            {horaDelDia(n.creadaEn)}
          </time>
        </button>
        <AccionesLinea notificacion={n} onOpen={onOpen} />
        {n.tipo === TIPO_INVITACION_GRUPO && <InvitacionAcciones notificacion={n} onAbrir={onAccion} />}
      </>
    )
  }

  // Campana (Figma "Panel de la campana" › "Notificación"): ícono de 16px junto
  // al título (siempre en peso medio), fecha corta a la derecha, cuerpo y enlace
  // en 12px. El fondo (leída = gris) lo pone el `<li>` de la campana. El enlace solo dice a dónde
  // lleva: toda la entrada abre el `deepLink`.
  const enlace =
    cuerpoEnlace || n.acciones.length > 0 ? null : (ENLACE_POR_TIPO[n.tipo] ?? (n.deepLink ? "Abrir" : null))
  return (
    <>
      <button
        type="button"
        onClick={() => onOpen(n)}
        className="flex w-full min-w-0 flex-col gap-1 p-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring/30 focus-visible:ring-inset"
      >
        {etiqueta && (
          <span className="text-xs text-muted-foreground">
            {etiqueta} · <time dateTime={n.creadaEn}>{horaDelDia(n.creadaEn)}</time>
          </span>
        )}
        <span className="flex w-full min-w-0 items-center gap-1.5">
          <Icono aria-hidden className="size-4 shrink-0 text-orange" />
          <span
            className={cn(
              "min-w-0 flex-1 text-xs text-foreground",
              dosLineas ? "line-clamp-2 font-semibold whitespace-normal" : "truncate",
              !dosLineas && (etiqueta ? "font-semibold" : "font-medium"),
            )}
          >
            {titulo}
          </span>
          {!etiqueta && (
            <time dateTime={n.creadaEn} className="shrink-0 text-xs text-muted-foreground tabular-nums">
              {fechaCorta(n.creadaEn)}
            </time>
          )}
        </span>
        {cuerpo && (
          <span
            className={cn(
              "line-clamp-2 text-xs",
              cuerpoEnlace ? "text-primary" : dosLineas || etiqueta ? "text-muted-foreground" : "text-foreground",
            )}
          >
            {cuerpo}
          </span>
        )}
        {enlace && <span className="text-xs text-primary underline-offset-2 hover:underline">{enlace}</span>}
        <span className="sr-only">{n.leida ? "Leída" : "Sin leer"}</span>
      </button>
      <AccionesLinea notificacion={n} onOpen={onOpen} compact />
      {/* Invitación a un grupo: Aceptar / Rechazar sin salir de la bandeja (fuera del botón). */}
      {n.tipo === TIPO_INVITACION_GRUPO && <InvitacionAcciones notificacion={n} onAbrir={onAccion} />}
    </>
  )
}

/** Aviso de la campana del portal: el aviso entero es el enlace; el de un comunicado retirado es solo texto. */
function AvisoPortal({
  notificacion: n,
  titulo,
  cuerpo,
  onOpen,
  onAccion,
}: {
  notificacion: Notificacion
  titulo: string
  cuerpo: string | null
  onOpen: (notificacion: Notificacion) => void
  onAccion?: () => void
}) {
  const cabecera = (
    <>
      <span className="flex w-full items-center gap-2 text-xs text-muted-foreground">
        <span className="min-w-0 flex-1">
          {etiquetaPortal(n.tipo)} · <time dateTime={n.creadaEn}>{fechaCorta(n.creadaEn)}</time>
        </span>
        {!n.leida && (
          <>
            <span aria-hidden className="size-2 shrink-0 rounded-full bg-primary" />
            <span className="sr-only">Sin leer</span>
          </>
        )}
      </span>
      <span className={cn("text-xs text-foreground", !n.leida && "font-semibold")}>{titulo}</span>
      {cuerpo && <span className="line-clamp-2 text-xs text-muted-foreground">{cuerpo}</span>}
    </>
  )
  if (esAvisoNoDisponible(n)) {
    return <div className="flex w-full min-w-0 flex-col gap-1 p-3 text-muted-foreground italic">{cabecera}</div>
  }
  return (
    <>
      <button
        type="button"
        onClick={() => onOpen(n)}
        className="flex w-full min-w-0 flex-col gap-1 p-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring/30 focus-visible:ring-inset"
      >
        {cabecera}
      </button>
      {n.tipo === TIPO_INVITACION_GRUPO && <InvitacionAcciones notificacion={n} onAbrir={onAccion} />}
    </>
  )
}
