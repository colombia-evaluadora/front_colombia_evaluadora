import type { ReactNode } from "react"

import { MagnifyingGlassIcon, XIcon } from "@/components/ui/icons"
import { AdvancedFiltersPopover } from "@/components/search/advanced-filters-popover"
import { Field, FieldLabel } from "@/components/ui/field"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"
import { cn } from "@/lib/utils"

/**
 * La barra de búsqueda de los listados: el input, la X que limpia todo y el
 * embudo con el panel de filtros avanzados.
 *
 * Los filtros aplicados se ven dentro del input, en la sintaxis de
 * `query-syntax.ts` —`estado:(Activo)`—, no como chips debajo. Por eso acá no
 * hay nada que renderizar bajo la barra: quitar un filtro es borrar su texto,
 * y la altura de la barra no cambia según cuántos filtros haya puestos.
 *
 * Los campos del panel los pone cada buscador como `children`.
 */
interface SearchQueryBarProps {
  /** Id del control: lo necesita el `htmlFor` de la etiqueta. */
  id: string
  /** Etiqueta descriptiva («Buscar por nombre…»). Sin ella (o `null`), se usa `placeholder`. */
  label?: string | null
  /** Qué se busca. Se muestra como etiqueta; el input siempre dice «Buscar». */
  placeholder: string
  value: string
  onValueChange: (value: string) => void
  /** Limpia texto y filtros de una vez. */
  onClearAll: () => void
  /** Opcional: "Limpiar filtros" dentro del panel -- ver `AdvancedFiltersPopover`. */
  onClearFilters?: () => void
  /** Filtros puestos en total: decide si el embudo se ve activo. */
  activeFilterCount: number
  /** Cuántos de esos son avanzados: es el número del badge. */
  badgeCount?: number
  open?: boolean
  onOpenChange?: (open: boolean) => void
  /** "Aplicar filtros" hace submit de este form… */
  formId?: string
  /** …o llama a esto, si el panel no tiene un `<form>` propio. */
  onApply?: () => void
  /** Deshabilita "Aplicar filtros" -- ver `AdvancedFiltersPopover`. */
  applyDisabled?: boolean
  /** Ancho del panel de filtros. */
  size?: "sm" | "lg"
  /** Ancho de la barra; por defecto la misma medida en todos los listados. */
  className?: string
  /**
   * Clases del campo en sí (p. ej. `h-12` si un caso puntual necesita otro alto que los botones
   * del toolbar, como pide el diseño de la bandeja de notificaciones).
   */
  inputClassName?: string
  /** Campos del panel de filtros; sin ellos no se muestra el embudo. */
  children?: ReactNode
}

export function SearchQueryBar({
  id,
  label = "Buscar",
  placeholder,
  value,
  onValueChange,
  onClearAll,
  onClearFilters,
  activeFilterCount,
  badgeCount,
  open,
  onOpenChange,
  formId,
  onApply,
  applyDisabled,
  size,
  className,
  inputClassName,
  children,
}: SearchQueryBarProps) {
  /**
   * Guía de diseño (aplica a todos los buscadores): la etiqueta dice qué se busca y el placeholder
   * solo «Buscar». La etiqueta es la descriptiva que pase el buscador o, si no tiene (o es el
   * genérico «Buscar»), el texto que antes iba de placeholder. Siempre se ve, también en los
   * buscadores que antes la ocultaban (`label={null}`). «Buscar por» suelto no dice nada: queda
   * «Buscar».
   */
  const descriptiva = label && label !== "Buscar" ? label : placeholder
  const etiqueta = descriptiva.trim() === "Buscar por" ? "Buscar" : descriptiva
  const input = (
    <InputGroup
      className={cn(
        "h-10 w-full rounded-sm border-input has-[[data-slot=input-group-control]:focus-visible]:border-ring has-[[data-slot=input-group-control]:focus-visible]:ring-2 has-[[data-slot=input-group-control]:focus-visible]:ring-ring/20",
        inputClassName,
      )}
    >
      <InputGroupAddon align="inline-start" className="ml-2">
        <MagnifyingGlassIcon className="size-4 text-muted-foreground" />
      </InputGroupAddon>

      <InputGroupInput
        id={id}
        type="search"
        autoComplete="off"
        placeholder="Buscar"
        value={value}
        onChange={(e) => onValueChange(e.target.value)}
        // La X que Chrome inyecta en los `type="search"` duplicaba a la
        // nuestra —y con otro estilo—, así que se apaga y queda una sola
        // forma de limpiar.
        className="min-w-32 [&::-webkit-search-cancel-button]:appearance-none"
      />

      <InputGroupAddon align="inline-end" className="mr-1 gap-1">
        {/* La X limpia todo —texto y filtros—, así que solo aparece cuando
            hay algo que limpiar. */}
        {(activeFilterCount > 0 || value !== "") && (
          <Tooltip>
            <TooltipTrigger
              render={
                <InputGroupButton
                  size="icon-xs"
                  variant="ghost"
                  color="muted"
                  aria-label="Limpiar búsqueda y filtros"
                  onClick={onClearAll}
                />
              }
            >
              <XIcon />
            </TooltipTrigger>
            <TooltipContent>Limpiar búsqueda y filtros</TooltipContent>
          </Tooltip>
        )}

        {/* Sin campos de panel (p. ej. bandejas que solo buscan por texto) no
            hay embudo: la barra queda igual que en el resto de listados. */}
        {children != null && (
          <AdvancedFiltersPopover
            open={open ?? false}
            onOpenChange={onOpenChange ?? (() => {})}
            activeFilterCount={activeFilterCount}
            badgeCount={badgeCount ?? 0}
            formId={formId}
            onApply={onApply}
            onClear={onClearFilters}
            applyDisabled={applyDisabled}
            size={size}
          >
            {children}
          </AdvancedFiltersPopover>
        )}
      </InputGroupAddon>
    </InputGroup>
  )

  // El `Field` outlined solo aporta la etiqueta flotante: el borde y el foco
  // los sigue pintando el propio `InputGroup`. Sin `aria-label` en el control,
  // para que el nombre accesible lo dé la etiqueta visible.
  return (
    <Field orientation="vertical" variant="outlined" className={cn("w-full max-w-xl", className)}>
      {/* Una sola línea: una etiqueta larga se partía y tapaba las pestañas de arriba. */}
      <FieldLabel htmlFor={id} title={etiqueta} className="block max-w-[calc(100%-1.5rem)] truncate">
        {etiqueta}
      </FieldLabel>
      {input}
    </Field>
  )
}
