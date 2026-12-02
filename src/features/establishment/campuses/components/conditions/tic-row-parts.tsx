import type { ReactNode } from "react"

import { ACTIONS_BUTTON_HOVER_CLASS } from "@/components/table-row-actions"
import { Button } from "@/components/ui/button"
import { TrashIcon } from "@/components/ui/icons"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

/** Subtítulo de una tabla del bloque con su botón «Agregar…» a la derecha (primario, CLAUDE.md §13). */
export function SubTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2 md:col-span-3">
      <h3 className="text-sm font-semibold">{children}</h3>
      {action}
    </div>
  )
}

export function RemoveRowButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <div className={cn("pt-1", ACTIONS_BUTTON_HOVER_CLASS)}>
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              type="button"
              variant="ghost"
              color="destructive"
              size="icon-sm"
              aria-label={label}
              onClick={onClick}
            />
          }
        >
          <TrashIcon />
        </TooltipTrigger>
        <TooltipContent>{label}</TooltipContent>
      </Tooltip>
    </div>
  )
}
