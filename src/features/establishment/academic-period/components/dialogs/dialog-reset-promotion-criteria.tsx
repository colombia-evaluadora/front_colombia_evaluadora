import { useState } from "react"

import { useNotify } from "@/components/notice/notice-context"
import { Button } from "@/components/ui/button"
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
import {
  ArrowCounterClockwiseIcon,
  SpinnerIcon,
  WarningIcon,
  XIcon,
} from "@/components/ui/icons"
import { getErrorMessage } from "@/lib/api-client"

import { useResetPromotionCriteria } from "@/features/establishment/academic-period/api/mutations/reset-promotion-criteria"

interface ResetPromotionCriteriaDialogProps {
  academicPeriodId?: number
  gradeId: number
  gradeName?: string
  // Título del período ("IE Central · 2027 · …") para el texto del diálogo.
  periodTitle?: string
  // Sin cambios propios del grado no hay nada que restablecer.
  disabled: boolean
  onReset: () => void
}

export function ResetPromotionCriteriaDialog({
  academicPeriodId,
  gradeId,
  gradeName,
  periodTitle,
  disabled,
  onReset,
}: ResetPromotionCriteriaDialogProps) {
  const [open, setOpen] = useState(false)
  const resetMutation = useResetPromotionCriteria()
  const { notify } = useNotify()

  return (
    <>
      <Button
        size="sm"
        variant="outline"
        color="neutral"
        disabled={disabled || resetMutation.isPending}
        onClick={() => setOpen(true)}
      >
        <ArrowCounterClockwiseIcon data-icon="inline-start" />
        Restablecer a los valores del período
      </Button>
      {/* No se cierra mientras restablece. */}
      <AlertDialog open={open} onOpenChange={(next) => !resetMutation.isPending && setOpen(next)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-start gap-2">
              <WarningIcon className="mt-0.5 size-6 shrink-0 text-orange" aria-hidden />
              Restablecer los criterios de promoción{gradeName ? ` de ${gradeName}` : ""}
            </AlertDialogTitle>
            <AlertDialogDescription>
              Los criterios de promoción{gradeName ? ` de ${gradeName}` : " del grado"} se
              reemplazarán por los vigentes del período académico
              {periodTitle ? ` ${periodTitle}` : ""}, y el grado volverá a actualizarse con los
              cambios del período.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel variant="outline" color="neutral" disabled={resetMutation.isPending}>
              <XIcon data-icon="inline-start" />
              Cancelar
            </AlertDialogCancel>
            {/* AlertDialogAction de Base UI no cierra solo: se cierra al terminar. */}
            <AlertDialogAction
              color="primary"
              disabled={resetMutation.isPending}
              aria-busy={resetMutation.isPending}
              onClick={() => {
                if (academicPeriodId == null) return
                resetMutation.mutate(
                  { academicPeriodId, gradeId },
                  {
                    onSuccess: () => {
                      onReset()
                      setOpen(false)
                      notify("Los criterios de promoción se restablecieron a los del período.")
                    },
                    onError: (error) => {
                      setOpen(false)
                      notify(getErrorMessage(error), { variant: "error" })
                    },
                  },
                )
              }}
            >
              {resetMutation.isPending ? (
                <SpinnerIcon data-icon="inline-start" className="animate-spin" />
              ) : (
                <ArrowCounterClockwiseIcon data-icon="inline-start" />
              )}
              Restablecer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
