import type { ReactNode } from "react"
import { useStore } from "@tanstack/react-form"

import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { BellIcon, ProhibitIcon, TrashIcon, UserSwitchIcon, WarningIcon, XIcon } from "@/components/ui/icons"
import { Skeleton } from "@/components/ui/skeleton"
import { isFieldInvalid, toFieldErrors, useAppForm } from "@/lib/forms"

import {
  useAnularEvaluacion,
  useAnularPorAutoridad,
  useReasignarEvaluador,
  useRecordarCompromisos,
} from "@/features/evaluacion-desempeno/api/mutations/evaluaciones"
import { useCandidatosEvaluadorQuery, useFichaQuery } from "@/features/evaluacion-desempeno/api/query/use-evaluaciones-query"
import { anularAutoridadFormSchema, anularFormSchema, MAX_SOPORTES, reasignarFormSchema } from "@/features/evaluacion-desempeno/api/schema"
import type { EvaluacionResumen, FichaEvaluacion } from "@/features/evaluacion-desempeno/api/types"
import { CampoSoportes } from "@/features/evaluacion-desempeno/components/campos"
import { PieFormulario } from "@/features/evaluacion-desempeno/components/ciclos/dialogos-ciclo"
import { DialogoConfirmar } from "@/features/evaluacion-desempeno/components/dialogo-confirmar"
import { MOTIVO_MAX } from "@/features/evaluacion-desempeno/lib/participantes"

/**
 * Abre un modal de la ficha desde el listado (Registrar seguimiento, Aportar evidencia): carga la ficha, que trae la
 * función y las banderas con que se dibuja el modal, y mientras tanto muestra un modal de espera.
 */
export function ConFicha({ id, onClose, children }: { id: number; onClose: () => void; children: (ficha: FichaEvaluacion) => ReactNode }) {
  const q = useFichaQuery(id)
  if (q.data) return <>{children(q.data)}</>
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent showCloseButton={false} className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Cargando la evaluación…</DialogTitle>
        </DialogHeader>
        {q.isError ? <ErrorNoticeBanner error={q.error} /> : <Skeleton className="h-48 w-full" />}
        <DialogFooter>
          <Button type="button" variant="outline" color="neutral" onClick={onClose}>
            <XIcon data-icon="inline-start" />
            Cerrar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/**
 * Anular (D.2.LIS.4): el evaluador antes de notificar y el superior jerárquico después. La evaluación se conserva y
 * deja de mostrarse como resultado. Rojo: apaga el registro (CLAUDE.md §13).
 */
export function DialogAnularEvaluacion({ evaluacion, onClose, onHecho }: { evaluacion: EvaluacionResumen; onClose: () => void; onHecho: () => void }) {
  const anular = useAnularEvaluacion()
  const form = useAppForm({
    defaultValues: { motivo: "" },
    validators: { onSubmit: anularFormSchema },
    onSubmit: ({ value }) => anular.mutate({ id: evaluacion.id, motivo: value.motivo }, { onSuccess: onHecho }),
  })
  const cambios = useStore(form.store, (s) => s.values.motivo !== "")
  const cerrar = () => !anular.isPending && onClose()

  return (
    <Dialog open onOpenChange={(o) => !o && cerrar()}>
      <DialogContent showCloseButton={false} className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <TrashIcon aria-hidden className="size-5 shrink-0 text-red" />
            Anular la evaluación de {evaluacion.funcionario.nombre}
          </DialogTitle>
          <DialogDescription>La evaluación se conserva y deja de mostrarse como resultado.</DialogDescription>
        </DialogHeader>
        {anular.error ? <ErrorNoticeBanner error={anular.error} /> : null}
        <form
          id="desempeno-anular"
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            void form.handleSubmit()
          }}
        >
          <form.AppField name="motivo">{(f) => <f.TextareaField label="Motivo" required maxLength={MOTIVO_MAX} rows={3} />}</form.AppField>
        </form>
        <PieFormulario
          formId="desempeno-anular"
          cambios={cambios}
          pendiente={anular.isPending}
          accion="Anular evaluación"
          destructiva
          icono={<ProhibitIcon data-icon="inline-start" />}
          onClose={cerrar}
        />
      </DialogContent>
    </Dialog>
  )
}

/** Anular por decisión de autoridad (D.2.LIS.6, Regla 25): solo En firme y el Administrador territorial, con soporte. */
export function DialogAnularPorAutoridad({ evaluacion, onClose, onHecho }: { evaluacion: EvaluacionResumen; onClose: () => void; onHecho: () => void }) {
  const anular = useAnularPorAutoridad()
  const form = useAppForm({
    defaultValues: { motivo: "", soportes: [] as File[] },
    validators: { onSubmit: anularAutoridadFormSchema },
    onSubmit: ({ value }) => anular.mutate({ id: evaluacion.id, ...value }, { onSuccess: onHecho }),
  })
  const cambios = useStore(form.store, (s) => s.values.motivo !== "" || s.values.soportes.length > 0)
  const intentos = useStore(form.store, (s) => s.submissionAttempts)
  const cerrar = () => !anular.isPending && onClose()

  return (
    <Dialog open onOpenChange={(o) => !o && cerrar()}>
      <DialogContent showCloseButton={false} className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <TrashIcon aria-hidden className="size-5 shrink-0 text-red" />
            Anular la evaluación de {evaluacion.funcionario.nombre}
          </DialogTitle>
          <DialogDescription>
            La evaluación está <strong>En firme</strong>. Se conserva para auditoría y deja de mostrarse como resultado.
          </DialogDescription>
        </DialogHeader>
        {anular.error ? <ErrorNoticeBanner error={anular.error} /> : null}
        <form
          id="desempeno-anular-autoridad"
          noValidate
          className="flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault()
            void form.handleSubmit()
          }}
        >
          <form.AppField name="motivo">{(f) => <f.TextareaField label="Motivo" required maxLength={MOTIVO_MAX} rows={3} />}</form.AppField>
          <form.Field name="soportes">
            {(f) => (
              <CampoSoportes
                id="anular-soportes"
                label="Soporte de la decisión"
                required
                archivos={f.state.value}
                onChange={(a) => f.handleChange(a)}
                maximo={MAX_SOPORTES}
                accept=".pdf,.jpg,.jpeg,.png"
                descripcion="Hasta 3 archivos de 10 MB: PDF e imágenes."
                error={isFieldInvalid(f, intentos) ? toFieldErrors(f.state.meta.errors)[0]?.message : undefined}
                disabled={anular.isPending}
              />
            )}
          </form.Field>
        </form>
        <PieFormulario
          formId="desempeno-anular-autoridad"
          cambios={cambios}
          pendiente={anular.isPending}
          accion="Anular evaluación"
          destructiva
          icono={<ProhibitIcon data-icon="inline-start" />}
          onClose={cerrar}
        />
      </DialogContent>
    </Dialog>
  )
}

/**
 * Reasignar al evaluador (D.2.FIC.9): la entidad territorial, desde el listado o el ciclo de rectores. El evaluador anterior pierde el acceso
 * a la evaluación.
 */
export function DialogReasignarEvaluador({
  evaluacion,
  onClose,
  onHecho,
}: {
  evaluacion: Pick<EvaluacionResumen, "id" | "tipoEvaluado"> & { funcionario: Pick<EvaluacionResumen["funcionario"], "nombre"> }
  onClose: () => void
  onHecho: (nombre: string) => void
}) {
  const candidatos = useCandidatosEvaluadorQuery(evaluacion.id)
  const sinCandidatos = candidatos.data?.length === 0
  const reasignar = useReasignarEvaluador()
  const inicial = { evaluadorId: 0, motivo: "" }
  const form = useAppForm({
    defaultValues: inicial,
    validators: { onSubmit: reasignarFormSchema },
    onSubmit: ({ value }) =>
      reasignar.mutate(
        { id: evaluacion.id, ...value },
        { onSuccess: () => onHecho(candidatos.data?.find((c) => c.id === value.evaluadorId)?.nombre ?? "") },
      ),
  })
  const cambios = useStore(form.store, (s) => JSON.stringify(s.values) !== JSON.stringify(inicial))
  const cerrar = () => !reasignar.isPending && onClose()

  return (
    <Dialog open onOpenChange={(o) => !o && cerrar()}>
      <DialogContent showCloseButton={false} className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <WarningIcon aria-hidden className="size-5 shrink-0 text-yellow" />
            Reasignar al evaluador
          </DialogTitle>
          <DialogDescription>
            El evaluador anterior <strong>perderá el acceso</strong> a la evaluación de {evaluacion.funcionario.nombre}.
          </DialogDescription>
        </DialogHeader>
        {reasignar.error ? <ErrorNoticeBanner error={reasignar.error} /> : null}
        {candidatos.error ? <ErrorNoticeBanner error={candidatos.error} /> : null}
        <form
          id="desempeno-reasignar"
          noValidate
          className="flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault()
            void form.handleSubmit()
          }}
        >
          <div className="sm:w-1/2">
            <form.AppField name="evaluadorId">
              {(f) => (
                <f.SelectField
                  label="Evaluador sustituto"
                  required
                  emptyValue={0}
                  placeholder={candidatos.isPending ? "Cargando…" : "Seleccione"}
                  disabled={sinCandidatos}
                  description={
                    !sinCandidatos
                      ? undefined
                      : evaluacion.tipoEvaluado === "RECTOR"
                        ? "No hay otro usuario territorial que pueda ser el evaluador."
                        : "El establecimiento no tiene otro directivo docente que pueda ser el evaluador."
                  }
                  options={(candidatos.data ?? []).map((c) => ({ value: c.id, label: c.nombre }))}
                />
              )}
            </form.AppField>
          </div>
          <form.AppField name="motivo">{(f) => <f.TextareaField label="Motivo" required maxLength={MOTIVO_MAX} rows={3} />}</form.AppField>
        </form>
        <PieFormulario
          formId="desempeno-reasignar"
          cambios={cambios}
          pendiente={reasignar.isPending}
          accion="Reasignar"
          icono={<UserSwitchIcon data-icon="inline-start" />}
          onClose={cerrar}
        />
      </DialogContent>
    </Dialog>
  )
}

/** Recordar compromisos (D.2.LIS.1): avisa a los evaluados con compromisos por concertar, sin calificaciones. */
export function DialogRecordarCompromisos({ onClose, onHecho }: { onClose: () => void; onHecho: (avisados: number) => void }) {
  const recordar = useRecordarCompromisos()
  return (
    <DialogoConfirmar
      titulo="Recordar compromisos"
      accion="Enviar recordatorio"
      icono={<BellIcon data-icon="inline-start" />}
      pendiente={recordar.isPending}
      error={recordar.error}
      onConfirmar={() => recordar.mutate({ evaluaciones: [] }, { onSuccess: (r) => onHecho(r.avisados) })}
      onClose={onClose}
    >
      <p>Se enviará un aviso a las personas evaluadas que tienen compromisos por concertar o aún no tienen ninguno.</p>
    </DialogoConfirmar>
  )
}
