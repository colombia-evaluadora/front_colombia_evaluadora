import { useState } from "react"

import { CheckIcon, InfoIcon, ProhibitIcon, SpinnerIcon, TrashIcon, XIcon } from "@/components/ui/icons"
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
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

import { useDeleteSubject } from "@/features/establishment/academic-period/api/mutations/delete-subject"
import {
  hasSubjectDependencies,
  useSubjectDependenciesQuery,
  type SubjectDependencies,
} from "@/features/establishment/academic-period/api/query/use-subject-dependencies"

interface DeleteCatalogSubjectDialogProps {
  subjectId: number
  subjectName: string
  subjectLabel?: string
}

// "Sexto, Séptimo y Octavo"
const joinNames = (names: string[]) =>
  names.length <= 1 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} y ${names.at(-1)}`

function dependencyLines(d: SubjectDependencies) {
  const lines: string[] = []
  const n = d.gradosPlan.length
  if (n > 0)
    lines.push(
      n === 1
        ? `El plan de estudio de ${d.gradosPlan[0]}`
        : `Los planes de estudio de ${n} grados (${joinNames(d.gradosPlan)})`,
    )
  if (d.criteriosPeriodo) lines.push("Las obligatorias para la aprobación de los Criterios de promoción")
  if (d.criteriosGrados.length > 0)
    lines.push(
      `Las obligatorias para la aprobación de los Criterios de promoción de ${joinNames(d.criteriosGrados)}`,
    )
  return lines
}

// "Eliminar del catálogo" (Sección 5.3, Regla 41): solo si la asignatura no está
// en ningún plan de estudio ni en las obligatorias para la aprobación.
export function DeleteCatalogSubjectDialog({
  subjectId,
  subjectName,
  subjectLabel = "Asignatura",
}: DeleteCatalogSubjectDialogProps) {
  const [open, setOpen] = useState(false)
  const { notify } = useNotify()
  const subjectWord = subjectLabel.toLowerCase()
  const dependencies = useSubjectDependenciesQuery(subjectId, open)
  const blocked = dependencies.data != null && hasSubjectDependencies(dependencies.data)
  const deleteSubject = useDeleteSubject()

  async function handleDelete() {
    try {
      await deleteSubject.mutateAsync(subjectId)
      notify(`${subjectName} se eliminó del catálogo del período.`)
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
          <span className="sr-only">Eliminar {subjectName} del catálogo</span>
          <TrashIcon />
        </TooltipTrigger>
        <TooltipContent>Eliminar del catálogo</TooltipContent>
      </Tooltip>
      <AlertDialogPortal>
        <AlertDialogOverlay forceRender className="bg-black/30" />
      </AlertDialogPortal>
      <AlertDialogContent className="data-[size=default]:sm:max-w-lg">
        {dependencies.isPending ? (
          <div className="flex justify-center py-8 text-muted-foreground">
            <SpinnerIcon className="animate-spin" />
            <span className="sr-only">Revisando la {subjectWord}</span>
          </div>
        ) : blocked ? (
          <>
            <AlertDialogHeader>
              <AlertDialogTitle className="flex items-start gap-2">
                <ProhibitIcon className="mt-0.5 size-6 shrink-0 text-red" aria-hidden />
                No se puede eliminar la {subjectWord} {subjectName}
              </AlertDialogTitle>
              <AlertDialogDescription render={<div />}>
                <p>
                  La {subjectWord} <strong>{subjectName}</strong> del catálogo del período la usan:
                </p>
                <ul className="list-disc pl-5">
                  {dependencyLines(dependencies.data).map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </AlertDialogDescription>
            </AlertDialogHeader>
            <Alert variant="info">
              <InfoIcon />
              <AlertDescription>Quítela de esos planes y de las obligatorias antes de eliminarla.</AlertDescription>
            </Alert>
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
              <AlertDialogTitle>Eliminar {subjectName} del catálogo</AlertDialogTitle>
              <AlertDialogDescription>
                Se eliminará la {subjectWord} <strong>{subjectName}</strong> del catálogo del período. Esta acción
                no se puede deshacer.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel variant="outline" color="neutral">
                <XIcon data-icon="inline-start" />
                Cancelar
              </AlertDialogCancel>
              <AlertDialogAction
                color="destructive"
                disabled={deleteSubject.isPending}
                aria-busy={deleteSubject.isPending}
                onClick={handleDelete}
              >
                {deleteSubject.isPending ? (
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
