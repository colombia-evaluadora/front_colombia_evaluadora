import type { ReactNode } from "react"

import { Alert, AlertAction, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { ControlPointIcon, InfoIcon, WarningIcon } from "@/components/ui/icons"
import { Spinner } from "@/components/ui/spinner"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

/** Línea de acciones de una pestaña de la ficha: a la derecha, sobre la tabla (D.2.FIC.2 a 4). */
export function BarraPestana({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-end justify-end gap-2">{children}</div>
}

/**
 * Acción principal de una pestaña («Proponer compromiso», «Aportar evidencia», «Registrar seguimiento»). No se muestra
 * a la función que nunca la tiene (el superior no aporta evidencias); a la que la tiene pero no ahora, va deshabilitada
 * con el porqué en el tooltip.
 */
export function BotonAccionPestana({
  visible = true,
  disabled,
  motivo,
  onClick,
  children,
}: {
  visible?: boolean
  disabled: boolean
  motivo: string
  onClick: () => void
  children: ReactNode
}) {
  if (!visible) return null
  const boton = (
    <Button size="sm" disabled={disabled} onClick={onClick}>
      <ControlPointIcon data-icon="inline-start" />
      {children}
    </Button>
  )
  if (!disabled) return boton
  return (
    <Tooltip>
      <TooltipTrigger render={<span tabIndex={0} className="inline-flex" />}>{boton}</TooltipTrigger>
      <TooltipContent className="max-w-72">{motivo}</TooltipContent>
    </Tooltip>
  )
}

/**
 * Botón de la barra de una pestaña con el porqué en el tooltip cuando está deshabilitado (Registrar valoración con una
 * solicitud sobre el evaluador, Cerrar el plan con acciones abiertas…). `pendiente` muestra el spinner.
 */
export function BotonConMotivo({
  variant = "fill",
  color = "primary",
  icono,
  disabled,
  motivo,
  pendiente,
  onClick,
  children,
}: {
  variant?: "fill" | "outline"
  color?: "primary" | "neutral"
  icono: ReactNode
  disabled?: boolean
  motivo?: string | null
  pendiente?: boolean
  onClick: () => void
  children: ReactNode
}) {
  const boton = (
    <Button size="sm" variant={variant} color={color} disabled={disabled || pendiente} onClick={onClick}>
      {pendiente ? <Spinner data-icon="inline-start" /> : icono}
      {children}
    </Button>
  )
  if (!disabled || !motivo) return boton
  return (
    <Tooltip>
      <TooltipTrigger render={<span tabIndex={0} className="inline-flex" />}>{boton}</TooltipTrigger>
      <TooltipContent className="max-w-72">{motivo}</TooltipContent>
    </Tooltip>
  )
}

/**
 * Aviso de una pestaña con el `Alert` común (caja con borde, CLAUDE.md §13): «Insumo para el evaluador…» (D.2.FIC.20),
 * «Se copió la valoración preliminar…» con Deshacer (D.2.FIC.5a-bis), el plan obligatorio…
 */
export function AvisoPestana({ children, accion, color = "info" }: { children: ReactNode; accion?: ReactNode; color?: "info" | "warning" }) {
  return (
    <Alert variant={color} role="status">
      {color === "info" ? <InfoIcon aria-hidden /> : <WarningIcon aria-hidden />}
      <AlertDescription>{children}</AlertDescription>
      {accion ? <AlertAction className="top-1.5">{accion}</AlertAction> : null}
    </Alert>
  )
}
