import { useStore } from "@tanstack/react-form"

import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { FloppyDiskIcon, GavelIcon, PaperPlaneTiltIcon, PersonRemoveIcon } from "@/components/ui/icons"
import { isFieldInvalid, toFieldErrors, useAppForm } from "@/lib/forms"

import { useObservarSeguimientoEvaluado } from "@/features/evaluacion-desempeno/api/mutations/evaluaciones"
import {
  usePresentarRecurso,
  usePresentarRecusacion,
  useSolicitarEvaluacion,
  type RecursoValores,
} from "@/features/evaluacion-desempeno/api/mutations/mi-evaluacion"
import { observacionesEvaluadoFormSchema, recursoFormSchema, recusacionFormSchema } from "@/features/evaluacion-desempeno/api/schema"
import type { MiEvaluacion, Seguimiento, TipoRecurso } from "@/features/evaluacion-desempeno/api/types"
import { CampoSoloLectura, CampoSoportes } from "@/features/evaluacion-desempeno/components/campos"
import { PieFormulario } from "@/features/evaluacion-desempeno/components/ciclos/dialogos-ciclo"
import { DialogoConfirmar } from "@/features/evaluacion-desempeno/components/dialogo-confirmar"
import { useLista } from "@/features/evaluacion-desempeno/hooks/use-lista"
import { OBSERVACIONES_EVALUADO_MAX } from "@/features/evaluacion-desempeno/lib/ficha"
import { fecha } from "@/features/evaluacion-desempeno/lib/formato"
import {
  CAUSAL_SOLICITUD_MAX,
  DIAS_RESOLVER_RECURSO,
  MAX_SOPORTES_RECURSO,
  MAX_SOPORTES_SOLICITUD,
  MOTIVOS_RECURSO_MAX,
} from "@/features/evaluacion-desempeno/lib/mi-evaluacion"

const ACEPTA_RECURSO = ".pdf,.jpg,.jpeg,.png,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.odt,.ods,.odp"
const ACEPTA_SOLICITUD = ".pdf,.jpg,.jpeg,.png"

/**
 * Presentar recurso (D.6.MIE.3): reposición o apelación (la apelación solo procede con la evaluación notificada; el
 * back manda en `tiposRecurso` los que proceden), motivos hasta 3000 y hasta 5 soportes de 10 MB. Al presentarlo, la
 * evaluación pasa a En recurso.
 */
export function DialogPresentarRecurso({ mi, onClose, onHecho }: { mi: MiEvaluacion; onClose: () => void; onHecho: (plazo: string) => void }) {
  const tipos = useLista("ED_TIPO_RECURSO")
  const presentar = usePresentarRecurso()
  // Va elegido el primero que procede (Reposición, como D.6.MIE.3); el valor por defecto no cuenta como cambio.
  const inicial: RecursoValores = { tipo: mi.tiposRecurso[0] ?? "", motivos: "", soportes: [] }
  const form = useAppForm({
    defaultValues: inicial,
    validators: { onSubmit: recursoFormSchema },
    onSubmit: ({ value }) => presentar.mutate(value, { onSuccess: (r) => onHecho(r.plazo) }),
  })
  const cambios = useStore(form.store, (s) => s.values.tipo !== inicial.tipo || s.values.motivos !== "" || s.values.soportes.length > 0)
  const tipo = useStore(form.store, (s) => s.values.tipo)
  const dias = mi.diasResolverRecursos ?? DIAS_RESOLVER_RECURSO
  const intentos = useStore(form.store, (s) => s.submissionAttempts)
  const cerrar = () => !presentar.isPending && onClose()
  const opciones = tipos.opciones.filter((o) => mi.tiposRecurso.includes(o.value as TipoRecurso))

  return (
    <Dialog open onOpenChange={(o) => !o && cerrar()}>
      <DialogContent showCloseButton={false} className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{tipo ? `Presentar ${tipos.etiqueta(tipo).toLowerCase()}` : "Presentar recurso"}</DialogTitle>
          <DialogDescription>
            Se resolverá en <strong>{dias} días hábiles</strong> desde su presentación.
          </DialogDescription>
        </DialogHeader>
        {presentar.error ? <ErrorNoticeBanner error={presentar.error} /> : null}
        <form
          id="desempeno-recurso"
          noValidate
          className="flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault()
            void form.handleSubmit()
          }}
        >
          <div className="sm:w-1/2">
            <form.AppField name="tipo">
              {(f) => <f.SelectField label="Tipo de recurso" required options={opciones} placeholder={tipos.cargando ? "Cargando…" : "Seleccione"} />}
            </form.AppField>
          </div>
          <form.AppField name="motivos">{(f) => <f.TextareaField label="Motivos" required maxLength={MOTIVOS_RECURSO_MAX} rows={4} />}</form.AppField>
          <form.Field name="soportes">
            {(f) => (
              <CampoSoportes
                id="recurso-soportes"
                label="Soportes"
                archivos={f.state.value}
                onChange={(a) => f.handleChange(a)}
                maximo={MAX_SOPORTES_RECURSO}
                accept={ACEPTA_RECURSO}
                descripcion={`Hasta ${MAX_SOPORTES_RECURSO} archivos de 10 MB: PDF, imágenes y documentos de oficina.`}
                error={isFieldInvalid(f, intentos) ? toFieldErrors(f.state.meta.errors)[0]?.message : undefined}
                disabled={presentar.isPending}
              />
            )}
          </form.Field>
        </form>
        <PieFormulario
          formId="desempeno-recurso"
          cambios={cambios}
          pendiente={presentar.isPending}
          accion="Presentar recurso"
          icono={<GavelIcon data-icon="inline-start" />}
          onClose={cerrar}
        />
      </DialogContent>
    </Dialog>
  )
}

/**
 * Presentar solicitud sobre el evaluador (D.6.MIE.4): la recusación del evaluado (el tipo va fijo, en solo lectura),
 * con la causal y los hechos (hasta 1000) y hasta 3 soportes de PDF e imágenes. Marca la evaluación «Con solicitud
 * sobre el evaluador» hasta que se decida (fase 5).
 */
export function DialogRecusar({ onClose, onHecho }: { onClose: () => void; onHecho: () => void }) {
  const presentar = usePresentarRecusacion()
  const form = useAppForm({
    defaultValues: { causal: "", soportes: [] as File[] },
    validators: { onSubmit: recusacionFormSchema },
    onSubmit: ({ value }) => presentar.mutate(value, { onSuccess: onHecho }),
  })
  const cambios = useStore(form.store, (s) => s.values.causal !== "" || s.values.soportes.length > 0)
  const intentos = useStore(form.store, (s) => s.submissionAttempts)
  const cerrar = () => !presentar.isPending && onClose()

  return (
    <Dialog open onOpenChange={(o) => !o && cerrar()}>
      <DialogContent showCloseButton={false} className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Presentar solicitud sobre el evaluador</DialogTitle>
          <DialogDescription>
            Su evaluación quedará con la marca «Con solicitud sobre el evaluador»: la valoración final y la notificación se registran cuando el superior
            jerárquico decida.
          </DialogDescription>
        </DialogHeader>
        {presentar.error ? <ErrorNoticeBanner error={presentar.error} /> : null}
        <form
          id="desempeno-recusacion"
          noValidate
          className="flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault()
            void form.handleSubmit()
          }}
        >
          <div className="sm:w-1/2">
            <CampoSoloLectura id="recusacion-tipo" label="Tipo de solicitud" valor="Recusación" />
          </div>
          <form.AppField name="causal">{(f) => <f.TextareaField label="Causal y hechos" required maxLength={CAUSAL_SOLICITUD_MAX} rows={4} />}</form.AppField>
          <form.Field name="soportes">
            {(f) => (
              <CampoSoportes
                id="recusacion-soportes"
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
          formId="desempeno-recusacion"
          cambios={cambios}
          pendiente={presentar.isPending}
          accion="Presentar solicitud"
          icono={<PersonRemoveIcon data-icon="inline-start" />}
          onClose={cerrar}
        />
      </DialogContent>
    </Dialog>
  )
}

/**
 * Solicitar la evaluación (D.6.MIE.5; art. 12): venció la etapa de valoración sin que se hiciera. No pide campos (la
 * pantalla solo tiene el botón); avisa al evaluador y al superior jerárquico.
 */
export function DialogSolicitarEvaluacion({ mi, onClose, onHecho }: { mi: MiEvaluacion; onClose: () => void; onHecho: (avisados: string[]) => void }) {
  const solicitar = useSolicitarEvaluacion()
  return (
    <DialogoConfirmar
      titulo="Solicitar la evaluación"
      accion="Solicitar la evaluación"
      icono={<PaperPlaneTiltIcon data-icon="inline-start" />}
      pendiente={solicitar.isPending}
      error={solicitar.error}
      onConfirmar={() => solicitar.mutate(undefined, { onSuccess: (r) => onHecho(r.avisados) })}
      onClose={onClose}
    >
      <p>Venció la etapa de Valoración final sin que se haya hecho.</p>
      <p>
        Se avisará a <strong>{mi.ficha.evaluador?.nombre ?? "su evaluador"}</strong> y al superior jerárquico para que realicen su evaluación.
      </p>
    </DialogoConfirmar>
  )
}

/**
 * Registrar observaciones del evaluado sobre un seguimiento (D.6.MIE.12): hasta 1000, una vez, mientras la etapa siga
 * abierta («Disponible hasta» su cierre). El seguimiento y la fecha van en solo lectura.
 */
export function DialogObservacionesEvaluado({ seguimiento, onClose, onHecho }: { seguimiento: Seguimiento; onClose: () => void; onHecho: () => void }) {
  const guardar = useObservarSeguimientoEvaluado()
  const form = useAppForm({
    defaultValues: { observaciones: "" },
    validators: { onSubmit: observacionesEvaluadoFormSchema },
    onSubmit: ({ value }) => guardar.mutate({ id: seguimiento.id, observaciones: value.observaciones }, { onSuccess: onHecho }),
  })
  const cambios = useStore(form.store, (s) => s.values.observaciones !== "")
  const cerrar = () => !guardar.isPending && onClose()

  return (
    <Dialog open onOpenChange={(o) => !o && cerrar()}>
      <DialogContent showCloseButton={false} className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Registrar observaciones</DialogTitle>
          <DialogDescription>Las observaciones se registran una vez y no se modifican.</DialogDescription>
        </DialogHeader>
        {guardar.error ? <ErrorNoticeBanner error={guardar.error} /> : null}
        <form
          id="desempeno-observaciones-evaluado"
          noValidate
          className="flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault()
            void form.handleSubmit()
          }}
        >
          <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
            <CampoSoloLectura id="obs-seguimiento" label="Seguimiento" valor={`${seguimiento.etapa} · ${fecha(seguimiento.fecha)}`} />
            <CampoSoloLectura id="obs-hasta" label="Disponible hasta" valor={fecha(seguimiento.observacionesEvaluadoHasta)} />
          </div>
          <form.AppField name="observaciones">
            {(f) => <f.TextareaField label="Observaciones del evaluado" required maxLength={OBSERVACIONES_EVALUADO_MAX} rows={4} />}
          </form.AppField>
        </form>
        <PieFormulario
          formId="desempeno-observaciones-evaluado"
          cambios={cambios}
          pendiente={guardar.isPending}
          accion="Guardar observaciones"
          icono={<FloppyDiskIcon data-icon="inline-start" />}
          onClose={cerrar}
        />
      </DialogContent>
    </Dialog>
  )
}
