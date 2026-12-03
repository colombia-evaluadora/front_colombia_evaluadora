import { useState } from "react"

import { CheckIcon, ProhibitIcon, RemoveCircleOutlineIcon, SpinnerIcon, XIcon } from "@/components/ui/icons"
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
import { useStudyPlanRemovePreviewQuery } from "@/features/establishment/academic-period/api/query/use-study-plan-enrollment"
import type { StudyPlanItem } from "@/features/establishment/academic-period/api/types/study-plan"

interface DeleteStudyPlanDialogProps {
  item: StudyPlanItem
  gradeName?: string
  subjectLabel?: string
}

// "Quitar del plan" (Reglas 98 y 105): con estudiantes que la tienen matriculada
// no se quita; si no, la confirmación dice cuántas asignaciones académicas se
// eliminan. La asignatura sigue en el catálogo del período.
export function DeleteStudyPlanDialog({ item, gradeName, subjectLabel = "Asignatura" }: DeleteStudyPlanDialogProps) {
  const [open, setOpen] = useState(false)
  const { notify } = useNotify()
  const subjectWord = subjectLabel.toLowerCase()
  const preview = useStudyPlanRemovePreviewQuery(item.codigo, open)
  const matriculados = preview.data?.matriculados ?? 0
  const asignaciones = preview.data?.asignaciones ?? 0
  const grado = preview.data?.grado || gradeName
  const removeMutation = useDeleteStudyPlanItem()

  async function handleQuitar() {
    try {
      const result = await removeMutation.mutateAsync(item.codigo)
      if (result.status === "error") notify(result.message, { variant: "error" })
      else notify(`${item.asignatura} se quitó del plan de estudio.`)
    } catch (error) {
      notify(getErrorMessage(error), { variant: "error" })
    } finally {
      setOpen(false)
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <Tooltip>
        <TooltipTrigger
          render={<AlertDialogTrigger render={<Button variant="ghost" color="destructive" size="icon-sm" />} />}
        >
          <span className="sr-only">Quitar {item.asignatura} del plan</span>
          <RemoveCircleOutlineIcon />
        </TooltipTrigger>
        <TooltipContent>Quitar del plan</TooltipContent>
      </Tooltip>
      <AlertDialogPortal>
        <AlertDialogOverlay forceRender className="bg-black/30" />
      </AlertDialogPortal>
      <AlertDialogContent>
        {preview.isPending ? (
          <div className="flex justify-center py-8 text-muted-foreground">
            <SpinnerIcon className="animate-spin" />
            <span className="sr-only">Revisando la {subjectWord}</span>
          </div>
        ) : matriculados > 0 ? (
          <>
            <AlertDialogHeader>
              <AlertDialogTitle className="flex items-start gap-2">
                <ProhibitIcon className="mt-0.5 size-6 shrink-0 text-red" aria-hidden />
                No se puede quitar {item.asignatura} del plan de estudio
              </AlertDialogTitle>
              <AlertDialogDescription render={<div />}>
                <p>
                  La {subjectWord} <strong>{item.asignatura}</strong>
                  {grado ? ` de ${grado}` : ""} tiene:
                </p>
                <ul className="list-disc pl-5">
                  <li>
                    {matriculados} {matriculados === 1 ? "estudiante que la tiene" : "estudiantes que la tienen"}{" "}
                    matriculada, en Cobertura Educativa
                  </li>
                </ul>
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogAction onClick={() => setOpen(false)}>
                <CheckIcon data-icon="inline-start" />
                Entendido
              </AlertDialogAction>
            </AlertDialogFooter>
          </>
        ) : (
          <>
            <AlertDialogHeader>
              <AlertDialogTitle>Quitar {item.asignatura} del plan de estudio</AlertDialogTitle>
              <AlertDialogDescription>
                {asignaciones > 0
                  ? `Se eliminarán ${asignaciones} ${asignaciones === 1 ? "asignación académica" : "asignaciones académicas"}. Lo registrado en Gestión Académica quedará sin propietario y los Responsables de enseñanza no podrán consultarlo hasta que se haga una nueva asignación.`
                  : `Se quitará ${item.asignatura} del plan de estudio${grado ? ` de ${grado}` : ""}; seguirá en el catálogo del período.`}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel variant="outline" color="neutral">
                <XIcon data-icon="inline-start" />
                Cancelar
              </AlertDialogCancel>
              <AlertDialogAction
                color="destructive"
                disabled={removeMutation.isPending}
                aria-busy={removeMutation.isPending}
                onClick={handleQuitar}
              >
                {removeMutation.isPending ? (
                  <SpinnerIcon data-icon="inline-start" className="animate-spin" />
                ) : (
                  <RemoveCircleOutlineIcon data-icon="inline-start" />
                )}
                Quitar del plan
              </AlertDialogAction>
            </AlertDialogFooter>
          </>
        )}
      </AlertDialogContent>
    </AlertDialog>
  )
}
