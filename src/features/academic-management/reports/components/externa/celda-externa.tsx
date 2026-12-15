import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { DotsThreeVerticalIcon, PencilIcon } from "@/components/ui/icons"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

import type { AsignaturaInforme, FilaInforme } from "@/features/academic-management/reports/api/types"
import type { HomologadaSeleccionada } from "@/features/academic-management/reports/components/dialogs/dialog-homologada-origen"
import { CeldaNota } from "@/features/academic-management/reports/components/table/celda-nota"

interface CeldaExternaProps {
  asignatura: AsignaturaInforme | undefined
  fila: FilaInforme
  /** El estudiante cursa el área en la institución externa y aún no tiene nota. */
  sinRegistrar: boolean
  /** INFORMES editar: sin permiso la celda no ofrece corregir. */
  puedeCorregir: boolean
  onCorregir: () => void
  onAbrirHomologada: (homologada: HomologadaSeleccionada) => void
}

/** Celda de un área en institución externa: «Ext.» + nota, «Sin registrar» o «—» fuera de los períodos reales. */
export function CeldaExterna({ asignatura, fila, sinRegistrar, puedeCorregir, onCorregir, onAbrirHomologada }: CeldaExternaProps) {
  if (fila.modoPeriodo !== "real") return <span className="text-muted-foreground">—</span>

  if (!asignatura?.externa) {
    return sinRegistrar ? (
      <span className="text-muted-foreground italic">Sin registrar</span>
    ) : (
      <span className="text-muted-foreground">—</span>
    )
  }

  return (
    <span className="inline-flex items-center justify-center gap-1">
      <Tooltip>
        <TooltipTrigger render={<Badge variant="outline" color="info" />}>Ext.</TooltipTrigger>
        <TooltipContent>{asignatura.externa}</TooltipContent>
      </Tooltip>
      <CeldaNota asignatura={asignatura} fila={fila} onAbrirHomologada={onAbrirHomologada} />
      {puedeCorregir && (
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                variant="ghost"
                color="neutral"
                size="icon-sm"
                aria-label={`Opciones de la nota externa de ${asignatura.nombre}`}
              />
            }
          >
            <DotsThreeVerticalIcon />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={onCorregir}>
              <PencilIcon />
              Corregir nota externa
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </span>
  )
}
