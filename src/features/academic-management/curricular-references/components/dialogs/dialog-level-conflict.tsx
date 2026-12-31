import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { CheckIcon, EyeIcon, ProhibitIcon, SpinnerIcon, XIcon } from "@/components/ui/icons"
import { useNavigate } from "@tanstack/react-router"
import { paths } from "@/config/paths"

import type { ConflictoActivacion } from "@/features/academic-management/curricular-references/api/query/use-conflicto-activacion"

interface LevelConflictDialogProps {
  conflict: ConflictoActivacion | null
  isPending?: boolean
  /** Sin esta opción (toggle de la fila) solo se ofrece abrir el otro referente. */
  onSaveInactive?: () => void
  onCancel: () => void
  /** Quien tiene un formulario abierto decide cómo salir de él; sin esta opción se navega de una vez. */
  onOpenConflicting?: (referenceId: number) => void
}

// Regla 7: un solo referente activo por nivel educativo.
export function LevelConflictDialog({
  conflict,
  isPending = false,
  onSaveInactive,
  onCancel,
  onOpenConflicting,
}: LevelConflictDialogProps) {
  const navigate = useNavigate()

  function openConflicting() {
    if (conflict == null) return
    if (onOpenConflicting) {
      onOpenConflicting(conflict.referenceId)
      return
    }
    void navigate({ to: paths.app.gestionAcademicaReferentesCurricularesDetalle.getHref(conflict.referenceId) })
    onCancel()
  }

  return (
    <AlertDialog open={conflict != null} onOpenChange={(next) => !next && !isPending && onCancel()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <ProhibitIcon aria-hidden className="size-5 shrink-0 text-red" />
            No se puede activar el Referente
          </AlertDialogTitle>
          <AlertDialogDescription render={<div />} className="flex flex-col gap-3 text-left">
            <p>
              No se puede guardar el Referente como Activo porque el nivel{" "}
              <span className="font-bold text-foreground">{conflict?.levelName}</span> ya lo cubre el Referente
              activo <span className="font-bold text-foreground">{conflict?.referenceName}</span>.
            </p>
            <p>
              {onSaveInactive
                ? "Puede guardar este Referente como Inactivo o abrir el Referente en conflicto para inactivarlo primero."
                : "Abra el Referente en conflicto para inactivarlo primero."}
            </p>
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter className="flex-wrap">
          <Button size="sm" variant="outline" color="neutral" disabled={isPending} onClick={onCancel}>
            <XIcon data-icon="inline-start" />
            Cancelar
          </Button>
          <Button
            size="sm"
            variant="fill"
            color={onSaveInactive ? "neutral" : "primary"}
            disabled={isPending}
            onClick={openConflicting}
          >
            <EyeIcon data-icon="inline-start" />
            Abrir el Referente en conflicto
          </Button>
          {onSaveInactive ? (
            <Button size="sm" variant="fill" color="primary" disabled={isPending} onClick={onSaveInactive}>
              {isPending ? (
                <SpinnerIcon data-icon="inline-start" className="animate-spin" />
              ) : (
                <CheckIcon data-icon="inline-start" />
              )}
              Guardar como Inactivo
            </Button>
          ) : null}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
