import { ChipsSeleccion } from "@/components/chips-seleccion"
import { CaretDownIcon } from "@/components/ui/icons"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { inputTriggerVariants, inputVariants, useInputVariant } from "@/components/ui/input"
import { cn } from "@/lib/utils"

export interface OpcionMultiple {
  id: string
  label: string
}

/**
 * Combo de selección múltiple con los elegidos como chips (mismo aspecto que Grado/Grupo): lo usan las
 * herramientas del espacio y cualquier campo que elija varias opciones de una lista servida por el back.
 */
export function SelectorMultiple({
  id,
  etiqueta,
  opciones,
  valor,
  onChange,
  disabled = false,
  invalid = false,
  placeholder = "Seleccione",
}: {
  id?: string
  /** Nombre accesible del combo. */
  etiqueta: string
  opciones: OpcionMultiple[]
  valor: string[]
  onChange: (ids: string[]) => void
  disabled?: boolean
  invalid?: boolean
  placeholder?: string
}) {
  const variante = useInputVariant()

  function alternar(opcionId: string) {
    onChange(valor.includes(opcionId) ? valor.filter((x) => x !== opcionId) : [...valor, opcionId])
  }

  return (
    <DropdownMenu>
      <div
        aria-invalid={invalid || undefined}
        className={cn(
          inputVariants({ variant: variante }),
          inputTriggerVariants({ variant: variante }),
          "relative flex h-10 items-center justify-between gap-2 text-left",
          disabled && "cursor-not-allowed bg-muted/50 opacity-70 hover:border-input",
        )}
      >
        <DropdownMenuTrigger
          render={
            <button
              id={id}
              type="button"
              disabled={disabled}
              aria-label={etiqueta}
              className="absolute inset-0 z-0 cursor-pointer bg-transparent outline-none disabled:cursor-not-allowed"
            />
          }
        />
        {valor.length > 0 ? (
          <ChipsSeleccion
            className="relative z-10"
            elementos={valor.map((v) => ({ id: v, label: opciones.find((o) => o.id === v)?.label ?? v }))}
            deshabilitado={disabled}
            onQuitar={alternar}
          />
        ) : (
          <span className="text-muted-foreground pointer-events-none relative z-10 truncate">{placeholder}</span>
        )}
        <CaretDownIcon className="text-muted-foreground pointer-events-none relative z-10 size-5 shrink-0" />
      </div>
      <DropdownMenuContent align="start" className="max-h-72 min-w-56 overflow-y-auto">
        {opciones.map((o) => (
          <DropdownMenuCheckboxItem key={o.id} checked={valor.includes(o.id)} onCheckedChange={() => alternar(o.id)}>
            {o.label}
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
