import type { ReactNode } from "react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { CheckIcon, WarningCircleIcon } from "@/components/ui/icons"

interface DialogAvisoBloqueoProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  titulo: string
  children: ReactNode
}

/** Aviso de bloqueo (ícono rojo junto al título, nombres en negrita, un solo «Entendido»): OBS.4 e INF.3. */
export function DialogAvisoBloqueo({ open, onOpenChange, titulo, children }: DialogAvisoBloqueoProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <WarningCircleIcon className="size-5 text-red" />
            {titulo}
          </DialogTitle>
          <DialogDescription>{children}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button type="button" color="primary" onClick={() => onOpenChange(false)}>
            <CheckIcon data-icon="inline-start" />
            Entendido
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
