import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { ProhibitIcon } from "@/components/ui/icons"

/**
 * M.4.PRO.3a: la elección ya inició la decisión (Regla 37). No se ofrece el formulario: no se modifican
 * candidaturas, padrón, criterios ni método sobre los que ya se participó; quedan suspender o anular.
 */
export function DialogoDecisionIniciada({ nombre, onCerrar }: { nombre: string; onCerrar: () => void }) {
  return (
    <Dialog open onOpenChange={(o) => !o && onCerrar()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ProhibitIcon className="size-5 shrink-0 text-red" />
            No se puede modificar «<strong>{nombre}</strong>»
          </DialogTitle>
        </DialogHeader>
        <p className="text-sm">
          La votación ya está abierta. No se modifican las candidaturas, el padrón, los criterios ni el método sobre los que ya
          se participó.
        </p>
        <p className="text-sm">Todavía se puede suspender la elección o anularla.</p>
        <DialogFooter>
          <Button onClick={onCerrar}>Entendido</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
