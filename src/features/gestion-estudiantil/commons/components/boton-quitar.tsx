import { Button } from "@/components/ui/button"
import { RemoveCircleOutlineIcon, TrashIcon } from "@/components/ui/icons"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

interface Props {
  /** Lo que hace el botón, p. ej. «Quitar a Luis Pérez»: va en el tooltip y para lectores de pantalla. */
  label: string
  onClick: () => void
  className?: string
  disabled?: boolean
  /** Solo para lo que borra de verdad (p. ej. «Retirar acta.pdf»): ícono en rojo. «Quitar» va neutro (§13). */
  destructivo?: boolean
}

/**
 * Quitar una fila de un constructor repetible (estudiantes, involucrados, cargos, pruebas…): círculo con menos ⊖,
 * pareja del ⊕ de Agregar, neutro (hover azul). La papelera queda para lo que borra de verdad (`destructivo`).
 */
export function BotonQuitar({ label, onClick, className, disabled, destructivo }: Props) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            color={destructivo ? "destructive" : "neutral"}
            size="icon-sm"
            aria-label={label}
            className={className}
            disabled={disabled}
            onClick={onClick}
          />
        }
      >
        {destructivo ? <TrashIcon /> : <RemoveCircleOutlineIcon />}
      </TooltipTrigger>
      {/* El tooltip dice qué se quita (p. ej. «Quitar a Luis Pérez», «Retirar acta.pdf»); un nombre de archivo sin
          espacios se parte dentro de su ancho máximo en vez de salirse (G.2.CAS.ACC.11). */}
      <TooltipContent className="[overflow-wrap:anywhere]">
        <span className="min-w-0">{label}</span>
      </TooltipContent>
    </Tooltip>
  )
}
