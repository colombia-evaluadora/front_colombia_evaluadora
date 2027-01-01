import { useEffect, useState } from "react"
import { useStore } from "@tanstack/react-form"

import { CampoArchivo } from "@/components/campo-archivo"
import { FormSectionHeading } from "@/components/form-section-heading"
import { MarcoOpciones } from "@/components/marco-opciones"
import { useNotify } from "@/components/notice/notice-context"
import { Button } from "@/components/ui/button"
import { CheckIcon, SpinnerIcon, XIcon } from "@/components/ui/icons"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Switch } from "@/components/ui/switch"
import { getErrorMessage } from "@/lib/api-client"
import { isFieldInvalid, useAppForm } from "@/lib/forms"

import { Aviso } from "@/features/coverage/inscripcion-reservas/components/reserva-ui"
import { useGuardarPrematricula } from "@/features/portal/prematricula/api/mutations/acciones-prematricula"
import {
  DOCUMENTO_HERMANO_PATTERN,
  useCatalogoQuery,
  useDestinosQuery,
  useUbicacionesDestinoQuery,
  useVerificarHermanoQuery,
} from "@/features/portal/prematricula/api/query/use-prematricula-query"
import {
  DESTINO_OTRO,
  NOMBRE_DESTINO_MAX,
  OBSERVACION_MAX,
  SOPORTE_EXTENSIONES,
  SOPORTE_MAX_MB,
  prematriculaSchema,
  toGuardarBody,
  valoresIniciales,
  type PrematriculaFormValues,
} from "@/features/portal/prematricula/api/schema"
import type { DecisionPrematricula, Prematricula } from "@/features/portal/prematricula/api/types"
import { PantallaPrematricula } from "@/features/portal/prematricula/components/pantalla-prematricula"
import { TarjetaEstudiante } from "@/features/portal/prematricula/components/tarjeta-estudiante"
import { fechaCorta } from "@/features/portal/prematricula/utils/fechas"

const FORM_ID = "prematricula-acudiente-form"

/** Lo que se compara para saber si hubo cambios (el archivo se mira aparte). */
const huella = ({ soporte: _soporte, ...v }: PrematriculaFormValues) => JSON.stringify(v)

/**
 * Formulario de la prematrícula del acudiente (W.5.PRE.1, PRE.1a, RET.1, EXC.1, EXC.2): qué hará el estudiante el
 * próximo año y, según eso, el motivo de retiro o los datos del traslado. Confirmar crea o actualiza la reserva,
 * que queda Confirmada. Con `editando` (Cambiar prematrícula), Confirmar espera un cambio y Cerrar o Cancelar vuelven.
 */
export function FormPrematricula({
  prematricula: p,
  editando,
  onCerrar,
}: {
  prematricula: Prematricula
  editando: boolean
  /** Vuelve a la vista de la prematrícula (Cambiar, o tras confirmar). */
  onCerrar: () => void
}) {
  const { notify } = useNotify()
  const guardar = useGuardarPrematricula()
  const { data: decisiones = [] } = useCatalogoQuery("DECISION_PREMATRICULA")
  const { data: motivosRetiro = [] } = useCatalogoQuery("TIPO_MOTIVO_RETIRO")
  const { data: motivosTraslado = [] } = useCatalogoQuery("MOTIVO_TRASLADO")
  const [iniciales] = useState(() => valoresIniciales(p))

  const form = useAppForm({
    defaultValues: iniciales,
    validators: { onSubmit: prematriculaSchema },
    onSubmit: async ({ value }) => {
      try {
        await guardar.mutateAsync({
          matriculaId: p.matriculaId,
          body: toGuardarBody(value, decisiones),
          soporte:
            value.decision === "SOLICITA_TRASLADO" && value.destino !== DESTINO_OTRO
              ? value.soporte
              : null,
        })
        notify("Se confirmó la prematrícula.", { variant: "success" })
        onCerrar()
      } catch (error) {
        notify(getErrorMessage(error), { variant: "error" })
      }
    },
  })

  const valores = useStore(form.store, (s) => s.values)
  const submissionAttempts = useStore(form.store, (s) => s.submissionAttempts)
  const { decision, destino, tieneHermano, documentoHermano } = valores
  const traslado = decision === "SOLICITA_TRASLADO"
  const destinoId = destino && destino !== DESTINO_OTRO ? Number(destino) : null
  const destinos = useDestinosQuery(p.matriculaId, traslado)
  const ubicaciones = useUbicacionesDestinoQuery(p.matriculaId, destinoId)
  const nombreDestino =
    destinos.data?.find((d) => d.id === destinoId)?.nombre ?? "el establecimiento de destino"

  // W.5.EXC.2: el documento del hermano se comprueba mientras se escribe; si no tiene matrícula vigente en el
  // destino, el error queda en el campo y no se puede confirmar (Regla 31). El back lo vuelve a validar.
  const documento = tieneHermano && destinoId != null ? documentoHermano.trim() : ""
  const [documentoBuscado, setDocumentoBuscado] = useState("")
  useEffect(() => {
    const timer = setTimeout(() => setDocumentoBuscado(documento), 500)
    return () => clearTimeout(timer)
  }, [documento])
  const verificacion = useVerificarHermanoQuery(
    p.matriculaId,
    destinoId,
    documentoBuscado === documento ? documento : "",
  )
  const hermanoInvalido =
    traslado && documento !== "" && documentoBuscado === documento && verificacion.data === false
      ? `El documento del hermano no corresponde a un estudiante con matrícula vigente en ${nombreDestino}.`
      : null
  useEffect(() => {
    // Sin el campo montado (no tiene hermano o aún no elige destino) no hay meta que tocar.
    if (!form.getFieldMeta("documentoHermano")) return
    form.setFieldMeta("documentoHermano", (meta) => ({
      ...meta,
      isTouched: meta.isTouched || hermanoInvalido != null,
      errorMap: { ...meta.errorMap, onServer: hermanoInvalido ?? undefined },
    }))
  }, [hermanoInvalido, form])

  const verificando =
    traslado &&
    DOCUMENTO_HERMANO_PATTERN.test(documento) &&
    (documentoBuscado !== documento || verificacion.isFetching)
  const huboCambios = huella(valores) !== huella(iniciales) || valores.soporte != null
  const pending = guardar.isPending
  const desactivado =
    pending || hermanoInvalido != null || verificando || (editando && !huboCambios)

  const acciones = (
    <>
      {editando ? (
        <Button
          type="button"
          variant="outline"
          color="neutral"
          size="sm"
          onClick={onCerrar}
          disabled={pending}
        >
          <XIcon data-icon="inline-start" />
          {huboCambios ? "Cancelar" : "Cerrar"}
        </Button>
      ) : null}
      <Button
        type="submit"
        form={FORM_ID}
        variant="fill"
        color="primary"
        size="sm"
        disabled={desactivado}
      >
        {pending ? (
          <SpinnerIcon data-icon="inline-start" className="animate-spin" />
        ) : (
          <CheckIcon data-icon="inline-start" />
        )}
        Confirmar
      </Button>
    </>
  )

  const opcionesDecision: {
    valor: DecisionPrematricula
    nombre: string
    deshabilitada?: boolean
  }[] = [
    { valor: "CONTINUA", nombre: "Continúa", deshabilitada: p.noRenovacion },
    { valor: "SOLICITA_TRASLADO", nombre: "Solicita traslado" },
    { valor: "SE_RETIRA", nombre: "Se retira" },
  ]
  const cancelada = p.reserva?.motivoLiberacion === "FAMILIA_DESISTE"

  return (
    <PantallaPrematricula acciones={acciones}>
      {p.plazo ? (
        <Aviso tono="info">Plazo para confirmar: hasta el {fechaCorta(p.plazo)}.</Aviso>
      ) : null}
      <TarjetaEstudiante prematricula={p} />
      {cancelada ? (
        <Aviso tono="info">
          Canceló la prematrícula el {fechaCorta(p.reserva?.fechaLiberacion)}. Puede volver a
          prematricular mientras la etapa de reservas esté abierta.
        </Aviso>
      ) : null}
      {p.noRenovacion ? (
        <Aviso tono="warning">
          {p.estudiante} no tiene renovación del cupo para el período siguiente por una decisión
          disciplinaria.
        </Aviso>
      ) : null}

      <form
        id={FORM_ID}
        noValidate
        className="flex flex-col gap-5"
        onSubmit={(event) => {
          event.preventDefault()
          event.stopPropagation()
          void form.handleSubmit()
        }}
      >
        <form.Field
          name="decision"
          listeners={{
            onChange: () => {
              // Lo de una decisión no viaja con otra: el motivo de retiro y el traslado se limpian.
              form.setFieldValue("motivoRetiroId", null)
            },
          }}
        >
          {(field) => (
            <MarcoOpciones
              id="prematricula-decision"
              label="¿Qué hará el próximo año?"
              required
              className="max-w-xl"
              error={
                isFieldInvalid(field, submissionAttempts)
                  ? field.state.meta.errors.map((e) => e?.message ?? String(e))[0]
                  : undefined
              }
            >
              <RadioGroup
                aria-labelledby="prematricula-decision-label"
                className="gap-2"
                value={field.state.value}
                onValueChange={(v) => field.handleChange(v as DecisionPrematricula)}
              >
                {opcionesDecision.map((o) => (
                  <label
                    key={o.valor}
                    className="flex cursor-pointer items-center gap-2 text-sm has-disabled:cursor-not-allowed has-disabled:opacity-60"
                  >
                    <RadioGroupItem value={o.valor} disabled={o.deshabilitada || pending} />
                    {o.nombre}
                  </label>
                ))}
              </RadioGroup>
            </MarcoOpciones>
          )}
        </form.Field>

        {decision === "SE_RETIRA" ? (
          <div className="max-w-xl">
            <form.AppField name="motivoRetiroId">
              {(f) => (
                <f.SelectField
                  label="Motivo de retiro"
                  required
                  options={motivosRetiro.map((m) => ({ value: m.id, label: m.nombre }))}
                  emptyValue={null}
                  description="¿Se va a otro establecimiento educativo? Elija Solicita traslado."
                />
              )}
            </form.AppField>
          </div>
        ) : null}

        {traslado ? (
          <section className="flex flex-col gap-5" aria-labelledby="prematricula-traslado">
            <FormSectionHeading
              id="prematricula-traslado"
              className="border-b border-border pb-2 text-base"
            >
              Traslado
            </FormSectionHeading>
            <div className="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-3">
              <form.AppField
                name="destino"
                listeners={{
                  onChange: () => {
                    form.setFieldValue("preferida", "")
                    form.setFieldValue("tieneHermano", false)
                    form.setFieldValue("documentoHermano", "")
                  },
                }}
              >
                {(f) => (
                  <f.SelectField
                    label="Establecimiento de destino"
                    required
                    options={[
                      ...(destinos.data ?? []).map((d) => ({
                        value: String(d.id),
                        label: d.nombre,
                      })),
                      { value: DESTINO_OTRO, label: "Otro (fuera de la plataforma)" },
                    ]}
                  />
                )}
              </form.AppField>

              {destino === DESTINO_OTRO ? (
                <div className="md:col-span-2">
                  <form.AppField name="nombreDestino">
                    {(f) => (
                      <f.TextField
                        label="Nombre del establecimiento"
                        required
                        maxLength={NOMBRE_DESTINO_MAX}
                        description="Solo se pide el nombre: el traslado sale de la plataforma."
                      />
                    )}
                  </form.AppField>
                </div>
              ) : destinoId != null ? (
                <>
                  <form.AppField name="motivoTrasladoId">
                    {(f) => (
                      <f.SelectField
                        label="Motivo del traslado"
                        required
                        options={motivosTraslado.map((m) => ({ value: m.id, label: m.nombre }))}
                        emptyValue={null}
                      />
                    )}
                  </form.AppField>
                  <form.AppField name="preferida">
                    {(f) => (
                      <f.SelectField
                        label="Jornada y sede preferidas"
                        clearable
                        options={(ubicaciones.data ?? []).map((u) => ({
                          value: `${u.sedeId}|${u.jornadaId}`,
                          label: `${u.sede} · ${u.jornada}`,
                        }))}
                      />
                    )}
                  </form.AppField>

                  <form.Field name="tieneHermano">
                    {(field) => (
                      <MarcoOpciones
                        id="prematricula-hermano"
                        label="¿Tiene hermano en el destino?"
                        required
                      >
                        <label
                          htmlFor="prematricula-hermano-switch"
                          className="flex w-fit cursor-pointer items-center gap-2 text-sm has-disabled:cursor-not-allowed has-disabled:opacity-60"
                        >
                          <Switch
                            id="prematricula-hermano-switch"
                            aria-labelledby="prematricula-hermano-label"
                            checked={field.state.value}
                            disabled={pending}
                            onCheckedChange={(checked) => {
                              field.handleChange(checked)
                              if (!checked) form.setFieldValue("documentoHermano", "")
                            }}
                          />
                          {field.state.value ? "Sí" : "No"}
                        </label>
                      </MarcoOpciones>
                    )}
                  </form.Field>
                  {tieneHermano ? (
                    <form.AppField name="documentoHermano">
                      {(f) => (
                        <f.TextField
                          label="Documento del hermano"
                          required
                          kind="documento-alfanumerico"
                          maxLength={20}
                          description={verificando ? "Comprobando el documento…" : undefined}
                        />
                      )}
                    </form.AppField>
                  ) : null}
                  <div className={tieneHermano ? "" : "md:col-span-2"}>
                    <form.AppField name="observacion">
                      {(f) => (
                        <f.TextareaField
                          kind="texto-largo"
                          label="Observación para el destino"
                          maxLength={OBSERVACION_MAX}
                          rows={2}
                        />
                      )}
                    </form.AppField>
                  </div>

                  <form.Field name="compartirSoportes">
                    {(field) => (
                      <MarcoOpciones
                        id="prematricula-compartir"
                        label="Compartir archivos de soporte"
                      >
                        <label
                          htmlFor="prematricula-compartir-switch"
                          className="flex w-fit cursor-pointer items-center gap-2 text-sm"
                        >
                          <Switch
                            id="prematricula-compartir-switch"
                            aria-labelledby="prematricula-compartir-label"
                            checked={field.state.value}
                            disabled={pending}
                            onCheckedChange={(checked) => field.handleChange(checked)}
                          />
                          {field.state.value ? "Sí" : "No"}
                        </label>
                      </MarcoOpciones>
                    )}
                  </form.Field>
                  <form.Field name="soporte">
                    {(field) => (
                      <div className="md:col-span-2">
                        <CampoArchivo
                          id="prematricula-soporte"
                          label="Soporte del traslado"
                          archivo={field.state.value}
                          onChange={(archivo) => field.handleChange(archivo)}
                          accept={SOPORTE_EXTENSIONES.join(",")}
                          maxMb={SOPORTE_MAX_MB}
                          descripcion={`Opcional. PDF, JPG o PNG · máx. ${SOPORTE_MAX_MB} MB.`}
                          error={
                            isFieldInvalid(field, submissionAttempts)
                              ? field.state.meta.errors.map((e) => e?.message ?? String(e))[0]
                              : undefined
                          }
                          disabled={pending}
                        />
                      </div>
                    )}
                  </form.Field>

                  <div className="md:col-span-3">
                    <form.AppField name="autorizaDatos">
                      {(f) => (
                        <f.CheckboxField
                          label="Autorizo el tratamiento de datos (Ley 1581 de 2012)"
                          description="Es opcional: permite que el establecimiento consulte la información. Sin ella el proceso continúa, pero solo verá lo no sensible."
                        />
                      )}
                    </form.AppField>
                  </div>
                </>
              ) : null}
            </div>
          </section>
        ) : null}

        <p className="text-xs text-muted-foreground">Los campos marcados con * son obligatorios</p>
      </form>
    </PantallaPrematricula>
  )
}
