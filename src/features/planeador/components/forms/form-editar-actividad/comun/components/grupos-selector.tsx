import { ChipsSeleccion } from "@/components/chips-seleccion"
import { CaretDownIcon } from "@/components/ui/icons"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { inputTriggerVariants, inputVariants, useInputVariant } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { cn } from "@/lib/utils"

export interface OpcionGrupo {
  grupoId: number
  gradoId: number
  /** «Grado/Grupo», como en el resto del Planeador. */
  etiqueta: string
}

/**
 * «Grado/Grupo» del Bloque 1. Al crear admite varios grupos del mismo grado (Regla 112: el primero es
 * el principal y cada uno de los demás se envía como réplica); al modificar, o en una recuperación,
 * es de selección única (Reglas 37 y 112). Con un grupo elegido solo se ofrecen los de su grado.
 */
export function GruposSelector({
  id,
  opciones,
  valor,
  onChange,
  unico = false,
  disabled = false,
  invalid = false,
  etiquetaRespaldo,
}: {
  id?: string
  opciones: OpcionGrupo[]
  /** Ids de grupo elegidos; el primero es el principal. */
  valor: number[]
  onChange: (ids: number[]) => void
  unico?: boolean
  disabled?: boolean
  invalid?: boolean
  /** Texto cuando el grupo guardado no está en `opciones` (el docente ya no lo dicta). */
  etiquetaRespaldo?: string
}) {
  const variante = useInputVariant()
  const gradoElegido = opciones.find((o) => o.grupoId === valor[0])?.gradoId
  const ofrecidos = gradoElegido == null ? opciones : opciones.filter((o) => o.gradoId === gradoElegido)

  if (unico) {
    return (
      <Select
        value={valor[0] != null ? String(valor[0]) : "__none__"}
        onValueChange={(v) => {
          if (!v) return
          onChange(v === "__none__" ? [] : [Number(v)])
        }}
        disabled={disabled}
      >
        <SelectTrigger variant="outlined" id={id} aria-invalid={invalid || undefined}>
          <SelectValue placeholder="Seleccione">
            {(v) => (v === "__none__" ? "Seleccione" : (opciones.find((o) => String(o.grupoId) === v)?.etiqueta ?? etiquetaRespaldo ?? "Seleccione"))}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="__none__">Seleccione</SelectItem>
          {opciones.map((o) => (
            <SelectItem key={o.grupoId} value={String(o.grupoId)}>
              {o.etiqueta}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    )
  }

  function alternar(grupoId: number) {
    onChange(valor.includes(grupoId) ? valor.filter((x) => x !== grupoId) : [...valor, grupoId])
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
              aria-label="Grado/Grupo"
              className="absolute inset-0 z-0 cursor-pointer bg-transparent outline-none disabled:cursor-not-allowed"
            />
          }
        />
        {valor.length > 0 ? (
          <ChipsSeleccion
            className="relative z-10"
            elementos={valor.map((g) => ({
              id: g,
              label: opciones.find((o) => o.grupoId === g)?.etiqueta ?? etiquetaRespaldo ?? `Grupo ${g}`,
            }))}
            deshabilitado={disabled}
            onQuitar={alternar}
          />
        ) : (
          <span className="text-muted-foreground pointer-events-none relative z-10 truncate">Seleccione</span>
        )}
        <CaretDownIcon className="text-muted-foreground pointer-events-none relative z-10 size-5 shrink-0" />
      </div>
      <DropdownMenuContent align="start" className="max-h-72 min-w-56 overflow-y-auto">
        {ofrecidos.map((o) => (
          <DropdownMenuCheckboxItem key={o.grupoId} checked={valor.includes(o.grupoId)} onCheckedChange={() => alternar(o.grupoId)}>
            {o.etiqueta}
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
