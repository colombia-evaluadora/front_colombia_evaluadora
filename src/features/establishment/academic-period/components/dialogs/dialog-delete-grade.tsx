import { useState } from "react"
import { SUCCESS_MESSAGES } from "@/lib/success-messages"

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
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

import { useDeleteGrade } from "@/features/establishment/academic-period/api/mutations/delete-grade"
import {
  hasGradeDependencies,
  useGradeDependenciesQuery,
  type GradeDependencies,
} from "@/features/establishment/academic-period/api/query/use-grade-dependencies"
import type { Grade } from "@/features/establishment/academic-period/api/types/grade"

const plural = (n: number, one: string, many: string) =>
  `${n.toLocaleString("es-CO")} ${n === 1 ? one : many}`

// Regla 97: lo que impide eliminar el grado, en el orden del informe.
function dependencyLines(d: GradeDependencies) {
  return [
    d.matriculas > 0 && `${plural(d.matriculas, "matrícula", "matrículas")} en Cobertura Educativa`,
    d.inscripciones > 0 && `${plural(d.inscripciones, "inscripción", "inscripciones")} en Cobertura Educativa`,
    d.reservas > 0 && `${plural(d.reservas, "reserva de cupo", "reservas de cupo")} en Cobertura Educativa`,
    d.asignaciones > 0 && plural(d.asignaciones, "asignación académica", "asignaciones académicas"),
    d.registrosGestion > 0 &&
      `Registros en Gestión Académica: ${plural(d.registrosGestion, "registro", "registros")}`,
  ].filter(Boolean) as string[]
}

interface DeleteGradeDialogProps {
  grade: Grade
  // "button": botón con texto, para la cabecera de la pantalla del grado.
  variant?: "icon" | "button"
  onDeleted?: () => void
}

export function DeleteGradeDialog({ grade, variant = "icon", onDeleted }: DeleteGradeDialogProps) {
  const [open, setOpen] = useState(false)
  const { notify } = useNotify()
  const dependencies = useGradeDependenciesQuery(grade.id, open)
  const blocked = dependencies.data != null && hasGradeDependencies(dependencies.data)

  const deleteMutation = useDeleteGrade({
    mutationConfig: {
      onSuccess: (result) => {
        if (result.status === "error") {
          notify(result.message, { variant: "error" })
          return
        }
        notify(SUCCESS_MESSAGES.grade.deleted)
        setOpen(false)
        onDeleted?.()
      },
      onError: (error) => {
        setOpen(false)
        notify(getErrorMessage(error), { variant: "error" })
      },
    },
  })

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      {variant === "button" ? (
        <AlertDialogTrigger render={<Button size="sm" variant="outline" color="destructive" />}>
          <TrashIcon data-icon="inline-start" />
          Eliminar
        </AlertDialogTrigger>
      ) : (
        <Tooltip>
          <TooltipTrigger
            render={
              <AlertDialogTrigger
                render={<Button variant="ghost" color="destructive" size="icon-sm" />}
              />
            }
          >
            <span className="sr-only">Eliminar grado</span>
            <TrashIcon />
          </TooltipTrigger>
          <TooltipContent>Eliminar grado</TooltipContent>
        </Tooltip>
      )}
      <AlertDialogContent>
        {dependencies.isPending ? (
          <div className="flex justify-center py-8 text-muted-foreground">
            <SpinnerIcon className="animate-spin" />
            <span className="sr-only">Revisando el grado</span>
          </div>
        ) : dependencies.isError ? (
          <>
            <AlertDialogHeader>
              <AlertDialogTitle>{`Eliminar ${grade.nombre}`}</AlertDialogTitle>
              <AlertDialogDescription className="text-red">
                {getErrorMessage(dependencies.error)}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel variant="outline" color="neutral">
                <XIcon data-icon="inline-start" />
                Cerrar
              </AlertDialogCancel>
            </AlertDialogFooter>
          </>
        ) : blocked ? (
          <>
            <AlertDialogHeader>
              <AlertDialogTitle className="flex items-start gap-2">
                <ProhibitIcon className="mt-0.5 size-6 shrink-0 text-red" aria-hidden />
                No se puede eliminar el grado {grade.nombre}
              </AlertDialogTitle>
              <AlertDialogDescription render={<div />}>
                <p>
                  El grado <strong>{grade.nombre}</strong> tiene:
                </p>
                <ul className="list-disc pl-5">
                  {dependencyLines(dependencies.data).map((line) => (
                    <li key={line}>{line}</li>
                  ))}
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
              <AlertDialogTitle>{`Eliminar ${grade.nombre}`}</AlertDialogTitle>
              <AlertDialogDescription>
                Se eliminará el grado <strong>{grade.nombre}</strong> con sus grupos, horarios y
                plan de estudio. Esta acción no se puede deshacer.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel variant="outline" color="neutral">
                <XIcon data-icon="inline-start" />
                Cancelar
              </AlertDialogCancel>
              <AlertDialogAction
                color="destructive"
                disabled={deleteMutation.isPending}
                aria-busy={deleteMutation.isPending}
                onClick={() => deleteMutation.mutate(grade.id)}
              >
                {deleteMutation.isPending ? (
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
