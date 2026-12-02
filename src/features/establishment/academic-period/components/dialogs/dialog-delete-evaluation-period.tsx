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

import { useDeleteEvaluationPeriod } from "@/features/establishment/academic-period/api/mutations/delete-evaluation-period"
import { useEvaluationPeriodDeletePreview } from "@/features/establishment/academic-period/api/query/use-evaluation-period-delete-preview"
import type { EvaluationPeriod } from "@/features/establishment/academic-period/api/types/evaluation-period"

interface DeleteEvaluationPeriodDialogProps {
  period: EvaluationPeriod
}

const plural = (n: number, uno: string, varios: string) => `${n.toLocaleString("es-CO")} ${n === 1 ? uno : varios}`

// Regla 102 (E.4.EVA.4 y E.4.EVA.5): al abrir se consulta la previa. Con calificaciones
// definitivas se muestra el bloqueo con «Entendido»; si no, la confirmación dice cuántas
// actividades y registros de asistencia quedan fuera de un período de evaluación.
export function DeleteEvaluationPeriodDialog({ period }: DeleteEvaluationPeriodDialogProps) {
  const [open, setOpen] = useState(false)
  const { notify } = useNotify()
  const preview = useEvaluationPeriodDeletePreview(period.id, open)
  const nombre = preview.data?.nombre || period.nombre
  const bloqueado = preview.data?.tieneCalificaciones === true

  const deleteMutation = useDeleteEvaluationPeriod({
    mutationConfig: {
      onSuccess: () => {
        setOpen(false)
        notify(SUCCESS_MESSAGES.evaluationPeriod.deleted)
      },
      onError: (error) => {
        setOpen(false)
        notify(getErrorMessage(error), { variant: "error" })
      },
    },
  })

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <Tooltip>
        <TooltipTrigger
          render={
            <AlertDialogTrigger render={<Button variant="ghost" color="destructive" size="icon-sm" />} />
          }
        >
          <span className="sr-only">Eliminar periodo de evaluación</span>
          <TrashIcon />
        </TooltipTrigger>
        <TooltipContent>Eliminar periodo de evaluación</TooltipContent>
      </Tooltip>
      <AlertDialogContent>
        {preview.isPending ? (
          <div className="flex items-center justify-center gap-2 py-6 text-sm text-muted-foreground">
            <SpinnerIcon className="animate-spin" />
            Revisando el período de evaluación…
          </div>
        ) : preview.isError ? (
          <>
            <AlertDialogHeader>
              <AlertDialogTitle>{`Eliminar ${nombre}`}</AlertDialogTitle>
              <AlertDialogDescription className="text-red">{getErrorMessage(preview.error)}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel variant="outline" color="neutral">
                <XIcon data-icon="inline-start" />
                Cerrar
              </AlertDialogCancel>
            </AlertDialogFooter>
          </>
        ) : bloqueado ? (
          <>
            <AlertDialogHeader>
              <AlertDialogTitle className="flex items-center gap-2">
                <ProhibitIcon className="size-5 text-red" />
                {`No se puede eliminar ${nombre}`}
              </AlertDialogTitle>
              <AlertDialogDescription>
                No se puede eliminar <strong>{nombre}</strong> porque tiene calificaciones definitivas guardadas.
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
              <AlertDialogTitle className="flex items-center gap-2">
                <TrashIcon className="size-5 text-red" />
                {`Eliminar ${nombre}`}
              </AlertDialogTitle>
              <AlertDialogDescription>
                Se eliminará <strong>{nombre}</strong>.{" "}
                <strong>{plural(preview.data.actividades, "actividad", "actividades")}</strong> y{" "}
                <strong>{plural(preview.data.asistencias, "registro de asistencia", "registros de asistencia")}</strong>{" "}
                quedarán fuera de un período de evaluación y no se podrán gestionar hasta que un período cubra sus
                fechas.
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
                onClick={() => deleteMutation.mutate({ id: period.id })}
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
