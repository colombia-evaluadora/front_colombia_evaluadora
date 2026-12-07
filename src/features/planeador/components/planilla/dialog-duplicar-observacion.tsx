import { useState } from "react"

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { CopyIcon, InfoIcon, SpinnerIcon, XIcon } from "@/components/ui/icons"
import { useNotify } from "@/components/notice/notice-context"
import { getErrorMessage } from "@/lib/api-client"
import { useOnlineOnly } from "@/lib/offline/use-online-only"

import { useDuplicarObservacionMutation } from "@/features/planeador/api/mutations/use-duplicar-observacion"

export interface DestinoDuplicado {
  id: number
  nombre: string
}

interface DialogDuplicarObservacionProps {
  open: boolean
  actividadId: number
  origen: DestinoDuplicado
  texto: string
  /** Estudiantes Pendientes de calificar (sin registro y Cursando). */
  destinos: DestinoDuplicado[]
  onCerrar: () => void
  onDuplicado: () => void
}

/** A.2.REG.15: copia solo el texto; momento y evidencia se diligencian en cada estudiante. */
export function DialogDuplicarObservacion({
  open,
  actividadId,
  origen,
  texto,
  destinos,
  onCerrar,
  onDuplicado,
}: DialogDuplicarObservacionProps) {
  const { notify } = useNotify()
  const soloEnLinea = useOnlineOnly()
  const [elegidos, setElegidos] = useState<Set<number>>(new Set())
  const [abierto, setAbierto] = useState(open)
  if (open !== abierto) {
    setAbierto(open)
    if (open) setElegidos(new Set())
  }
  const duplicar = useDuplicarObservacionMutation({
    mutationConfig: {
      onSuccess: (result) => {
        notify(
          `Observación copiada a ${result.copiados} ${result.copiados === 1 ? "estudiante" : "estudiantes"}.`,
        )
        onDuplicado()
      },
      onError: (error) => notify(getErrorMessage(error), { variant: "error" }),
    },
  })

  function alternar(id: number) {
    setElegidos((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return (
    <AlertDialog open={open} onOpenChange={(next) => !next && !duplicar.isPending && onCerrar()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Duplicar en… — texto de {origen.nombre}</AlertDialogTitle>
        </AlertDialogHeader>
        <p className="bg-muted max-h-32 overflow-y-auto rounded-md border px-3 py-2 text-sm whitespace-pre-wrap">
          {texto}
        </p>
        <div className="flex flex-col gap-2">
          <p className="text-sm font-semibold">Copiar en ({destinos.length} pendientes de calificar)</p>
          {destinos.length === 0 ? (
            <p className="text-muted-foreground text-sm">No hay estudiantes pendientes de calificar.</p>
          ) : (
            <ul className="grid max-h-56 grid-cols-1 gap-x-4 gap-y-2 overflow-y-auto sm:grid-cols-2">
              {destinos.map((d) => (
                <li key={d.id}>
                  <label className="flex cursor-pointer items-center gap-2 text-sm">
                    <Checkbox checked={elegidos.has(d.id)} onCheckedChange={() => alternar(d.id)} />
                    {d.nombre}
                  </label>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="border-blue-stroke bg-blue-22 flex items-start gap-2 rounded-md border px-3 py-2 text-sm">
          <InfoIcon className="mt-0.5 size-4 shrink-0" />
          Se copia solo el texto de la observación; el Momento del registro y la evidencia se diligencian en cada
          estudiante.
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel variant="outline" color="neutral" disabled={duplicar.isPending}>
            <XIcon data-icon="inline-start" />
            Cancelar
          </AlertDialogCancel>
          <Button
            color="primary"
            disabled={elegidos.size === 0 || duplicar.isPending || soloEnLinea.disabled}
            title={soloEnLinea.tooltip ?? undefined}
            onClick={() =>
              duplicar.mutate({
                actividadId,
                pkTactividadEstudiante: origen.id,
                estudiantes: [...elegidos],
              })
            }
          >
            {duplicar.isPending ? (
              <SpinnerIcon className="animate-spin" data-icon="inline-start" />
            ) : (
              <CopyIcon data-icon="inline-start" />
            )}
            Duplicar en {elegidos.size}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
