import type { ReactNode } from "react"

import { DialogFooter } from "@/components/ui/dialog"

/** Contenido del paso: lo único que hace scroll dentro del modal. */
export function CuerpoPaso({ children }: { children: ReactNode }) {
  return (
    <div className="scrollbar-slim flex min-h-0 flex-1 flex-col gap-4 overflow-x-hidden overflow-y-auto px-6 pt-1 pb-6">
      {children}
    </div>
  )
}

/** Botones del paso al pie del modal: volver/cancelar primero y el primario al final. */
export function PiePaso({ nota, children }: { nota?: ReactNode; children: ReactNode }) {
  return (
    <DialogFooter className="static m-0 shrink-0 items-center border-t px-6 py-4 shadow-none">
      {nota && <p className="text-xs text-muted-foreground sm:mr-auto">{nota}</p>}
      {children}
    </DialogFooter>
  )
}
