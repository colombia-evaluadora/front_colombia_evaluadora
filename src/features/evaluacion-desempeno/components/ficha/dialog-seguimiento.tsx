import { useStore } from "@tanstack/react-form"

import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { FloppyDiskIcon, XIcon } from "@/components/ui/icons"
import { Skeleton } from "@/components/ui/skeleton"
import { useAppForm } from "@/lib/forms"

import { useObservarSeguimientoApoyo, useRegistrarSeguimiento } from "@/features/evaluacion-desempeno/api/mutations/evaluaciones"
import { useSeguimientosQuery } from "@/features/evaluacion-desempeno/api/query/use-evaluaciones-query"
import { makeSeguimientoFormSchema } from "@/features/evaluacion-desempeno/api/schema"
import type { FichaEvaluacion, Seguimiento } from "@/features/evaluacion-desempeno/api/types"
import { CampoSoloLectura, CampoTextoSoloLectura } from "@/features/evaluacion-desempeno/components/campos"
import { PieFormulario } from "@/features/evaluacion-desempeno/components/ciclos/dialogos-ciclo"
import { ACUERDOS_MAX, OBSERVACIONES_APOYO_MAX, OBSERVACIONES_EVALUADOR_MAX } from "@/features/evaluacion-desempeno/lib/ficha"

const aFecha = (iso: string) => new Date(`${iso}T00:00:00`)

/**
 * Registrar seguimiento (D.2.FIC.14 y 14a): el mismo modal para el evaluador y para el apoyo del evaluador. El
 * evaluador escribe sus observaciones y los acuerdos en el primer seguimiento ya iniciado que falta registrar, y ve
 * en solo lectura lo que escribió el apoyo; el apoyo escribe solo sus observaciones y ve las del evaluador. Lo
 * registrado no se modifica (Regla 16). Se abre desde la pestaña Seguimientos o desde el listado.
 */
export function DialogRegistrarSeguimiento({ ficha, onClose, onHecho }: { ficha: FichaEvaluacion; onClose: () => void; onHecho: () => void }) {
  const q = useSeguimientosQuery(ficha.id)
  const comoApoyo = ficha.funcion === "APOYO"
  const item = q.data?.find((s) => (comoApoyo ? s.puedeObservarApoyo : s.puedeRegistrar))

  if (!q.data || !item) {
    return (
      <Dialog open onOpenChange={(o) => !o && onClose()}>
        <DialogContent showCloseButton={false} className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Registrar seguimiento</DialogTitle>
            {q.data ? <DialogDescription>No hay seguimientos por registrar en esta evaluación.</DialogDescription> : null}
          </DialogHeader>
          {q.isError ? <ErrorNoticeBanner error={q.error} /> : !q.data ? <Skeleton className="h-64 w-full" /> : null}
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
  return <FormSeguimiento ficha={ficha} item={item} comoApoyo={comoApoyo} onClose={onClose} onHecho={onHecho} />
}

function FormSeguimiento({
  ficha,
  item,
  comoApoyo,
  onClose,
  onHecho,
}: {
  ficha: FichaEvaluacion
  item: Seguimiento
  comoApoyo: boolean
  onClose: () => void
  onHecho: () => void
}) {
  const registrar = useRegistrarSeguimiento()
  const observar = useObservarSeguimientoApoyo()
  const pendiente = registrar.isPending || observar.isPending
  const inicial = { fecha: "", observaciones: "", acuerdos: "" }
  const form = useAppForm({
    defaultValues: inicial,
    validators: { onSubmit: makeSeguimientoFormSchema(comoApoyo ? "APOYO" : "EVALUADOR", item.inicio, ficha.hoy) },
    onSubmit: ({ value }) => {
      if (comoApoyo) observar.mutate({ id: item.id, fecha: value.fecha, observaciones: value.observaciones }, { onSuccess: onHecho })
      else registrar.mutate({ evaluacionId: ficha.id, etapaId: item.etapaId, ...value }, { onSuccess: onHecho })
    },
  })
  const cambios = useStore(form.store, (s) => JSON.stringify(s.values) !== JSON.stringify(inicial))
  const cerrar = () => !pendiente && onClose()
  const error = registrar.error ?? observar.error

  return (
    <Dialog open onOpenChange={(o) => !o && cerrar()}>
      <DialogContent showCloseButton={false} className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Registrar seguimiento</DialogTitle>
          <DialogDescription>
            Evaluación de {ficha.evaluado.nombre}. Lo registrado no se modifica: una corrección es un seguimiento nuevo.
          </DialogDescription>
        </DialogHeader>
        {error ? <ErrorNoticeBanner error={error} /> : null}
        <form
          id="desempeno-seguimiento"
          noValidate
          className="flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault()
            void form.handleSubmit()
          }}
        >
          <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
            <CampoSoloLectura id="seguimiento-etapa" label="Seguimiento" valor={item.etapa} />
            <form.AppField name="fecha">
              {(f) => <f.DateField label="Fecha" required minDate={aFecha(item.inicio)} maxDate={aFecha(ficha.hoy)} />}
            </form.AppField>
          </div>
          {comoApoyo ? (
            <>
              <CampoTextoSoloLectura
                id="seguimiento-obs-evaluador"
                label="Observaciones del evaluador"
                valor={item.observacionesEvaluador}
                descripcion="La escribe el evaluador."
              />
              <form.AppField name="observaciones">
                {(f) => <f.TextareaField label="Observaciones del apoyo" required maxLength={OBSERVACIONES_APOYO_MAX} rows={4} />}
              </form.AppField>
            </>
          ) : (
            <>
              <form.AppField name="observaciones">
                {(f) => <f.TextareaField label="Observaciones del evaluador" required maxLength={OBSERVACIONES_EVALUADOR_MAX} rows={4} />}
              </form.AppField>
              <CampoTextoSoloLectura
                id="seguimiento-obs-apoyo"
                label="Observaciones del apoyo"
                valor={item.observacionesApoyo}
                descripcion="Las registra el apoyo del evaluador."
                rows={2}
              />
              <form.AppField name="acuerdos">{(f) => <f.TextareaField label="Acuerdos" maxLength={ACUERDOS_MAX} rows={2} />}</form.AppField>
            </>
          )}
        </form>
        <PieFormulario
          formId="desempeno-seguimiento"
          cambios={cambios}
          pendiente={pendiente}
          accion="Guardar seguimiento"
          icono={<FloppyDiskIcon data-icon="inline-start" />}
          onClose={cerrar}
        />
      </DialogContent>
    </Dialog>
  )
}
