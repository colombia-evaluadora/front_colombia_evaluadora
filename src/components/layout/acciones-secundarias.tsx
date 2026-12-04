import { cloneElement, createContext, useContext, type ComponentProps, type ReactElement, type ReactNode } from "react"
import { Link } from "@tanstack/react-router"

import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { DotsThreeVerticalIcon } from "@/components/ui/icons"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useIsMobile } from "@/hooks/use-mobile"
import { useOnlineOnly } from "@/lib/offline/use-online-only"

/** `true` dentro del ⋮ de `AccionesSecundarias`: las acciones se dibujan como ítems del menú. */
const EnMenuContext = createContext(false)

export function useEnMenuAcciones() {
  return useContext(EnMenuContext)
}

/**
 * Acciones secundarias de la barra de una pantalla de lista (Importar, Configuración, Exportar…), dentro de
 * `TableScreenActions` y antes del primario. En escritorio van como botones; en celular (< 768 px) se agrupan
 * en un ⋮ «Más acciones» para que el primario quede a la vista. Cada hijo decide cómo dibujarse en el menú
 * con `useEnMenuAcciones()`: `AccionBarra` y `ExportDialog` ya lo hacen.
 */
export function AccionesSecundarias({ children }: { children: ReactNode }) {
  const movil = useIsMobile()
  if (!movil) return children
  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger
          render={
            <DropdownMenuTrigger
              render={<Button type="button" variant="outline" color="neutral" size="icon-sm" aria-label="Más acciones" />}
            />
          }
        >
          <DotsThreeVerticalIcon />
        </TooltipTrigger>
        <TooltipContent>Más acciones</TooltipContent>
      </Tooltip>
      {/* `keepMounted`: un diálogo que se abre desde un ítem (Imprimir, Cargar…) sigue montado al cerrarse el menú. */}
      <DropdownMenuContent align="end" className="min-w-56" keepMounted>
        <EnMenuContext value={true}>{children}</EnMenuContext>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

interface AccionBarraProps {
  icono: ReactElement<{ "data-icon"?: string }>
  /** Texto del botón, o del tooltip si es `soloIcono`; en el menú siempre se ve. */
  texto: string
  /** En escritorio, botón de solo ícono con tooltip (p. ej. el engranaje de configuración). */
  soloIcono?: boolean
  /** Ruta a la que lleva (`paths.x.getHref()`); si no, `onClick`. */
  to?: string
  onClick?: () => void
  disabled?: boolean
  /** Sin conexión queda deshabilitada con el aviso estándar. */
  soloEnLinea?: boolean
}

/** Acción secundaria de la barra: botón outline neutral en escritorio, ítem del ⋮ en celular. */
export function AccionBarra({ icono, texto, soloIcono, to, onClick, disabled, soloEnLinea }: AccionBarraProps) {
  const enMenu = useEnMenuAcciones()
  const enLinea = useOnlineOnly()
  const sinConexion = Boolean(soloEnLinea && enLinea.disabled)
  const deshabilitada = disabled || sinConexion

  if (enMenu)
    return (
      <DropdownMenuItem
        disabled={deshabilitada}
        onClick={onClick}
        render={to && !deshabilitada ? <Link to={to} /> : undefined}
      >
        {icono}
        {texto}
      </DropdownMenuItem>
    )

  const boton = (
    <Button
      type="button"
      variant="outline"
      color="neutral"
      size={soloIcono ? "icon-sm" : "sm"}
      aria-label={soloIcono ? texto : undefined}
      disabled={deshabilitada}
      onClick={onClick}
      render={to && !deshabilitada ? <Link to={to} /> : undefined}
      nativeButton={!(to && !deshabilitada)}
    >
      {soloIcono ? icono : <>{iconoInicio(icono)}{texto}</>}
    </Button>
  )
  if (!soloIcono && !sinConexion) return boton
  return (
    <Tooltip>
      <TooltipTrigger render={<span className="inline-flex" />}>{boton}</TooltipTrigger>
      <TooltipContent>{sinConexion ? enLinea.tooltip : texto}</TooltipContent>
    </Tooltip>
  )
}

/** El ícono de un botón con texto va a la izquierda (`data-icon="inline-start"`, CLAUDE.md §13). */
function iconoInicio(icono: ReactElement<{ "data-icon"?: string }>) {
  return cloneElement(icono, { "data-icon": "inline-start" })
}

/**
 * Disparador de un diálogo que es acción secundaria de la barra: `<DialogTrigger render={<BotonAccionBarra />}>`.
 * Botón outline neutral en escritorio; dentro del ⋮ de `AccionesSecundarias`, ítem del menú.
 */
export function BotonAccionBarra({ children, ...props }: ComponentProps<typeof Button>) {
  const enMenu = useEnMenuAcciones()
  if (enMenu)
    return (
      <DropdownMenuItem {...(props as ComponentProps<typeof DropdownMenuItem>)} closeOnClick>
        {children}
      </DropdownMenuItem>
    )
  return (
    <Button type="button" variant="outline" color="neutral" size="sm" {...props}>
      {children}
    </Button>
  )
}
