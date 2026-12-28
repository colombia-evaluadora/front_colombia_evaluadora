import { useState } from "react"
import { useStore } from "@tanstack/react-form"
import { startOfToday } from "date-fns"

import { FichaDatos, type DatoFicha } from "@/components/ficha-datos"
import { MarcoOpciones } from "@/components/marco-opciones"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { useNotify } from "@/components/notice/notice-context"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { CheckIcon, PaperPlaneTiltIcon } from "@/components/ui/icons"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { getErrorMessage } from "@/lib/api-client"
import { isFieldInvalid, toFieldErrors, useAppForm } from "@/lib/forms"

import { useRegistrarAsistencia, type NotificarValores } from "@/features/evaluacion-desempeno/api/mutations/valoracion"
import { useDesfijacionQuery, useNotificacionQuery } from "@/features/evaluacion-desempeno/api/query/use-valoracion-query"
import { notificarFormSchema } from "@/features/evaluacion-desempeno/api/schema"
import type { FichaEvaluacion, NotificacionEvaluacion, NotificacionRegistrada, TipoNotificacion } from "@/features/evaluacion-desempeno/api/types"
import { CampoSoloLectura } from "@/features/evaluacion-desempeno/components/campos"
import { AvisoPestana, BotonConMotivo } from "@/features/evaluacion-desempeno/components/ficha/barra-pestana"
import { BotonPdf } from "@/features/evaluacion-desempeno/components/ficha/boton-pdf"
import { CampoProtocoloFirmado, DialogNotificar } from "@/features/evaluacion-desempeno/components/ficha/dialogos-notificacion"
import type { PestanaFichaProps } from "@/features/evaluacion-desempeno/components/ficha/mapa-pestanas"
import { useLista } from "@/features/evaluacion-desempeno/hooks/use-lista"
import { fecha, fechaHora } from "@/features/evaluacion-desempeno/lib/formato"
import { ayudaAsistio } from "@/features/evaluacion-desempeno/lib/notificacion"
import { LUGAR_MAX } from "@/features/evaluacion-desempeno/lib/valoracion"

/**
 * Notificación y recursos (D.2.FIC.7, 7a, 7b y 16 a 16b; informe, Sección 13). El evaluador elige el tipo y notifica
 * después de registrar la valoración final: en persona (con citación; pasa a Notificada al registrar que asistió),
 * electrónica (solo si el evaluado la autorizó; al abrir el enlace) o por edicto (al desfijarlo; la desfijación la
 * calcula el back en días hábiles). El superior jerárquico la consulta desde Notificada. Ningún aviso, correo ni
 * edicto lleva calificaciones (Regla 3). Los recursos los agrega la fase 5.
 */
export function NotificacionTab({ ficha }: PestanaFichaProps) {
  const q = useNotificacionQuery(ficha.id)
  if (q.isError) return <ErrorNoticeBanner error={q.error} />
  if (!q.data) return <Skeleton className="h-64 w-full" />
  return q.data.puedeNotificar ? (
    // Se vuelve a montar cuando cambia lo registrado.
    <FormNotificar key={JSON.stringify(q.data.registrada)} ficha={ficha} n={q.data} />
  ) : (
    <NotificacionLectura ficha={ficha} n={q.data} />
  )
}

/** Qué pasa con lo registrado: la citación, el edicto o el correo, o la fecha de notificación y el plazo de recursos. */
function resumen(n: NotificacionEvaluacion): string | null {
  if (n.notificadaEl) return `Notificada el ${fecha(n.notificadaEl)}. Plazo para interponer recursos hasta el ${fecha(n.recursoHasta)}.`
  const r = n.registrada
  if (!r) return null
  if (r.tipo === "PERSONAL") {
    if (r.asistio === false) return `No asistió a la citación del ${fechaHora(r.fechaHora)}: puede notificar por edicto.`
    return `Citación registrada para el ${fechaHora(r.fechaHora)} en ${r.lugar}. Pasa a Notificada al registrar que asistió.`
  }
  if (r.tipo === "EDICTO") return `Edicto fijado el ${fecha(r.fijacion)}. Pasa a Notificada el ${fecha(r.desfijacion)}, al desfijarlo.`
  return `Correo enviado el ${fechaHora(r.enviadaEl)} a ${r.correo}. Pasa a Notificada cuando el evaluado abra el enlace (en ${n.diasAbrirElectronica} días hábiles).`
}

function datosRegistrada(r: NotificacionRegistrada, etiquetaTipo: (c: string) => string): DatoFicha[] {
  const base = [{ etiqueta: "Tipo de notificación", valor: etiquetaTipo(r.tipo) }]
  if (r.tipo === "PERSONAL") {
    return [
      ...base,
      { etiqueta: "Fecha y hora de la citación", valor: fechaHora(r.fechaHora) },
      { etiqueta: "Lugar", valor: r.lugar ?? "—" },
      { etiqueta: "Asistió", valor: r.asistio == null ? "—" : r.asistio ? "Sí" : "No" },
    ]
  }
  if (r.tipo === "EDICTO") {
    return [...base, { etiqueta: "Fecha de fijación del edicto", valor: fecha(r.fijacion) }, { etiqueta: "Fecha de desfijación del edicto", valor: fecha(r.desfijacion) }]
  }
  return [...base, { etiqueta: "Enviada", valor: fechaHora(r.enviadaEl) }, { etiqueta: "Correo de envío", valor: r.correo ?? "—" }]
}

/** Botón del documento según el tipo: «Edicto (PDF)» por edicto; si no, «Protocolo (PDF)» a quien puede verlo. */
function BotonDocumento({ ficha, tipo, fijacion }: { ficha: FichaEvaluacion; tipo: TipoNotificacion | "" | undefined; fijacion: string | null }) {
  if (tipo === "EDICTO") {
    return (
      <BotonPdf clave="ed-edicto" filtros={{ FK_EVALUACION: ficha.id, FIJACION: fijacion }}>
        Edicto (PDF)
      </BotonPdf>
    )
  }
  if (!ficha.puede.descargarProtocolo || tipo === "ELECTRONICA") return null
  return (
    <BotonPdf clave="ed-protocolo" filtros={{ FK_EVALUACION: ficha.id }}>
      Protocolo (PDF)
    </BotonPdf>
  )
}

/** Solo lectura: ya notificada, bloqueada por una solicitud, o la consulta del superior jerárquico. */
function NotificacionLectura({ ficha, n }: { ficha: FichaEvaluacion; n: NotificacionEvaluacion }) {
  const tipos = useLista("ED_TIPO_NOTIFICACION")
  const texto = resumen(n)
  const r = n.registrada
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-end gap-2">
        <BotonDocumento ficha={ficha} tipo={r?.tipo === "EDICTO" ? "EDICTO" : "PERSONAL"} fijacion={r?.fijacion ?? null} />
      </div>
      {ficha.funcion === "EVALUADOR" && n.motivoNoNotifica && !n.notificadaEl ? <AvisoPestana color="warning">{n.motivoNoNotifica}</AvisoPestana> : null}
      {texto ? <AvisoPestana>{texto}</AvisoPestana> : null}
      {r ? <FichaDatos datos={datosRegistrada(r, tipos.etiqueta)} /> : <p className="text-sm text-muted-foreground">Aún no hay una notificación registrada.</p>}
      {n.puedeCargarProtocolo || n.protocoloFirmado ? (
        <div className="grid gap-4 md:grid-cols-3">
          <CampoProtocoloFirmado evaluacionId={ficha.id} actual={n.protocoloFirmado?.nombre ?? null} puedeCargar={n.puedeCargarProtocolo} />
        </div>
      ) : null}
    </div>
  )
}

const DIAS_HABILES = [1, 2, 3, 4, 5]

interface ValoresNotificar {
  tipo: TipoNotificacion | ""
  fechaHora: string
  lugar: string
  fijacion: string
}

const valoresDe = (r: NotificacionRegistrada | null): ValoresNotificar => ({
  tipo: r?.tipo ?? "PERSONAL",
  fechaHora: r?.fechaHora ?? "",
  lugar: r?.lugar ?? "",
  fijacion: r?.fijacion ?? "",
})

/** El evaluador notifica (D.2.FIC.7, 7a y 7b). */
function FormNotificar({ ficha, n }: { ficha: FichaEvaluacion; n: NotificacionEvaluacion }) {
  const { notify } = useNotify()
  const [confirmar, setConfirmar] = useState<NotificarValores | null>(null)
  const inicial = valoresDe(n.registrada)
  const form = useAppForm({
    defaultValues: inicial,
    validators: { onSubmit: notificarFormSchema },
    onSubmit: ({ value }) => setConfirmar(value as NotificarValores),
  })
  const valores = useStore(form.store, (s) => s.values)
  const intentos = useStore(form.store, (s) => s.submissionAttempts)
  const cambios = JSON.stringify(valores) !== JSON.stringify(inicial)
  // Sin cambios: con algo registrado es la misma notificación; sin nada, aún no se eligió ni se escribió nada.
  const desfijacion = useDesfijacionQuery(ficha.id, valores.tipo === "EDICTO" ? valores.fijacion : "")
  const r = n.registrada
  const texto = resumen(n)

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-end gap-2">
        <BotonDocumento ficha={ficha} tipo={valores.tipo} fijacion={valores.fijacion || null} />
        <BotonConMotivo
          icono={<PaperPlaneTiltIcon data-icon="inline-start" />}
          disabled={!cambios}
          motivo={r ? "Esta notificación ya está registrada: cambie el tipo o los datos para notificar de nuevo." : "Elija el tipo de notificación y complete sus datos."}
          onClick={() => void form.handleSubmit()}
        >
          Notificar
        </BotonConMotivo>
      </div>
      {texto ? <AvisoPestana>{texto}</AvisoPestana> : null}
      <form
        id="desempeno-notificacion"
        noValidate
        className="flex flex-col gap-5"
        onSubmit={(e) => {
          e.preventDefault()
          void form.handleSubmit()
        }}
      >
        <form.Field name="tipo">
          {(f) => (
            <MarcoOpciones
              id="notificacion-tipo"
              label="Tipo de notificación"
              required
              className="md:max-w-[calc((100%-2rem)/3*2+1rem)]"
              error={isFieldInvalid(f, intentos) ? toFieldErrors(f.state.meta.errors)[0]?.message : undefined}
              descripcion={n.electronicaAutorizada ? undefined : "Electrónica: el evaluado no autorizó la notificación electrónica."}
            >
              <RadioGroup
                aria-labelledby="notificacion-tipo-label"
                className="flex flex-wrap gap-x-6 gap-y-2"
                value={f.state.value}
                onValueChange={(v) => f.handleChange(v as TipoNotificacion)}
              >
                <label className="flex items-center gap-2 text-sm">
                  <RadioGroupItem value="PERSONAL" />
                  Personal
                </label>
                <label className="flex items-center gap-2 text-sm data-disabled:opacity-50" data-disabled={n.electronicaAutorizada ? undefined : ""}>
                  <RadioGroupItem value="ELECTRONICA" disabled={!n.electronicaAutorizada} />
                  Electrónica
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <RadioGroupItem value="EDICTO" />
                  Por edicto
                </label>
              </RadioGroup>
            </MarcoOpciones>
          )}
        </form.Field>

        <div className="grid items-start gap-x-4 gap-y-5 md:grid-cols-3">
          {valores.tipo === "PERSONAL" ? (
            <>
              <form.AppField name="fechaHora">{(f) => <f.DateField label="Fecha y hora de la citación" required mode="datetime" minDate={startOfToday()} enabledDaysOfWeek={DIAS_HABILES} />}</form.AppField>
              <form.AppField name="lugar">{(f) => <f.TextField label="Lugar" required maxLength={LUGAR_MAX} />}</form.AppField>
              <CampoAsistio n={n} vigente={r?.tipo === "PERSONAL" && valores.fechaHora === r.fechaHora && valores.lugar === r.lugar} />
            </>
          ) : null}
          {valores.tipo === "EDICTO" ? (
            <>
              <form.AppField name="fijacion">{(f) => <f.DateField label="Fecha de fijación del edicto" required />}</form.AppField>
              <CampoSoloLectura
                id="notificacion-desfijacion"
                label="Fecha de desfijación del edicto"
                valor={desfijacion.data ? fecha(desfijacion.data) : null}
                descripcion={`Se calcula: ${n.diasFijacionEdicto} días hábiles desde la fijación.`}
              />
            </>
          ) : null}
          {valores.tipo === "ELECTRONICA" ? (
            <>
              <MarcoOpciones id="notificacion-autorizacion" label="Autorización del evaluado">
                <Badge variant="soft" color="success">
                  Autorizada
                </Badge>
                <span className="tabular-nums">{fechaHora(n.autorizadaEl)}</span>
              </MarcoOpciones>
              <CampoSoloLectura id="notificacion-correo" label="Correo de envío" valor={n.correo} />
            </>
          ) : null}
          <div className={valores.tipo === "PERSONAL" ? "md:col-start-1" : undefined}>
            <CampoProtocoloFirmado evaluacionId={ficha.id} actual={n.protocoloFirmado?.nombre ?? null} puedeCargar={n.puedeCargarProtocolo} />
          </div>
        </div>
        <p className="text-xs text-muted-foreground">Los campos marcados con * son obligatorios</p>
      </form>
      {confirmar ? (
        <DialogNotificar
          evaluacionId={ficha.id}
          evaluado={ficha.evaluado.nombre}
          valores={confirmar}
          notificacion={n}
          desfijacion={desfijacion.data ?? null}
          onClose={() => setConfirmar(null)}
          onHecho={(aviso) => {
            setConfirmar(null)
            notify(aviso, { variant: "success" })
          }}
        />
      ) : null}
    </div>
  )
}

/**
 * «Asistió» (D.2.FIC.7): se registra después de la fecha de la citación ya registrada. «Sí» deja la evaluación
 * Notificada; «No» la deja Valorada para notificar por edicto.
 */
function CampoAsistio({ n, vigente }: { n: NotificacionEvaluacion; vigente: boolean }) {
  const { notify } = useNotify()
  const registrar = useRegistrarAsistencia()
  const form = useAppForm({ defaultValues: { asistio: "" as "" | "S" | "N" } })
  const asistio = useStore(form.store, (s) => s.values.asistio)
  const habilitado = vigente && n.puedeRegistrarAsistencia
  return (
    <div className="flex items-start gap-2">
      <form.AppField name="asistio">
        {(f) => (
          <f.SelectField
            className="min-w-0 flex-1"
            label="Asistió"
            placeholder="—"
            disabled={!habilitado || registrar.isPending}
            options={[
              { value: "S", label: "Sí" },
              { value: "N", label: "No" },
            ]}
            description={ayudaAsistio(n, vigente)}
          />
        )}
      </form.AppField>
      {habilitado ? (
        <Button
          type="button"
          size="sm"
          className="mt-0 shrink-0"
          disabled={!asistio || registrar.isPending}
          onClick={() =>
            registrar.mutate(
              { notificacionId: n.registrada!.id, asistio: asistio === "S" },
              {
                onSuccess: () =>
                  notify(
                    asistio === "S"
                      ? "Asistencia registrada: la evaluación quedó Notificada."
                      : "Se registró que no asistió a la citación. Puede notificar por edicto.",
                    { variant: "success" },
                  ),
                onError: (e) => notify(getErrorMessage(e), { variant: "error" }),
              },
            )
          }
        >
          {registrar.isPending ? <Spinner data-icon="inline-start" /> : <CheckIcon data-icon="inline-start" />}
          Registrar
        </Button>
      ) : null}
    </div>
  )
}
