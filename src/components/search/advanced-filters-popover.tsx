import { useEffect, useRef, useState, type ReactNode } from "react"

import { CheckIcon, FunnelIcon, FunnelXIcon, XIcon } from "@/components/ui/icons"
import { Button } from "@/components/ui/button"
import { InputGroupButton } from "@/components/ui/input-group"
import {
  Popover,
  PopoverContent,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import { FieldVariantContext } from "@/hooks/use-field-variant"

/** Valores que equivalen a «sin elegir»: «Todos» (vacío) y el centinela de los Select del proyecto. */
const VALORES_VACIOS = new Set(["", "__none__", "todos", "all"])

/**
 * ¿Algún campo del panel tiene un valor elegido? Se mira el DOM del panel y no el estado de cada buscador: así la
 * regla vale para todos sin que cada uno la implemente. Cuenta los textos escritos, los combos y selects con una
 * opción distinta de «Todos» (su input oculto), y las casillas o radios marcados con un valor real.
 */
function tieneValores(panel: HTMLElement): boolean {
  for (const input of panel.querySelectorAll("input, textarea")) {
    const el = input as HTMLInputElement
    if (el.disabled && el.type !== "hidden") continue
    const valor = el.value.trim().toLowerCase()
    if (el.type === "checkbox" || el.type === "radio") {
      if (el.checked && !VALORES_VACIOS.has(valor) && valor !== "on") return true
      if (el.checked && el.type === "checkbox" && valor === "on") return true
      continue
    }
    if (!VALORES_VACIOS.has(valor)) return true
  }
  return false
}

/**
 * El panel de "Filtros avanzados" que cuelga del embudo de cada buscador.
 *
 * Vive acá y no copiado en cada feature porque lo que comparte no es solo el
 * aspecto: también el comportamiento del disparador (relleno cuando hay
 * filtros puestos, contador en un badge) y la estructura del panel. Cuando
 * estaba duplicado en ocho buscadores, cada ajuste de diseño se aplicaba a
 * unos sí y a otros no.
 *
 * Los campos los pone cada buscador como `children`; lo de afuera —título,
 * scroll y el botón de aplicar— lo resuelve este componente.
 */
interface AdvancedFiltersPopoverProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Filtros puestos en total: decide si el embudo se ve activo. */
  activeFilterCount: number
  /** Cuántos de esos son avanzados: es el número del badge. */
  badgeCount: number
  /**
   * "Aplicar filtros" hace submit de este form. Los buscadores que no tienen
   * un `<form>` propio usan `onApply` en su lugar.
   */
  formId?: string
  onApply?: () => void
  /**
   * Deshabilita "Aplicar filtros" -- para buscadores donde una combinación
   * de campos a medio llenar no es un filtro válido (ver `SearchSeguimiento`,
   * que exige jornada+grado+grupo+asignatura completos). Por defecto
   * `false`: no todos los buscadores necesitan esta validación.
   */
  applyDisabled?: boolean
  /**
   * Opcional: agrega "Limpiar filtros" en el pie. Solo para los buscadores con
   * varios ejes, donde volver cada campo a "Todos" a mano es tedioso; el resto
   * se limpia con la X de la barra.
   */
  onClear?: () => void
  /**
   * Ancho del panel según cuánto tenga que mostrar. `sm` para uno o dos
   * controles —un panel ancho con un solo select es casi todo espacio en
   * blanco—; `lg` cuando hay secciones que repartir en columnas.
   */
  size?: "sm" | "lg"
  children: ReactNode
  className?: string
}

export function AdvancedFiltersPopover({
  open,
  onOpenChange,
  activeFilterCount,
  badgeCount,
  formId,
  onApply,
  applyDisabled = false,
  onClear,
  size = "lg",
  children,
  className,
}: AdvancedFiltersPopoverProps) {
  // «Limpiar filtros» y «Aplicar filtros» van deshabilitados si no hay ningún filtro elegido en el panel ni aplicado
  // (regla de UI del proyecto). Se recalcula con cada cambio del panel mientras está abierto.
  const panelRef = useRef<HTMLDivElement>(null)
  const [hayValores, setHayValores] = useState(false)
  useEffect(() => {
    if (!open) return
    let observador: MutationObserver | null = null
    let panel: HTMLElement | null = null
    const calcular = () => panel && setHayValores(tieneValores(panel))
    // El contenido del popover se monta en un portal un instante después de abrir.
    const espera = window.setTimeout(() => {
      panel = panelRef.current
      if (!panel) return
      calcular()
      observador = new MutationObserver(calcular)
      observador.observe(panel, { subtree: true, childList: true, attributes: true, characterData: true })
      panel.addEventListener("input", calcular, true)
      panel.addEventListener("change", calcular, true)
    })
    return () => {
      window.clearTimeout(espera)
      observador?.disconnect()
      panel?.removeEventListener("input", calcular, true)
      panel?.removeEventListener("change", calcular, true)
    }
  }, [open])
  const sinFiltros = !hayValores && activeFilterCount === 0

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <Tooltip>
        <TooltipTrigger
          render={
            <PopoverTrigger
              render={
                <InputGroupButton
                  size="icon-xs"
                  // Con filtros puestos el embudo se rellena (`fill muted`) para
                  // que se lea como un estado activo, no como una acción más de
                  // la barra.
                  variant={activeFilterCount > 0 ? "fill" : "ghost"}
                  color="muted"
                  aria-label="Filtros avanzados"
                  aria-pressed={activeFilterCount > 0}
                  className="relative"
                />
              }
            />
          }
        >
          <FunnelIcon />
          {badgeCount > 0 && (
            <span className="absolute -top-1 -right-1 flex size-3.5 items-center justify-center rounded-full bg-primary text-[0.55rem] font-semibold text-primary-foreground">
              {badgeCount}
            </span>
          )}
        </TooltipTrigger>
        <TooltipContent>Filtros avanzados</TooltipContent>
      </Tooltip>

      {/*
        En `lg`, más ancho que un popover normal para que cada sección reparta
        sus controles en columnas, pero no tanto como para que el recorrido se
        vuelva horizontal. Siempre topado contra el viewport para que siga
        cabiendo en pantallas chicas.
      */}
      <PopoverContent
        align="end"
        className={cn(
          "gap-0 p-0",
          size === "lg" ? "w-[min(42rem,calc(100vw-2rem))]" : "w-[min(22rem,calc(100vw-2rem))]",
          className,
        )}
      >
        {/*
          Sin `border-b`: el panel se lee como un bloque continuo y la jerarquía
          la marca el tamaño del título, no una línea. El `PopoverTitle` del
          design system es versalita —pensado para popovers chicos—, y acá
          encabeza un panel entero.
        */}
        <PopoverHeader className="flex-row items-center justify-between px-4 pt-4">
          <PopoverTitle className="text-xl font-semibold normal-case">
            Filtros avanzados
          </PopoverTitle>
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  color="muted"
                  size="icon-xs"
                  aria-label="Cerrar filtros avanzados"
                  onClick={() => onOpenChange(false)}
                />
              }
            >
              <XIcon />
            </TooltipTrigger>
            <TooltipContent>Cerrar filtros avanzados</TooltipContent>
          </Tooltip>
        </PopoverHeader>

        {/*
          El panel arranca con la variante de campo en `plain`. La barra de
          búsqueda envuelve todo en un `Field variant="outlined"` para su
          etiqueta flotante, y React propaga el contexto también a través del
          portal del popover: sin este corte, cada `FieldLabel` de acá dentro
          —los de las opciones con checkbox, que no cuelgan de un `Field`
          propio— se renderizaba flotante (`position: absolute`) y las opciones
          terminaban apiladas en la esquina del panel, con su contenedor en
          altura 0. Los campos que sí quieren label flotante declaran su
          `variant` y vuelven a poner el contexto.
        */}
        <div ref={panelRef} className="max-h-[60dvh] overflow-y-auto py-4">
          <FieldVariantContext.Provider value="outlined">{children}</FieldVariantContext.Provider>
        </div>

        {/*
          "Limpiar filtros" es opcional (`onClear`) y no reemplaza a la X de la
          barra, que limpia además la búsqueda y está siempre a la vista.
        */}
        <div className="flex items-center justify-end gap-2 px-4 pb-4">
          {onClear && (
            <Button type="button" variant="outline" color="neutral" size="sm" disabled={sinFiltros} onClick={onClear}>
              <FunnelXIcon data-icon="inline-start" />
              Limpiar filtros
            </Button>
          )}
          <Button
            type={formId ? "submit" : "button"}
            form={formId}
            color="primary"
            size="sm"
            disabled={applyDisabled || sinFiltros}
            onClick={onApply}
          >
            <CheckIcon data-icon="inline-start" />
            Aplicar filtros
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}
