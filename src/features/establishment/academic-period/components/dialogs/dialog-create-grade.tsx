import { useRef, useState } from "react"
import { useSelector } from "@tanstack/react-form"
import { SUCCESS_MESSAGES } from "@/lib/success-messages"
import { useAppForm } from "@/lib/forms"
import { INCOMPLETE_FORM } from "@/lib/forms/messages"
import { getErrorMessage } from "@/lib/api-client"

import { queueNotice } from "@/components/notice/notice-context"
import { NoticeBanner, type NoticeVariant } from "@/components/notice/notice-banner"
import { ConfirmDiscardDialog } from "@/components/confirm-discard-dialog"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { ControlPointIcon, FloppyDiskIcon, SpinnerIcon, XIcon } from "@/components/ui/icons"

import { useCreateGrade } from "@/features/establishment/academic-period/api/mutations/create-grade"
import { useAcademicPeriodQuery } from "@/features/establishment/academic-period/api/query/use-academic-period"
import { useJornadasQuery } from "@/features/establishment/academic-period/api/query/catalogos-lista-valor"
import { gradeFormSchema } from "@/features/establishment/academic-period/api/schema"
import { GradeDataFields } from "@/features/establishment/academic-period/components/forms/form-grade-data"
import { useGuardedDialog } from "@/features/establishment/academic-period/hooks/use-guarded-dialog"
import { formValuesEqual } from "@/features/establishment/academic-period/utils/form-values-equal"
import {
  newGradeDefaults,
  periodScheduleOf,
  toGradePayload,
} from "@/features/establishment/academic-period/utils/grade-form"

const FORM_ID = "create-grade-form"

interface CreateGradeDialogProps {
  academicPeriodId: number
  /** Tras crear: abre la pantalla del grado para agregar grupos y plan de estudio. */
  onCreated: (id: number) => void
}

// Nuevo grado (Sección 5.3) en un modal; modificar sigue en la pantalla del grado.
export function CreateGradeDialog({ academicPeriodId, onCreated }: CreateGradeDialogProps) {
  const [open, setOpen] = useState(false)
  const [notice, setNotice] = useState<{ id: number; message: string; variant: NoticeVariant } | null>(null)
  const noticeIdRef = useRef(0)
  function notifyInDialog(message: string) {
    noticeIdRef.current += 1
    setNotice({ id: noticeIdRef.current, message, variant: "error" })
  }

  const { data: period } = useAcademicPeriodQuery(academicPeriodId)
  const { data: jornadas = [] } = useJornadasQuery()
  const periodSchedule = periodScheduleOf(period)
  const defaultValues = newGradeDefaults(period?.config.jornadaId, periodSchedule)

  const createGrade = useCreateGrade()
  const isSaving = createGrade.isPending

  const form = useAppForm({
    defaultValues,
    validators: { onSubmit: gradeFormSchema },
    onSubmitInvalid: () => notifyInDialog(INCOMPLETE_FORM),
    onSubmit: async ({ value }) => {
      try {
        const created = await createGrade.mutateAsync({ ...toGradePayload(value, jornadas), academicPeriodId })
        queueNotice(`${SUCCESS_MESSAGES.grade.created} Ahora puede agregar sus grupos y su plan de estudio.`)
        setOpen(false)
        onCreated(created.id)
      } catch (error) {
        notifyInDialog(getErrorMessage(error))
      }
    },
  })

  function handleOpenChange(next: boolean) {
    if (next) form.reset(defaultValues)
    setNotice(null)
    setOpen(next)
  }

  const { confirmDiscardOpen, requestClose, onOpenChange, discardDialogProps } = useGuardedDialog({
    isSaving,
    isDirty: () => !formValuesEqual(form.state.values, defaultValues),
    onOpen: () => handleOpenChange(true),
    onClose: () => handleOpenChange(false),
  })

  const hayCambios = useSelector(form.store, (s) => !formValuesEqual(s.values, defaultValues))

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <Button color="primary" size="sm" onClick={() => onOpenChange(true)}>
        <ControlPointIcon data-icon="inline-start" />
        Agregar grado
      </Button>
      <DialogContent className="sm:max-w-3xl" inert={confirmDiscardOpen}>
        <DialogHeader>
          <DialogTitle>Nuevo grado</DialogTitle>
        </DialogHeader>

        <NoticeBanner notice={notice} onClose={() => setNotice(null)} variant={notice?.variant} autoCloseMs={12000} />

        <form
          id={FORM_ID}
          onSubmit={(e) => {
            e.preventDefault()
            form.handleSubmit()
          }}
        >
          <GradeDataFields form={form} periodSchedule={periodSchedule} enModal />
        </form>

        <DialogFooter className="sm:items-center">
          <p className="text-xs text-muted-foreground sm:mr-auto">Los campos marcados con * son obligatorios</p>
          <Button
            variant="outline"
            color="neutral"
            size="sm"
            type="button"
            disabled={isSaving}
            onClick={hayCambios ? () => form.reset(defaultValues) : requestClose}
          >
            <XIcon data-icon="inline-start" />
            {hayCambios ? "Cancelar" : "Cerrar"}
          </Button>
          <Button
            size="sm"
            type="submit"
            color="primary"
            form={FORM_ID}
            disabled={isSaving || !hayCambios}
            aria-busy={isSaving}
          >
            {isSaving ? (
              <SpinnerIcon data-icon="inline-start" className="animate-spin" />
            ) : (
              <FloppyDiskIcon data-icon="inline-start" />
            )}
            Guardar
          </Button>
        </DialogFooter>
      </DialogContent>

      <ConfirmDiscardDialog {...discardDialogProps} />
    </Dialog>
  )
}
