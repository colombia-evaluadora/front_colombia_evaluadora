import { useState } from "react"

import { NoticeBanner } from "@/components/notice/notice-banner"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { TrashIcon } from "@/components/ui/icons"
import { getErrorMessage } from "@/lib/api-client"
import { useAccionProceso } from "@/features/comunicaciones/procesos/api/procesos"
import type { ProcesoFila } from "@/features/comunicaciones/procesos/api/procesos"

/**
 * M.4.LIS.6: eliminar un proceso con todas sus elecciones en Preparación (Regla 38). El botón se habilita
 * al marcar «Entiendo que no se puede deshacer»; el backend vuelve a validar la etapa y deja la Bitácora.
 */
export function DialogoEliminarProceso({ proceso, onCerrar, onHecho }: {
  proceso: ProcesoFila
  onCerrar: () => void
  onHecho: () => void
}) {
  const m = useAccionProceso()
  const [entiendo, setEntiendo] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const n = proceso.elecciones
  const cerrar = () => !m.isPending && onCerrar()
  const eliminar = () => {
    setError(null)
    m.mutate({ ruta: `/${proceso.id}/eliminar`, metodo: "patch", cuerpo: {} }, { onSuccess: onHecho, onError: (e) => setError(getErrorMessage(e)) })
  }
  return (
    <Dialog open onOpenChange={(o) => !o && cerrar()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-start gap-2">
            <TrashIcon className="mt-0.5 size-5 shrink-0 text-red" />
            ¿Eliminar el proceso «{proceso.nombre}»?
          </DialogTitle>
        </DialogHeader>
        {error && <NoticeBanner onClose={() => setError(null)} variant="error" notice={{ id: 0, message: error }} />}
        <p className="text-sm">
          Se eliminarán el proceso y {n === 1 ? "su elección, en Preparación" : `sus ${n} elecciones, todas en Preparación`}. La
          eliminación queda registrada en la Bitácora.
        </p>
        <label className="flex items-center gap-2 text-sm">
          <Checkbox checked={entiendo} onCheckedChange={(v) => setEntiendo(v === true)} disabled={m.isPending} />
          Entiendo que no se puede deshacer
        </label>
        <DialogFooter>
          <Button variant="outline" color="neutral" disabled={m.isPending} onClick={cerrar}>Cancelar</Button>
          <Button color="destructive" disabled={!entiendo || m.isPending} onClick={eliminar}>
            <TrashIcon data-icon="inline-start" />Eliminar proceso
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
