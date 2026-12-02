import { useEffect, useState } from "react"

import { CheckIcon, ProhibitIcon, SpinnerIcon, TrashIcon, XIcon } from "@/components/ui/icons"
import { useNotify } from "@/components/notice/notice-context"
import { getErrorMessage } from "@/lib/api-client"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogOverlay,
  AlertDialogPortal,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

import { useDeleteStudyPlanItem } from "@/features/establishment/academic-period/api/mutations/delete-study-plan"
import { useDeleteSubject } from "@/features/establishment/academic-period/api/mutations/delete-subject"
import { checkPlanDeleteRestrictions } from "@/features/establishment/academic-period/api/mutations/check-plan-delete-restrictions"
import { useStudyPlanRemovePreviewQuery } from "@/features/establishment/academic-period/api/query/use-study-plan-enrollment"
import type { StudyPlanItem } from "@/features/establishment/academic-period/api/types/study-plan"

interface DeleteStudyPlanDialogProps {
  item: StudyPlanItem
  subjectLabel?: string
}

type PendingAction = "eliminar" | null

export function DeleteStudyPlanDialog({
  item,
  subjectLabel = "Asignatura",
}: DeleteStudyPlanDialogProps) {
  const [open, setOpen] = useState(false)
  const [pending, setPending] = useState<PendingAction>(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [checkingBlock, setCheckingBlock] = useState(false)
  const [canRemove, setCanRemove] = useState(true)
  const [canDelete, setCanDelete] = useState(true)
  const [blockedReason, setBlockedReason] = useState<string | null>(null)
  const { notify } = useNotify()
  const subjectWord = subjectLabel.toLowerCase()
  // Regla 98: con estudiantes que la tienen matriculada no se quita; si no, la
  // confirmación dice cuántas asignaciones académicas se eliminan.
  const preview = useStudyPlanRemovePreviewQuery(item.codigo, open)
  const matriculados = preview.data?.matriculados ?? 0
  const asignaciones = preview.data?.asignaciones ?? 0
  const blockedByEnrollment = matriculados > 0

  const deleteStudyPlanItem = useDeleteStudyPlanItem()
  const deleteSubject = useDeleteSubject()

  useEffect(() => {
    if (!open) {
      setCanRemove(true)
      setCanDelete(true)
      setBlockedReason(null)
      return
    }
    let cancelled = false
    setCheckingBlock(true)
    checkPlanDeleteRestrictions(item.codigo)
      .then(({ puedeEliminar, puedeRemover, motivo }) => {
        if (cancelled) return
        setCanDelete(puedeEliminar)
        setCanRemove(puedeRemover)
        setBlockedReason(puedeEliminar ? null : motivo)
      })
      .finally(() => {
        if (!cancelled) setCheckingBlock(false)
      })
    return () => {
      cancelled = true
    }
  }, [open, item.codigo])

  function resetAndClose() {
    setOpen(false)
    setPending(null)
  }

  async function handleEliminar() {
    if (!canDelete) return
    setIsProcessing(true)
    try {
      let planResult
      try {
        planResult = await deleteStudyPlanItem.mutateAsync(item.codigo)
      } catch (error) {
        notify(getErrorMessage(error), { variant: "error" })
        return
      }
      if (planResult.status === "error") {
        notify(planResult.message, { variant: "error" })
        return
      }

      try {
        await deleteSubject.mutateAsync(item.asignaturaId)
        notify(`${item.asignatura} se quitó del plan y se eliminó permanentemente.`)
      } catch (error) {
        notify(
          `Se quitó del plan de estudio. No se pudo eliminar por completo porque sigue en uso: ${getErrorMessage(error)}`,
          { variant: "info" },
        )
      }
      resetAndClose()
    } finally {
      setIsProcessing(false)
    }
  }

  async function handleQuitar() {
    if (!canRemove) return
    setIsProcessing(true)
    try {
      const planResult = await deleteStudyPlanItem.mutateAsync(item.codigo)
      if (planResult.status === "error") {
        notify(planResult.message, { variant: "error" })
      } else {
        notify(`${item.asignatura} se quitó del plan de estudio.`)
      }
    } catch (error) {
      notify(getErrorMessage(error), { variant: "error" })
    } finally {
      resetAndClose()
      setIsProcessing(false)
    }
  }

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) resetAndClose()
        else setOpen(true)
      }}
    >
      <Tooltip>
        <TooltipTrigger
          render={
            <AlertDialogTrigger
              render={<Button variant="ghost" color="destructive" size="icon-sm" />}
            />
          }
        >
          <span className="sr-only">Eliminar {subjectWord}</span>
          <TrashIcon />
        </TooltipTrigger>
        <TooltipContent>Eliminar {subjectWord}</TooltipContent>
      </Tooltip>
      <AlertDialogPortal>
        <AlertDialogOverlay forceRender className="bg-black/30" />
      </AlertDialogPortal>
      <AlertDialogContent>
        {checkingBlock || preview.isPending ? (
          <div className="flex justify-center py-8 text-muted-foreground">
            <SpinnerIcon className="animate-spin" />
            <span className="sr-only">Revisando la {subjectWord}</span>
          </div>
        ) : blockedByEnrollment ? (
          <>
            <AlertDialogHeader>
              <AlertDialogTitle className="flex items-start gap-2">
                <ProhibitIcon className="mt-0.5 size-6 shrink-0 text-red" aria-hidden />
                No se puede quitar {item.asignatura} del plan de estudio
              </AlertDialogTitle>
              <AlertDialogDescription>
                <strong>
                  {matriculados} {matriculados === 1 ? "estudiante" : "estudiantes"}
                </strong>{" "}
                de {preview.data?.grado || "este grado"}{" "}
                {matriculados === 1 ? "la tiene" : "la tienen"} matriculada en Cobertura educativa.
                Quítesela antes de quitarla del plan.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogAction onClick={resetAndClose}>
                <CheckIcon data-icon="inline-start" />
                Entendido
              </AlertDialogAction>
            </AlertDialogFooter>
          </>
        ) : pending === null ? (
          <>
            <AlertDialogHeader>
              <AlertDialogTitle>Quitar {item.asignatura} del plan de estudio</AlertDialogTitle>
              <AlertDialogDescription>
                {asignaciones > 0
                  ? `Se eliminarán ${asignaciones} ${asignaciones === 1 ? "asignación académica" : "asignaciones académicas"}. Lo registrado en Gestión Académica quedará sin propietario y los Responsables de enseñanza no podrán consultarlo hasta que se haga una nueva asignación.`
                  : `Se quitará ${item.asignatura} del plan de estudio de ${preview.data?.grado || "este grado"}; seguirá en el catálogo del período.`}
                {!canDelete && blockedReason
                  ? ` No se puede eliminar del catálogo: ${blockedReason}.`
                  : ""}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel variant="outline" color="neutral">
                <XIcon data-icon="inline-start" />
                Cancelar
              </AlertDialogCancel>
              <Button
                variant="outline"
                color="destructive"
                disabled={!canDelete}
                title={!canDelete ? (blockedReason ?? undefined) : undefined}
                onClick={() => setPending("eliminar")}
              >
                <TrashIcon data-icon="inline-start" />
                Eliminar del catálogo
              </Button>
              <Button
                color="destructive"
                disabled={!canRemove || isProcessing}
                onClick={handleQuitar}
              >
                {isProcessing ? (
                  <SpinnerIcon data-icon="inline-start" className="animate-spin" />
                ) : (
                  <TrashIcon data-icon="inline-start" />
                )}
                Quitar
              </Button>
            </AlertDialogFooter>
          </>
        ) : (
          <>
            <AlertDialogHeader>
              <AlertDialogTitle>Eliminar {item.asignatura} del catálogo</AlertDialogTitle>
              <AlertDialogDescription>
                Se quitará del plan de estudio y se eliminará del catálogo de asignaturas del
                período. Esta acción no se puede deshacer.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <Button
                variant="outline"
                color="neutral"
                disabled={isProcessing}
                onClick={() => setPending(null)}
              >
                <XIcon data-icon="inline-start" />
                Volver
              </Button>
              <AlertDialogAction
                color="destructive"
                disabled={isProcessing}
                aria-busy={isProcessing}
                onClick={handleEliminar}
              >
                {isProcessing ? (
                  <SpinnerIcon data-icon="inline-start" className="animate-spin" />
                ) : (
                  <TrashIcon data-icon="inline-start" />
                )}
                Eliminar
              </AlertDialogAction>
            </AlertDialogFooter>
          </>
        )}
      </AlertDialogContent>
    </AlertDialog>
  )
}
