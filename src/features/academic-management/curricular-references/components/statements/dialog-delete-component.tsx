import { useRef } from "react"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { SpinnerIcon, TrashIcon, XIcon } from "@/components/ui/icons"
import { useNotify } from "@/components/notice/notice-context"
import { getErrorMessage } from "@/lib/api-client"
import { useOfflineWritable } from "@/lib/offline/outbox/hooks"
import { enFrase, pluralizarRotulo } from "@/features/academic-management/curricular-references/utils/plural-label"
import { QUEUED_MESSAGE } from "@/lib/offline/outbox/engine"

import {
  useDeleteEvidence,
  useDeleteStatement,
} from "@/features/academic-management/curricular-references/api/mutations/use-statement-mutations"

export interface DeleteTarget {
  id: number
  /** "statement" = Nivel 1 (arrastra sus Nivel 2); "evidence" = Nivel 2. */
  kind: "statement" | "evidence"
  /** Nivel 2 que se van con un Nivel 1. */
  childCount?: number
}

interface DeleteComponentDialogProps {
  target: DeleteTarget | null
  /** Rótulo del nivel que se elimina, en singular y minúscula ("dba"). */
  levelLabel: string
  /** Rótulo del Nivel 2, en minúscula, para el aviso de arrastre. */
  childLabel: string
  onClose: () => void
  onDeleted?: () => void
}

/** Eliminar [Nivel 1] o [Nivel 2] (GES.2): confirma; un error del backend (p. ej. 23503) se muestra tal cual. */
export function DeleteComponentDialog({ target, levelLabel, childLabel, onClose, onDeleted }: DeleteComponentDialogProps) {
  const { notify } = useNotify()
  const soloEnLinea = useOfflineWritable()

  // `isPending` llega en el render siguiente: un doble clic mandaría dos PATCH.
  const enviandoRef = useRef(false)

  const mutationConfig = {
    onSettled: () => {
      enviandoRef.current = false
    },
    onSuccess: (result: { queued?: boolean } | undefined) => {
      onClose()
      notify(result?.queued ? QUEUED_MESSAGE : "Eliminado correctamente.")
      onDeleted?.()
    },
    onError: (error: unknown) => {
      onClose()
      notify(getErrorMessage(error), { variant: "error" })
    },
  }
  const deleteStatement = useDeleteStatement({ mutationConfig })
  const deleteEvidence = useDeleteEvidence({ mutationConfig })
  const isPending = deleteStatement.isPending || deleteEvidence.isPending

  const isStatement = target?.kind === "statement"
  const children = target?.childCount ?? 0
  const title = `Eliminar ${enFrase(levelLabel)}`

  return (
    <AlertDialog open={target != null} onOpenChange={(next) => !next && !isPending && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription className="break-words hyphens-auto" lang="es">
            {isStatement && children > 0
              ? `Se eliminará de forma permanente, junto con ${children === 1 ? `su ${enFrase(childLabel)}` : `sus ${children} ${pluralizarRotulo(childLabel)}`}. Esta acción no se puede deshacer.`
              : "Se eliminará de forma permanente. Esta acción no se puede deshacer."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel variant="outline" color="neutral" disabled={isPending}>
            <XIcon data-icon="inline-start" />
            Cancelar
          </AlertDialogCancel>
          <AlertDialogAction
            color="destructive"
            disabled={isPending || soloEnLinea.disabled}
            aria-busy={isPending}
            onClick={() => {
              if (!target || enviandoRef.current) return
              enviandoRef.current = true
              if (isStatement) deleteStatement.mutate(target.id)
              else deleteEvidence.mutate(target.id)
            }}
          >
            {isPending ? (
              <SpinnerIcon data-icon="inline-start" className="animate-spin" />
            ) : (
              <TrashIcon data-icon="inline-start" />
            )}
            Eliminar
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
