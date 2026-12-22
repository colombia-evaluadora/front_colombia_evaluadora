import { useStore } from "@tanstack/react-form"

import { FichaDatos } from "@/components/ficha-datos"
import { MarcoOpciones } from "@/components/marco-opciones"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { CheckIcon, PaperPlaneTiltIcon, XIcon } from "@/components/ui/icons"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { isFieldInvalid, toFieldErrors, useAppForm } from "@/lib/forms"

import { useDecidirCompromiso, useProponerCompromiso, useReproponerCompromiso } from "@/features/evaluacion-desempeno/api/mutations/evaluaciones"
import { CampoTextoSoloLectura } from "@/features/evaluacion-desempeno/components/campos"
import { useCompetenciasEvaluacionQuery } from "@/features/evaluacion-desempeno/api/query/use-evaluaciones-query"
import { decisionCompromisoFormSchema, makeCompromisoFormSchema } from "@/features/evaluacion-desempeno/api/schema"
import type { Compromiso, EstadoCompromiso, FichaEvaluacion } from "@/features/evaluacion-desempeno/api/types"
import { PieFormulario } from "@/features/evaluacion-desempeno/components/ciclos/dialogos-ciclo"
import { useLista } from "@/features/evaluacion-desempeno/hooks/use-lista"
import { autoria, COMPROMISO_MAX, EVIDENCIA_ESPERADA_MAX, OBSERVACIONES_DECISION_MAX } from "@/features/evaluacion-desempeno/lib/ficha"
import { fecha } from "@/features/evaluacion-desempeno/lib/formato"

const aFecha = (iso: string) => new Date(`${iso}T00:00:00`)

const COLOR_COMPROMISO: Record<EstadoCompromiso, "success" | "info" | "warning"> = {
  EN_CONCERTACION: "info",
  CONCERTADO: "success",
  DEVUELTO: "warning",
}

export function EstadoCompromisoBadge({ estado }: { estado: EstadoCompromiso }) {
  const { etiqueta } = useLista("ED_ESTADO_COMPROMISO")
  return (
    <Badge variant="soft" color={COLOR_COMPROMISO[estado]}>
      {etiqueta(estado)}
    </Badge>
  )
}

const datosCompromiso = (c: Compromiso) => [
  { etiqueta: "Competencia", valor: c.competencia },
  { etiqueta: "Fecha de revisión", valor: fecha(c.fechaRevision) },
  { etiqueta: "Compromiso", valor: c.compromiso, ancho: true },
  { etiqueta: "Evidencia esperada", valor: c.evidenciaEsperada, ancho: true },
  { etiqueta: "Propuesto por", valor: autoria(c.propuestoPor) },
]

/**
 * Proponer compromiso (D.2.FIC.10): lo proponen el evaluador y el evaluado (Mi evaluación, fase 4) con la evaluación
 * En seguimiento; nace En concertación y lo acepta o devuelve la otra parte. La competencia sale del protocolo
 * congelado en el ciclo y aplica al tipo de evaluado.
 */
/** Proponer un compromiso o, con `original` (uno Devuelto), ajustarlo y volver a proponerlo. */
export function DialogProponerCompromiso({
  ficha,
  original,
  onClose,
  onHecho,
}: {
  ficha: FichaEvaluacion
  original?: Compromiso
  onClose: () => void
  onHecho: () => void
}) {
  const competencias = useCompetenciasEvaluacionQuery(ficha.id)
  const nuevo = useProponerCompromiso()
  const ajuste = useReproponerCompromiso()
  const proponer = original ? ajuste : nuevo
  const inicial = original
    ? { competenciaId: original.competenciaId, fechaRevision: original.fechaRevision ?? "", compromiso: original.compromiso, evidenciaEsperada: original.evidenciaEsperada }
    : { competenciaId: 0, fechaRevision: "", compromiso: "", evidenciaEsperada: "" }
  const form = useAppForm({
    defaultValues: inicial,
    validators: { onSubmit: makeCompromisoFormSchema(ficha.rangoCiclo) },
    onSubmit: ({ value }) =>
      original ? ajuste.mutate({ id: original.id, valores: value }, { onSuccess: onHecho }) : nuevo.mutate({ evaluacionId: ficha.id, valores: value }, { onSuccess: onHecho }),
  })
  const cambios = useStore(form.store, (s) => JSON.stringify(s.values) !== JSON.stringify(inicial))
  const cerrar = () => !proponer.isPending && onClose()

  return (
    <Dialog open onOpenChange={(o) => !o && cerrar()}>
      <DialogContent showCloseButton={false} className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{original ? "Ajustar y volver a proponer el compromiso" : "Proponer compromiso"}</DialogTitle>
        </DialogHeader>
        {proponer.error ? <ErrorNoticeBanner error={proponer.error} /> : null}
        {original?.observaciones ? <CampoTextoSoloLectura id="compromiso-devolucion" label="Observaciones de la devolución" valor={original.observaciones} /> : null}
        <form
          id="desempeno-compromiso"
          noValidate
          className="flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault()
            void form.handleSubmit()
          }}
        >
          <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
            <form.AppField name="competenciaId">
              {(f) => (
                <f.SelectField
                  label="Competencia"
                  required
                  emptyValue={0}
                  placeholder={competencias.isPending ? "Cargando…" : "Seleccione"}
                  options={(competencias.data ?? []).map((c) => ({ value: c.id, label: c.nombre }))}
                />
              )}
            </form.AppField>
            <form.AppField name="fechaRevision">
              {(f) => <f.DateField label="Fecha de revisión" minDate={aFecha(ficha.rangoCiclo.desde)} maxDate={aFecha(ficha.rangoCiclo.hasta)} />}
            </form.AppField>
          </div>
          <form.AppField name="compromiso">{(f) => <f.TextareaField label="Compromiso" required maxLength={COMPROMISO_MAX} rows={3} />}</form.AppField>
          <form.AppField name="evidenciaEsperada">
            {(f) => <f.TextField label="Evidencia esperada" required maxLength={EVIDENCIA_ESPERADA_MAX} showCounter />}
          </form.AppField>
        </form>
        <PieFormulario
          formId="desempeno-compromiso"
          cambios={cambios}
          pendiente={proponer.isPending}
          accion="Proponer"
          icono={<PaperPlaneTiltIcon data-icon="inline-start" />}
          onClose={cerrar}
        />
      </DialogContent>
    </Dialog>
  )
}

/**
 * Aceptar o devolver un compromiso (D.2.FIC.11 y, en Mi evaluación, 11a): la parte que no lo propuso. Devolver pide
 * observaciones. La acción de la fila llega elegida (Aceptar o Devolver) y cuenta como cambio: ya se escogió en la fila.
 */
export function DialogDecidirCompromiso({
  compromiso,
  decision,
  onClose,
  onHecho,
}: {
  compromiso: Compromiso
  /** Vacía cuando se abre sin elegir (desde el Resumen de Mi evaluación, D.6.MIE.1). */
  decision: "ACEPTAR" | "DEVOLVER" | ""
  onClose: () => void
  onHecho: (decision: "ACEPTAR" | "DEVOLVER") => void
}) {
  const decidir = useDecidirCompromiso()
  const vacio = { decision: "" as "ACEPTAR" | "DEVOLVER" | "", observaciones: "" }
  const form = useAppForm({
    defaultValues: { ...vacio, decision: decision as "ACEPTAR" | "DEVOLVER" | "" },
    validators: { onSubmit: decisionCompromisoFormSchema },
    onSubmit: ({ value }) =>
      decidir.mutate(
        { id: compromiso.id, decision: value.decision as "ACEPTAR" | "DEVOLVER", observaciones: value.observaciones },
        { onSuccess: () => onHecho(value.decision as "ACEPTAR" | "DEVOLVER") },
      ),
  })
  const valores = useStore(form.store, (s) => s.values)
  const intentos = useStore(form.store, (s) => s.submissionAttempts)
  const cambios = JSON.stringify(valores) !== JSON.stringify(vacio)
  const cerrar = () => !decidir.isPending && onClose()

  return (
    <Dialog open onOpenChange={(o) => !o && cerrar()}>
      <DialogContent showCloseButton={false} className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Aceptar o devolver un compromiso</DialogTitle>
        </DialogHeader>
        {decidir.error ? <ErrorNoticeBanner error={decidir.error} /> : null}
        <FichaDatos datos={datosCompromiso(compromiso)} />
        <form
          id="desempeno-decision-compromiso"
          noValidate
          className="flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault()
            void form.handleSubmit()
          }}
        >
          <form.Field name="decision">
            {(f) => (
              <MarcoOpciones
                id="compromiso-decision"
                label="Decisión"
                required
                error={isFieldInvalid(f, intentos) ? toFieldErrors(f.state.meta.errors)[0]?.message : undefined}
              >
                <RadioGroup
                  aria-labelledby="compromiso-decision-label"
                  className="flex flex-wrap gap-x-6 gap-y-2"
                  value={f.state.value}
                  onValueChange={(v) => f.handleChange(v as "ACEPTAR" | "DEVOLVER")}
                >
                  <label className="flex items-center gap-2 text-sm">
                    <RadioGroupItem value="ACEPTAR" />
                    Aceptar
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <RadioGroupItem value="DEVOLVER" />
                    Devolver con observaciones
                  </label>
                </RadioGroup>
              </MarcoOpciones>
            )}
          </form.Field>
          {valores.decision === "DEVOLVER" ? (
            <form.AppField name="observaciones">
              {(f) => <f.TextareaField label="Observaciones" required maxLength={OBSERVACIONES_DECISION_MAX} rows={3} />}
            </form.AppField>
          ) : null}
        </form>
        <PieFormulario
          formId="desempeno-decision-compromiso"
          cambios={cambios}
          pendiente={decidir.isPending}
          accion="Registrar decisión"
          icono={<CheckIcon data-icon="inline-start" />}
          onClose={cerrar}
        />
      </DialogContent>
    </Dialog>
  )
}

/** «Ver detalle» de un compromiso (D.2.FIC.2a): datos de solo lectura. */
export function DialogVerCompromiso({ compromiso, onClose }: { compromiso: Compromiso; onClose: () => void }) {
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent showCloseButton={false} className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Detalle del compromiso</DialogTitle>
        </DialogHeader>
        <FichaDatos
          datos={[
            ...datosCompromiso(compromiso),
            { etiqueta: "Estado", valor: <EstadoCompromisoBadge estado={compromiso.estado} /> },
            ...(compromiso.observaciones ? [{ etiqueta: "Observaciones de la devolución", valor: compromiso.observaciones, ancho: true }] : []),
          ]}
        />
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
