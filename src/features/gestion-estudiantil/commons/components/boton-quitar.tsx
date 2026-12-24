import { Button } from "@/components/ui/button"
import { TrashIcon } from "@/components/ui/icons"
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
 * Quitar una fila de un constructor repetible (estudiantes, involucrados, cargos, pruebas…): el ícono de
 * eliminar del proyecto con su tooltip, neutro como las demás acciones (hover azul).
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
        <TrashIcon />
      </TooltipTrigger>
      {/* El tooltip dice qué se quita (p. ej. «Quitar a Luis Pérez», «Retirar acta.pdf»); un nombre de archivo sin
          espacios se parte dentro de su ancho máximo en vez de salirse (G.2.CAS.ACC.11). */}
      <TooltipContent className="[overflow-wrap:anywhere]">
        <span className="min-w-0">{label}</span>
      </TooltipContent>
    </Tooltip>
  )
}
