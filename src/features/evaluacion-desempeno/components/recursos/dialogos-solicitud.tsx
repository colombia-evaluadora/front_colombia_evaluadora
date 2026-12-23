import { useStore } from "@tanstack/react-form"

import { FichaDatos } from "@/components/ficha-datos"
import { MarcoOpciones } from "@/components/marco-opciones"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { GavelIcon, PersonRemoveIcon, XIcon } from "@/components/ui/icons"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Skeleton } from "@/components/ui/skeleton"
import { isFieldInvalid, toFieldErrors, useAppForm } from "@/lib/forms"

import { EnlacesArchivos } from "@/features/evaluacion-desempeno/components/enlaces-archivos"
import { useDecidirSolicitud, usePresentarImpedimento } from "@/features/evaluacion-desempeno/api/mutations/recursos"
import { useEvaluacionesImpedimentoQuery, useSolicitudQuery, useSustitutosQuery } from "@/features/evaluacion-desempeno/api/query/use-recursos-query"
import { decidirSolicitudFormSchema, impedimentoFormSchema } from "@/features/evaluacion-desempeno/api/schema"
import type { DecisionSolicitud, SolicitudDetalle } from "@/features/evaluacion-desempeno/api/types"
import { CampoSoloLectura, CampoSoportes } from "@/features/evaluacion-desempeno/components/campos"
import { PieFormulario } from "@/features/evaluacion-desempeno/components/ciclos/dialogos-ciclo"
import { EstadoSolicitudBadge } from "@/features/evaluacion-desempeno/components/ciclos/estados"
import { useLista } from "@/features/evaluacion-desempeno/hooks/use-lista"
import { fechaHora } from "@/features/evaluacion-desempeno/lib/formato"
import { CAUSAL_SOLICITUD_MAX, MAX_SOPORTES_SOLICITUD } from "@/features/evaluacion-desempeno/lib/mi-evaluacion"
import { MOTIVACION_SOLICITUD_MAX, TEXTO_SIN_RECURSO } from "@/features/evaluacion-desempeno/lib/recursos"

const ACEPTA_SOLICITUD = ".pdf,.jpg,.jpeg,.png"
const FUNCION = { EVALUADOR: "evaluador", EVALUADO: "evaluado", APOYO: "apoyo", SUPERIOR: "superior jerárquico" } as const

/** Carga el detalle de una solicitud; mientras tanto, un modal de espera con Cerrar. */
function ConSolicitud({ id, onClose, children }: { id: number; onClose: () => void; children: (s: SolicitudDetalle) => React.ReactNode }) {
  const q = useSolicitudQuery(id)
  if (q.data) return <>{children(q.data)}</>
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent showCloseButton={false} className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Cargando la solicitud…</DialogTitle>
        </DialogHeader>
        {q.isError ? <ErrorNoticeBanner error={q.error} /> : <Skeleton className="h-40 w-full" />}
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

/** Ver detalle de una solicitud sobre el evaluador (D.3.SOL.1): lo presentado y, si está decidida, la decisión. */
export function DialogVerSolicitud({ id, onClose }: { id: number; onClose: () => void }) {
  const tipos = useLista("ED_TIPO_SOLICITUD")
  const decisiones = useLista("ED_DECISION_SOLICITUD")
  return (
    <ConSolicitud id={id} onClose={onClose}>
      {(s) => (
        <Dialog open onOpenChange={(o) => !o && onClose()}>
          <DialogContent showCloseButton={false} className="sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-3">
                Solicitud de {s.evaluado}
                <EstadoSolicitudBadge estado={s.estado} />
              </DialogTitle>
              <DialogDescription className="sr-only">Detalle de la solicitud sobre el evaluador.</DialogDescription>
            </DialogHeader>
            <FichaDatos
              datos={[
                { etiqueta: "Tipo de solicitud", valor: tipos.etiqueta(s.tipo) },
                { etiqueta: "Presentada", valor: fechaHora(s.presentada, ", ") },
                { etiqueta: "Evaluado", valor: s.evaluado },
                ...(s.evaluador ? [{ etiqueta: "Evaluador", valor: s.evaluador }] : []),
                { etiqueta: "Presentada por", valor: `${s.presentadaPor.nombre} (${FUNCION[s.presentadaPor.funcion]})` },
                { etiqueta: "Causal y hechos", valor: s.causal, ancho: true },
                { etiqueta: "Soportes", valor: <EnlacesArchivos archivos={s.soportes} vacio="Sin soportes" />, ancho: true },
                ...(s.decision
                  ? [
                      { etiqueta: "Decisión", valor: decisiones.etiqueta(s.decision.decision) },
                      { etiqueta: "Decidida", valor: fechaHora(s.decision.decididaEl, ", ") },
                      ...(s.decision.sustituto ? [{ etiqueta: "Evaluador sustituto", valor: s.decision.sustituto }] : []),
                      { etiqueta: "Decidió", valor: `${s.decision.por} (superior jerárquico)` },
                      { etiqueta: "Motivación", valor: s.decision.motivacion, ancho: true },
                    ]
                  : []),
              ]}
            />
            {s.decision ? <p className="text-xs text-muted-foreground">{TEXTO_SIN_RECURSO}</p> : null}
            <DialogFooter>
              <Button type="button" variant="outline" color="neutral" onClick={onClose}>
                <XIcon data-icon="inline-start" />
                Cerrar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </ConSolicitud>
  )
}

/**
 * Decidir la solicitud (D.3.SOL.2; Regla 20): el superior jerárquico la acepta (con el evaluador sustituto, que nunca
 * es el evaluador anterior ni el evaluado) o la rechaza, con su motivación (hasta 1000). Contra la decisión no hay
 * recurso. Al decidir se quita la marca «Con solicitud sobre el evaluador» si no queda otra.
 */
export function DialogDecidirSolicitud({ id, onClose, onHecho }: { id: number; onClose: () => void; onHecho: (texto: string) => void }) {
  return (
    <ConSolicitud id={id} onClose={onClose}>
      {(s) => <FormDecidir solicitud={s} onClose={onClose} onHecho={onHecho} />}
    </ConSolicitud>
  )
}

function FormDecidir({ solicitud, onClose, onHecho }: { solicitud: SolicitudDetalle; onClose: () => void; onHecho: (texto: string) => void }) {
  const tipos = useLista("ED_TIPO_SOLICITUD")
  const decisiones = useLista("ED_DECISION_SOLICITUD")
  const candidatos = useSustitutosQuery(solicitud.id)
  const sinCandidatos = candidatos.data?.length === 0
  const decidir = useDecidirSolicitud()
  const inicial = { decision: "" as DecisionSolicitud | "", sustitutoId: 0, motivacion: "" }
  const form = useAppForm({
    defaultValues: inicial,
    validators: { onSubmit: decidirSolicitudFormSchema },
    onSubmit: ({ value }) =>
      decidir.mutate(
        { id: solicitud.id, decision: value.decision as DecisionSolicitud, sustitutoId: value.sustitutoId || null, motivacion: value.motivacion },
        {
          onSuccess: (r) =>
            onHecho(
              value.decision === "ACEPTADA"
                ? `Solicitud aceptada: ${r.evaluador} es ahora el evaluador de ${solicitud.evaluado}. ${TEXTO_SIN_RECURSO}`
                : `Solicitud rechazada: sigue el mismo evaluador de ${solicitud.evaluado}. ${TEXTO_SIN_RECURSO}`,
            ),
        },
      ),
  })
  const valores = useStore(form.store, (s) => s.values)
  const intentos = useStore(form.store, (s) => s.submissionAttempts)
  const cambios = JSON.stringify(valores) !== JSON.stringify(inicial)
  const aceptada = valores.decision === "ACEPTADA"
  const cerrar = () => !decidir.isPending && onClose()

  return (
    <Dialog open onOpenChange={(o) => !o && cerrar()}>
      <DialogContent showCloseButton={false} className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Decidir la solicitud de {solicitud.evaluado}</DialogTitle>
          <DialogDescription>{TEXTO_SIN_RECURSO}</DialogDescription>
        </DialogHeader>
        {decidir.error ? <ErrorNoticeBanner error={decidir.error} /> : null}
        {candidatos.error ? <ErrorNoticeBanner error={candidatos.error} /> : null}
        <FichaDatos
          datos={[
            { etiqueta: "Tipo de solicitud", valor: tipos.etiqueta(solicitud.tipo) },
            { etiqueta: "Evaluador", valor: solicitud.evaluador ?? "—" },
            { etiqueta: "Causal y hechos", valor: solicitud.causal, ancho: true },
          ]}
        />
        <form
          id="desempeno-decidir-solicitud"
          noValidate
          className="flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault()
            void form.handleSubmit()
          }}
        >
          <div className="grid items-start gap-x-4 gap-y-5 sm:grid-cols-2">
            <form.Field name="decision">
              {(f) => (
                <MarcoOpciones
                  id="solicitud-decision"
                  label="Decisión"
                  required
                  error={isFieldInvalid(f, intentos) ? toFieldErrors(f.state.meta.errors)[0]?.message : undefined}
                >
                  <RadioGroup
                    aria-labelledby="solicitud-decision-label"
                    className="flex flex-wrap gap-x-6 gap-y-2"
                    value={f.state.value}
                    onValueChange={(v) => {
                      f.handleChange(v as DecisionSolicitud)
                      // Rechazada: sigue el evaluador, no hay sustituto.
                      if (v === "RECHAZADA") form.setFieldValue("sustitutoId", 0)
                    }}
                  >
                    {(["ACEPTADA", "RECHAZADA"] as const).map((d) => (
                      <label key={d} className="flex items-center gap-2 text-sm">
                        <RadioGroupItem value={d} disabled={decidir.isPending} />
                        {decisiones.etiqueta(d)}
                      </label>
                    ))}
                  </RadioGroup>
                </MarcoOpciones>
              )}
            </form.Field>
            <form.AppField name="sustitutoId">
              {(f) => (
                <f.SelectField
                  label="Evaluador sustituto"
                  required={aceptada}
                  emptyValue={0}
                  disabled={!aceptada || sinCandidatos || decidir.isPending}
                  description={aceptada && sinCandidatos ? "No hay otra persona que pueda ser el evaluador." : undefined}
                  placeholder={candidatos.isPending ? "Cargando…" : aceptada ? "Seleccione" : "Solo si se acepta"}
                  options={(candidatos.data ?? []).map((c) => ({ value: c.id, label: c.nombre }))}
                />
              )}
            </form.AppField>
          </div>
          <form.AppField name="motivacion">
            {(f) => <f.TextareaField label="Motivación" required maxLength={MOTIVACION_SOLICITUD_MAX} rows={3} disabled={decidir.isPending} />}
          </form.AppField>
        </form>
        <PieFormulario
          formId="desempeno-decidir-solicitud"
          cambios={cambios}
          deshabilitado={!valores.decision || !valores.motivacion.trim() || (aceptada && !valores.sustitutoId)}
          pendiente={decidir.isPending}
          accion="Decidir"
          icono={<GavelIcon data-icon="inline-start" />}
          onClose={cerrar}
        />
      </DialogContent>
    </Dialog>
  )
}

/**
 * Presentar impedimento (D.3.SOL.3; art. 24): el evaluador elige una evaluación de su lista, escribe la causal y los
 * hechos (hasta 1000) y adjunta hasta 3 soportes. La evaluación queda «Con solicitud sobre el evaluador»: la valoración
 * final y la notificación se bloquean hasta que el superior jerárquico decida.
 */
export function DialogPresentarImpedimento({ onClose, onHecho }: { onClose: () => void; onHecho: (evaluado: string) => void }) {
  const evaluaciones = useEvaluacionesImpedimentoQuery()
  const tipos = useLista("ED_TIPO_EVALUADO")
  const presentar = usePresentarImpedimento()
  const inicial = { evaluacionId: 0, causal: "", soportes: [] as File[] }
  const form = useAppForm({
    defaultValues: inicial,
    validators: { onSubmit: impedimentoFormSchema },
    onSubmit: ({ value }) =>
      presentar.mutate(value, { onSuccess: () => onHecho(evaluaciones.data?.find((x) => x.id === value.evaluacionId)?.evaluado ?? "") }),
  })
  const cambios = useStore(form.store, (s) => s.values.evaluacionId !== 0 || s.values.causal !== "" || s.values.soportes.length > 0)
  const intentos = useStore(form.store, (s) => s.submissionAttempts)
  const cerrar = () => !presentar.isPending && onClose()

  return (
    <Dialog open onOpenChange={(o) => !o && cerrar()}>
      <DialogContent showCloseButton={false} className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Presentar impedimento</DialogTitle>
          <DialogDescription>
            La evaluación quedará con la marca «Con solicitud sobre el evaluador»: la valoración final y la notificación se registran cuando el superior
            jerárquico decida.
          </DialogDescription>
        </DialogHeader>
        {presentar.error ? <ErrorNoticeBanner error={presentar.error} /> : null}
        {evaluaciones.error ? <ErrorNoticeBanner error={evaluaciones.error} /> : null}
        <form
          id="desempeno-impedimento"
          noValidate
          className="flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault()
            void form.handleSubmit()
          }}
        >
          <div className="grid gap-x-4 gap-y-5 sm:grid-cols-[2fr_1fr]">
            <form.AppField name="evaluacionId">
              {(f) => (
                <f.SelectField
                  label="Evaluación"
                  required
                  emptyValue={0}
                  disabled={presentar.isPending}
                  placeholder={evaluaciones.isPending ? "Cargando…" : "Seleccione"}
                  options={(evaluaciones.data ?? []).map((x) => ({ value: x.id, label: `${x.evaluado} · ${tipos.etiqueta(x.tipoEvaluado)} · Ciclo ${x.ciclo}` }))}
                />
              )}
            </form.AppField>
            <CampoSoloLectura id="impedimento-tipo" label="Tipo de solicitud" valor="Impedimento" />
          </div>
          <form.AppField name="causal">
            {(f) => <f.TextareaField label="Causal y hechos" required maxLength={CAUSAL_SOLICITUD_MAX} rows={4} disabled={presentar.isPending} />}
          </form.AppField>
          <form.Field name="soportes">
            {(f) => (
              <CampoSoportes
                id="impedimento-soportes"
                label="Soportes"
                archivos={f.state.value}
                onChange={(a) => f.handleChange(a)}
                maximo={MAX_SOPORTES_SOLICITUD}
                accept={ACEPTA_SOLICITUD}
                descripcion={`Hasta ${MAX_SOPORTES_SOLICITUD} archivos de 10 MB: PDF e imágenes.`}
                error={isFieldInvalid(f, intentos) ? toFieldErrors(f.state.meta.errors)[0]?.message : undefined}
                disabled={presentar.isPending}
              />
            )}
          </form.Field>
        </form>
        <PieFormulario
          formId="desempeno-impedimento"
          cambios={cambios}
          pendiente={presentar.isPending}
          accion="Presentar impedimento"
          icono={<PersonRemoveIcon data-icon="inline-start" />}
          onClose={cerrar}
        />
      </DialogContent>
    </Dialog>
  )
}
