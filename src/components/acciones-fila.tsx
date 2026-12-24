import { Fragment, type ReactNode } from "react"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { DotsThreeVerticalIcon } from "@/components/ui/icons"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"


/** Una acción de la fila. Se ve siempre; la que no aplica va `disabled`, no oculta. */
export interface AccionFila {
  id: string
  label: string
  icon: ReactNode
  onSelect: () => void
  disabled?: boolean
  /** Por qué no aplica (texto del backend): el tooltip lo muestra en lugar de la etiqueta cuando está deshabilitada. */
  motivo?: string | null
  /** En el menú ⋮, separador antes de esta acción (p. ej. los documentos). */
  separada?: boolean
  /** Borra el registro o quita acceso (Eliminar, Anular, Retirar…): icono en rojo, también en el hover. «Quitar» no lo lleva (§13). */
  destructiva?: boolean
}

interface Props {
  /** Nombre accesible del ⋮ («Acciones de la observación …»); cada icono usa su `label`. */
  etiqueta: string
  acciones: AccionFila[]
  /**
   * `fila` (por defecto): iconos en el hover de la fila, el sobrante en ⋮.
   * `menu`: todo en un ⋮, para encabezados de detalle donde no hay fila.
   */
  modo?: "fila" | "menu"
  /** Contenido extra al final del ⋮ (p. ej. documentos del encabezado). */
  extra?: ReactNode
}

/**
 * Acciones de una fila de Gestión Estudiantil, como en Matrícula: los iconos aparecen al pasar sobre la
 * fila (el overlay de `DataTable`). Hasta 6 acciones van todas a la vista; desde 7, las 6 primeras como
 * iconos y el resto en un menú ⋮.
 */
export function AccionesFila({ etiqueta, acciones, modo = "fila", extra }: Props) {
  if (modo === "menu") return <MenuAcciones etiqueta={etiqueta} acciones={acciones} extra={extra} />

  const desborda = acciones.length > MAX_ACCIONES_VISIBLES
  const visibles = desborda ? acciones.slice(0, MAX_ACCIONES_VISIBLES) : acciones
  const resto = desborda ? acciones.slice(MAX_ACCIONES_VISIBLES) : []

  return (
    <div className="flex items-center justify-end gap-1">
      {visibles.map((a) =>
        a.disabled && a.motivo ? (
          <Tooltip key={a.id}>
            {/* Un botón deshabilitado no recibe el puntero: el tooltip va en un span enfocable que lo envuelve. */}
            <TooltipTrigger render={<span tabIndex={0} className="inline-flex" />}>
              <Button
                type="button"
                variant="ghost"
                color={a.destructiva ? "destructive" : "neutral"}
                size="icon-sm"
                aria-label={a.label}
                disabled
              >
                {a.icon}
              </Button>
            </TooltipTrigger>
            <TooltipContent className="max-w-72">{a.motivo}</TooltipContent>
          </Tooltip>
        ) : (
          <Tooltip key={a.id}>
            <TooltipTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  color={a.destructiva ? "destructive" : "neutral"}
                  size="icon-sm"
                  aria-label={a.label}
                  disabled={a.disabled}
                  onClick={a.onSelect}
                />
              }
            >
              {a.icon}
            </TooltipTrigger>
            <TooltipContent>{a.label}</TooltipContent>
          </Tooltip>
        ),
      )}
      {(resto.length > 0 || extra) && <MenuAcciones etiqueta={etiqueta} acciones={resto} extra={extra} />}
    </div>
  )
}

function MenuAcciones({ etiqueta, acciones, extra }: { etiqueta: string; acciones: AccionFila[]; extra?: ReactNode }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" color="neutral" size="icon-sm" aria-label={etiqueta} />}>
        <DotsThreeVerticalIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuGroup>
          {acciones.map((a, i) => (
            <Fragment key={a.id}>
              {a.separada && i > 0 && <DropdownMenuSeparator />}
              <DropdownMenuItem
                className="px-2.5 py-1.5 [&_svg:not([class*='size-'])]:size-[15px]"
                disabled={a.disabled}
                onClick={a.onSelect}
                variant={a.destructiva ? "destructive" : undefined}
              >
                {a.icon}
                {a.label}
              </DropdownMenuItem>
            </Fragment>
          ))}
        </DropdownMenuGroup>
        {extra}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** Cuántas acciones caben como iconos en el hover de la fila; de ahí en adelante van al ⋮. */
export const MAX_ACCIONES_VISIBLES = 6

// Botón `icon-sm` (40px) + `gap-1` (4px) + `px-2` del overlay de DataTable (16px).
const BOTON = 40
const GAP = 4
const PADDING = 16

/**
 * Ancho de la columna `actions` para `n` acciones: con 6 o menos, un icono por acción; con más, 6 iconos
 * y el ⋮. DataTable reserva ese ancho en la columna de respiro para que el overlay no tape datos.
 */
export function anchoAccionesFila(n: number): number {
  const huecos = n <= MAX_ACCIONES_VISIBLES ? Math.max(n, 1) : MAX_ACCIONES_VISIBLES + 1
  return huecos * BOTON + (huecos - 1) * GAP + PADDING
}
