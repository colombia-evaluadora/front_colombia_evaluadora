import { useState } from "react"

import { NoticeBanner } from "@/components/notice/notice-banner"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { CheckIcon, ProhibitIcon, TrashIcon, XIcon } from "@/components/ui/icons"
import { Spinner } from "@/components/ui/spinner"
import { getErrorMessage } from "@/lib/api-client"
import { ETAPA_LABEL, useAccionProceso, useProcesoQuery } from "@/features/comunicaciones/procesos/api/procesos"
import type { ProcesoFila } from "@/features/comunicaciones/procesos/api/procesos"

/**
 * M.4.LIS.6: eliminar un proceso con todas sus elecciones en Preparación (Regla 38). El botón se habilita
 * al marcar «Entiendo que no se puede deshacer»; el backend vuelve a validar la etapa y deja la Bitácora.
 * M.4.LIS.6a: con la convocatoria publicada no se elimina nada; se listan las elecciones que lo impiden.
 */
export function DialogoEliminarProceso(props: { proceso: ProcesoFila; onCerrar: () => void; onHecho: () => void }) {
  return props.proceso.publicado ? <Bloqueado proceso={props.proceso} onCerrar={props.onCerrar} /> : <Confirmar {...props} />
}

function Bloqueado({ proceso, onCerrar }: { proceso: ProcesoFila; onCerrar: () => void }) {
  const q = useProcesoQuery(proceso.id)
  const fuera = (q.data?.elecciones ?? []).filter((e) => e.etapa !== "PREPARACION")
  return (
    <Dialog open onOpenChange={(o) => !o && onCerrar()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ProhibitIcon className="size-5 shrink-0 text-red" />
            No se puede eliminar el proceso
          </DialogTitle>
        </DialogHeader>
        <p className="text-sm">«<strong>{proceso.nombre}</strong>» tiene elecciones que ya no están en Preparación:</p>
        {q.isPending ? <Spinner /> : q.isError ? <p className="text-sm text-red">{getErrorMessage(q.error)}</p> : (
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left"><tr><th className="px-3 py-2 font-medium">Elección</th><th className="px-3 py-2 font-medium">Etapa</th></tr></thead>
            <tbody>
              {fuera.map((e) => (
                <tr key={e.id} className="border-b"><td className="px-3 py-2 font-semibold">{e.nombre}</td><td className="px-3 py-2">{ETAPA_LABEL[e.etapa]}</td></tr>
              ))}
            </tbody>
          </table>
        )}
        <p className="text-sm">Desde la publicación no se elimina nada: lo que no puede continuar se anula.</p>
        <DialogFooter>
          <Button onClick={onCerrar}>
            <CheckIcon data-icon="inline-start" />
            Entendido
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function Confirmar({ proceso, onCerrar, onHecho }: {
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
          <Button variant="outline" color="neutral" disabled={m.isPending} onClick={cerrar}><XIcon data-icon="inline-start" /> Cancelar</Button>
          <Button color="destructive" disabled={!entiendo || m.isPending} onClick={eliminar}>
            <TrashIcon data-icon="inline-start" />Eliminar proceso
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** M.4.LIS.7: eliminar una elección del proceso en Preparación; el backend valida la etapa y deja la Bitácora. */
export function DialogoEliminarEleccion({ eleccion, proceso, onCerrar, onHecho }: {
  eleccion: { id: number; nombre: string }
  proceso: string
  onCerrar: () => void
  onHecho: () => void
}) {
  const m = useAccionProceso()
  const [error, setError] = useState<string | null>(null)
  const cerrar = () => !m.isPending && onCerrar()
  const eliminar = () => {
    setError(null)
    m.mutate({ ruta: `/elecciones/${eleccion.id}/eliminar`, metodo: "patch", cuerpo: {} }, { onSuccess: onHecho, onError: (e) => setError(getErrorMessage(e)) })
  }
  return (
    <Dialog open onOpenChange={(o) => !o && cerrar()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-start gap-2">
            <TrashIcon className="mt-0.5 size-5 shrink-0 text-red" />
            ¿Eliminar la elección «{eleccion.nombre}»?
          </DialogTitle>
        </DialogHeader>
        {error && <NoticeBanner onClose={() => setError(null)} variant="error" notice={{ id: 0, message: error }} />}
        <p className="text-sm">
          Se eliminará la elección con su configuración, de «{proceso}». La eliminación queda registrada en la Bitácora.
        </p>
        <DialogFooter>
          <Button variant="outline" color="neutral" disabled={m.isPending} onClick={cerrar}><XIcon data-icon="inline-start" /> Cancelar</Button>
          <Button color="destructive" disabled={m.isPending} onClick={eliminar}>
            <TrashIcon data-icon="inline-start" />Eliminar elección
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
