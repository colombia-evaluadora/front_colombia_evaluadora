import { useEffect, useRef, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { useStore } from "@tanstack/react-form"
import { z } from "zod"

import { ConfirmDiscardDialog } from "@/components/confirm-discard-dialog"
import { NoticeBanner, type Notice } from "@/components/notice/notice-banner"
import { useNotify } from "@/components/notice/notice-context"
import { TituloConAyuda } from "@/components/titulo-con-ayuda"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { FloppyDiskIcon, InfoIcon, LockIcon, SpinnerIcon, XIcon } from "@/components/ui/icons"
import { Input } from "@/components/ui/input"
import { Field, FieldLabel } from "@/components/ui/field"
import { Skeleton } from "@/components/ui/skeleton"
import { getErrorMessage } from "@/lib/api-client"
import { FormDisabledProvider, useAppForm } from "@/lib/forms"
import { invalidEmail, maxLength, minLength, required } from "@/lib/forms/messages"

import { selectCategoryQueryOptions } from "@/features/establishment/academic-period/api/query/fetch-select-category"
import { useGuardedDialog } from "@/features/establishment/academic-period/hooks/use-guarded-dialog"
import {
  CORREO,
  CORREO_MAX,
  limpiarNombre,
} from "@/features/establishment/shared/person-field-rules"
import { SoportesUpload } from "@/features/gestion-estudiantil/commons/components/soportes-upload"
import { ESTADOS_VINCULO } from "@/features/establishment/institution/api/schema"
import { useGuardarVinculo } from "@/features/establishment/institution/api/mutations/vinculos"
import {
  usePersonaVinculoQuery,
  useTiposVinculoQuery,
  useVinculoQuery,
} from "@/features/establishment/institution/api/query/use-vinculos"
import type {
  SoporteVinculo,
  VinculoDetalle,
} from "@/features/establishment/institution/api/types/vinculo"
import { SoportesVinculo } from "@/features/establishment/institution/components/vinculos/soportes-vinculo"
import {
  ALCANCE_MAX,
  ALCANCE_MIN,
  antecedenteTexto,
  AYUDA_ALCANCE,
  AYUDA_CONDICION,
  AYUDA_SOPORTES,
  CONDICION_MAX,
  CONDICION_MIN,
  ESTADO_VINCULO_UI,
  exigeSoporteParaVerificar,
  MOTIVO_MAX,
  SOPORTES_ACCEPT,
  SOPORTES_MAX,
} from "@/features/establishment/institution/utils/vinculos"

const FORM_ID = "form-vinculo-participacion"

const schema = z.object({
  tipoDocumento: z.number(),
  documento: z.string(),
  primerNombre: z.string(),
  segundoNombre: z.string(),
  primerApellido: z.string(),
  segundoApellido: z.string(),
  correo: z.string(),
  telefono: z.string(),
  tipoId: z.number().int().positive(required("El tipo de vínculo")),
  condicion: z
    .string()
    .trim()
    .min(CONDICION_MIN, minLength(CONDICION_MIN, "La condición acreditada"))
    .max(CONDICION_MAX, maxLength(CONDICION_MAX, "La condición acreditada")),
  alcance: z
    .string()
    .trim()
    .min(ALCANCE_MIN, minLength(ALCANCE_MIN, "El alcance"))
    .max(ALCANCE_MAX, maxLength(ALCANCE_MAX, "El alcance")),
  estado: z.enum(ESTADOS_VINCULO),
  motivo: z.string().max(MOTIVO_MAX, maxLength(MOTIVO_MAX, "El motivo")),
})
type VinculoFormValues = z.infer<typeof schema>

const VACIO: VinculoFormValues = {
  tipoDocumento: 0,
  documento: "",
  primerNombre: "",
  segundoNombre: "",
  primerApellido: "",
  segundoApellido: "",
  correo: "",
  telefono: "",
  tipoId: 0,
  condicion: "",
  alcance: "",
  estado: "PENDIENTE",
  motivo: "",
}

const ESTADO_OPTIONS = ESTADOS_VINCULO.map((value) => ({
  value,
  label: ESTADO_VINCULO_UI[value].label,
}))

export type ModoVinculo = { modo: "nuevo" } | { modo: "modificar"; id: number }

interface DialogVinculoProps {
  /** null = cerrado. */
  abierto: ModoVinculo | null
  establecimientoId: number | undefined
  onClose: () => void
}

/** «Nuevo vínculo de participación» y «Modificar vínculo de participación» (E.1.VIN.2). */
export function DialogVinculo({ abierto, establecimientoId, onClose }: DialogVinculoProps) {
  if (!abierto) return null
  if (abierto.modo === "modificar")
    return <ModificarCarga key={abierto.id} id={abierto.id} onClose={onClose} />
  return (
    <VinculoContent
      key="nuevo"
      detalle={null}
      establecimientoId={establecimientoId}
      onClose={onClose}
    />
  )
}

/** Modificar espera el detalle: el formulario lee sus valores iniciales una sola vez. */
function ModificarCarga({ id, onClose }: { id: number; onClose: () => void }) {
  const { data, isError, error } = useVinculoQuery(id)
  if (data)
    return (
      <VinculoContent detalle={data} establecimientoId={data.establecimientoId} onClose={onClose} />
    )
  return (
    <Dialog open onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Modificar vínculo de participación</DialogTitle>
        </DialogHeader>
        {isError ? (
          <NoticeBanner
            notice={{ id: 1, message: getErrorMessage(error) }}
            onClose={onClose}
            variant="error"
          />
        ) : (
          <Skeleton className="h-72 w-full" />
        )}
      </DialogContent>
    </Dialog>
  )
}

function VinculoContent({
  detalle,
  establecimientoId,
  onClose,
}: {
  detalle: VinculoDetalle | null
  establecimientoId: number | undefined
  onClose: () => void
}) {
  const esNuevo = detalle == null
  const { notify } = useNotify()
  const [notice, setNotice] = useState<Notice | null>(null)
  const guardar = useGuardarVinculo()
  const busy = guardar.isPending

  const inicial: VinculoFormValues = detalle
    ? {
        ...VACIO,
        tipoId: detalle.tipoId,
        condicion: detalle.condicion,
        alcance: detalle.alcance,
        estado: detalle.estado,
      }
    : VACIO
  const soportesIniciales = detalle?.soportes ?? []
  const [soportes, setSoportes] = useState<SoporteVinculo[]>(soportesIniciales)
  const [archivos, setArchivos] = useState<File[]>([])

  const { data: tiposDocumento = [] } = useQuery({
    ...selectCategoryQueryOptions("TIPO_DOCUMENTO"),
    select: (rows) =>
      rows.map((r) => ({
        value: r.pk_lista_valor,
        label: `${r.etiqueta || r.valor} · ${r.nombre}`,
      })),
  })
  const { data: tipos = [] } = useTiposVinculoQuery()

  // El onSubmit lee la persona encontrada del render actual, no la del primero.
  const personaRef = useRef<{ personaId: number } | null>(null)

  const form = useAppForm({
    defaultValues: inicial,
    validators: { onSubmit: schema },
    onSubmit: async ({ value }) => {
      setNotice(null)
      try {
        await guardar.mutateAsync({
          id: detalle?.id,
          establecimientoId,
          personaId: detalle?.personaId ?? personaRef.current?.personaId ?? null,
          personaNueva:
            esNuevo && !personaRef.current
              ? {
                  tipoDocumento: value.tipoDocumento,
                  documento: value.documento,
                  primerNombre: value.primerNombre,
                  segundoNombre: value.segundoNombre,
                  primerApellido: value.primerApellido,
                  segundoApellido: value.segundoApellido,
                  correo: value.correo,
                  telefono: value.telefono,
                }
              : null,
          tipoId: value.tipoId,
          condicion: value.condicion,
          alcance: value.alcance,
          estado: value.estado,
          motivo: value.motivo,
          soportesExistentes: soportes.map((s) => s.archivoId),
          archivosNuevos: archivos,
        })
        onClose()
        const volvioAPendiente =
          !esNuevo &&
          detalle.estado === "VERIFICADO" &&
          (cambioDatos(value) ||
            archivos.length > 0 ||
            soportes.length !== soportesIniciales.length)
        notify(
          esNuevo
            ? "Se registró el vínculo de participación."
            : volvioAPendiente
              ? "Se modificó el vínculo: vuelve a Pendiente hasta que se verifique de nuevo."
              : "Se modificó el vínculo de participación.",
          { variant: "success" },
        )
      } catch (error) {
        setNotice({ id: Date.now(), message: getErrorMessage(error) })
      }
    },
  })

  const valores = useStore(form.store, (s) => s.values)
  const cambioDatos = (v: VinculoFormValues) => JSON.stringify(v) !== JSON.stringify(inicial)
  const sucio =
    cambioDatos(valores) || archivos.length > 0 || soportes.length !== soportesIniciales.length

  // Persona que ya existe: se busca por tipo y número (con una pausa al escribir) y se reutiliza sin tocarla.
  const documento = valores.documento.trim()
  const [buscado, setBuscado] = useState("")
  useEffect(() => {
    const t = setTimeout(() => setBuscado(documento), 400)
    return () => clearTimeout(t)
  }, [documento])
  const consulta = usePersonaVinculoQuery({
    establecimientoId,
    tipoDocumento: valores.tipoDocumento,
    documento: buscado,
  })
  const buscando =
    esNuevo &&
    valores.tipoDocumento > 0 &&
    documento.length >= 3 &&
    (buscado !== documento || consulta.isFetching)
  const persona = esNuevo && buscado === documento && consulta.data ? consulta.data : null
  personaRef.current = persona
  // Sin persona encontrada (y ya buscada) se registran sus datos: se crea sin acceso a la plataforma.
  const personaNueva =
    esNuevo && !persona && !buscando && valores.tipoDocumento > 0 && documento.length >= 3

  const tipoValor = tipos.find((t) => t.value === valores.tipoId)?.valor
  const antecedente = detalle ? detalle.antecedente : persona?.antecedente
  const faltaSoporte =
    valores.estado === "VERIFICADO" &&
    exigeSoporteParaVerificar(tipoValor, antecedente) &&
    soportes.length + archivos.length === 0

  const { confirmDiscardOpen, onOpenChange, discardDialogProps } = useGuardedDialog({
    isSaving: busy,
    isDirty: () => sucio,
    onOpen: () => {},
    onClose,
  })

  function deshacer() {
    form.reset(inicial)
    setSoportes(soportesIniciales)
    setArchivos([])
    setNotice(null)
  }

  const requeridoSiNueva = (etiqueta: string, femenino = false) => ({
    onSubmit: ({ value }: { value: string }) =>
      esNuevo && !persona && !value.trim() ? required(etiqueta, { femenino }) : undefined,
  })

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} className="sm:max-w-2xl" inert={confirmDiscardOpen}>
        <DialogHeader>
          <DialogTitle>
            {esNuevo ? "Nuevo vínculo de participación" : "Modificar vínculo de participación"}
          </DialogTitle>
          <DialogDescription>
            Acredita que la persona puede participar en procesos de postulación y elección del
            establecimiento. No crea matrícula ni acceso académico.
          </DialogDescription>
        </DialogHeader>
        <NoticeBanner notice={notice} onClose={() => setNotice(null)} variant="error" />

        <form
          id={FORM_ID}
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            form.handleSubmit()
          }}
          className="grid max-h-[65vh] gap-x-4 gap-y-5 overflow-y-auto px-0.5 pt-2 pb-1 sm:grid-cols-2"
        >
          <FormDisabledProvider disabled={busy}>
            {esNuevo ? (
              <>
                <form.AppField
                  name="tipoDocumento"
                  validators={{
                    onSubmit: ({ value }) =>
                      value > 0 ? undefined : required("El tipo de documento"),
                  }}
                >
                  {(f) => (
                    <f.SelectField
                      label="Tipo de documento"
                      required
                      options={tiposDocumento}
                      emptyValue={0}
                    />
                  )}
                </form.AppField>
                <form.AppField
                  name="documento"
                  validators={{
                    onSubmit: ({ value }) =>
                      /^[A-Za-z0-9]{3,20}$/.test(value.trim())
                        ? undefined
                        : "El número de documento debe tener entre 3 y 20 letras o dígitos.",
                  }}
                >
                  {(f) => (
                    <f.TextField
                      label="Número de documento"
                      required
                      maxLength={20}
                      placeholder="Buscar por documento"
                      transform={(v) => v.replace(/[^A-Za-z0-9]/g, "").toUpperCase()}
                      description={buscando ? "Buscando a la persona en la plataforma…" : undefined}
                    />
                  )}
                </form.AppField>
              </>
            ) : (
              <CampoBloqueado
                id="vinculo-persona"
                label="Persona"
                valor={[
                  detalle.persona,
                  detalle.documento
                    ? `${detalle.tipoDocumento ?? ""} ${detalle.documento}`.trim()
                    : "",
                ]
                  .filter(Boolean)
                  .join(" · ")}
                className="sm:col-span-2"
              />
            )}

            {persona ? (
              <p className="flex items-start gap-2 rounded-md border border-blue-stroke bg-blue-22 px-3 py-2 text-sm text-blue sm:col-span-2">
                <InfoIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
                <span>
                  <strong>{persona.nombre}</strong> ya está en la plataforma: se usa su identidad,
                  sin crear otra. {antecedenteTexto(persona.antecedente)}.
                </span>
              </p>
            ) : null}

            {personaNueva ? (
              <>
                <p className="flex items-start gap-2 rounded-md border border-border bg-muted/40 px-3 py-2 text-sm text-muted-foreground sm:col-span-2">
                  <InfoIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
                  No hay nadie con ese documento: registre sus datos. Se crea sin acceso a la
                  plataforma; la cuenta para participar la habilita Comunicaciones al admitirla en
                  un proceso.
                </p>
                {(
                  [
                    ["primerNombre", "Primer nombre", true],
                    ["segundoNombre", "Segundo nombre", false],
                    ["primerApellido", "Primer apellido", true],
                    ["segundoApellido", "Segundo apellido", false],
                  ] as const
                ).map(([name, label, obligatorio]) => (
                  <form.AppField
                    key={name}
                    name={name}
                    validators={
                      obligatorio ? requeridoSiNueva(`El ${label.toLowerCase()}`) : undefined
                    }
                  >
                    {(f) => (
                      <f.TextField
                        label={label}
                        required={obligatorio}
                        maxLength={40}
                        transform={(v) => limpiarNombre(v).slice(0, 40)}
                      />
                    )}
                  </form.AppField>
                ))}
                <form.AppField
                  name="correo"
                  validators={{
                    onSubmit: ({ value }) =>
                      value.trim() && !CORREO.test(value.trim()) ? invalidEmail() : undefined,
                  }}
                >
                  {(f) => (
                    <f.TextField kind="correo" label="Correo electrónico" type="email" maxLength={CORREO_MAX} />
                  )}
                </form.AppField>
                <form.AppField name="telefono">
                  {(f) => (
                    <f.TextField
                      label="Teléfono"
                      maxLength={15}
                      transform={(v) => v.replace(/[^\d+]/g, "").slice(0, 15)}
                    />
                  )}
                </form.AppField>
              </>
            ) : null}

            <form.AppField name="tipoId">
              {(f) => (
                <f.SelectField
                  label="Tipo de vínculo"
                  required
                  emptyValue={0}
                  options={tipos.map((t) => ({ value: t.value, label: t.label }))}
                />
              )}
            </form.AppField>
            {esNuevo ? (
              <form.AppField
                name="estado"
                validators={{
                  onSubmit: () =>
                    faltaSoporte
                      ? "Para verificar adjunte al menos un soporte: solo el exalumno con matrícula histórica no lo necesita."
                      : undefined,
                }}
              >
                {(f) => (
                  <f.SelectField label="Estado de verificación" required options={ESTADO_OPTIONS} />
                )}
              </form.AppField>
            ) : (
              <CampoBloqueado
                id="vinculo-estado"
                label="Estado de verificación"
                valor={ESTADO_VINCULO_UI[detalle.estado].label}
                ayuda={
                  detalle.estado === "VERIFICADO"
                    ? "Se cambia con Verificar o Rechazar. Si modifica los datos o los soportes, vuelve a Pendiente."
                    : "Se cambia con Verificar o Rechazar."
                }
              />
            )}

            <div className="sm:col-span-2">
              <form.AppField name="condicion">
                {(f) => (
                  <f.TextareaField kind="texto-largo"
                    label={<TituloConAyuda titulo="Condición acreditada" ayuda={AYUDA_CONDICION} />}
                    required
                    rows={2}
                    maxLength={CONDICION_MAX}
                    placeholder="Ej. Egresado 2019"
                  />
                )}
              </form.AppField>
            </div>
            <div className="sm:col-span-2">
              <form.AppField name="alcance">
                {(f) => (
                  <f.TextField
                    label={
                      <TituloConAyuda titulo="Alcance de la validación" ayuda={AYUDA_ALCANCE} />
                    }
                    required
                    maxLength={ALCANCE_MAX}
                    showCounter
                    placeholder="Ej. Procesos de representación 2027"
                  />
                )}
              </form.AppField>
            </div>

            {esNuevo && valores.estado === "RECHAZADO" ? (
              <div className="sm:col-span-2">
                <form.AppField name="motivo">
                  {(f) => (
                    <f.TextareaField kind="texto-largo"
                      label="Motivo del rechazo"
                      rows={2}
                      maxLength={MOTIVO_MAX}
                      placeholder="Opcional"
                    />
                  )}
                </form.AppField>
              </div>
            ) : null}

            <div className="flex flex-col gap-3 sm:col-span-2">
              {soportes.length > 0 ? (
                <SoportesVinculo
                  soportes={soportes}
                  disabled={busy}
                  onQuitar={(id) =>
                    setSoportes((actuales) => actuales.filter((s) => s.archivoId !== id))
                  }
                  onError={(mensaje) => setNotice({ id: Date.now(), message: mensaje })}
                />
              ) : null}
              {soportes.length < SOPORTES_MAX ? (
                <SoportesUpload
                  label="Soportes"
                  archivos={archivos}
                  onChange={setArchivos}
                  max={SOPORTES_MAX - soportes.length}
                  accept={SOPORTES_ACCEPT}
                  ayuda={AYUDA_SOPORTES}
                  disabled={busy}
                />
              ) : null}
              {antecedente && tipoValor === "EXALUMNO" ? (
                <p className="text-xs text-muted-foreground">
                  Matrícula histórica: {antecedenteTexto(antecedente)}. Sirve de antecedente:
                  verificar no exige soporte.
                </p>
              ) : null}
            </div>
          </FormDisabledProvider>
        </form>

        <DialogFooter className="sm:items-center">
          <p className="text-xs text-muted-foreground sm:mr-auto">
            Los campos marcados con * son obligatorios
          </p>
          {/* Sin cambios: Cerrar y Guardar deshabilitado; con cambios, Cancelar vuelve a como se abrió. */}
          <Button
            size="sm"
            type="button"
            variant="outline"
            color="neutral"
            disabled={busy}
            onClick={sucio ? deshacer : onClose}
          >
            <XIcon data-icon="inline-start" />
            {sucio ? "Cancelar" : "Cerrar"}
          </Button>
          <Button
            size="sm"
            type="submit"
            color="primary"
            form={FORM_ID}
            disabled={busy || !sucio}
            aria-busy={busy}
          >
            {busy ? (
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

/** Campo de solo lectura con candado (CLAUDE.md §13). */
function CampoBloqueado({
  id,
  label,
  valor,
  ayuda,
  className,
}: {
  id: string
  label: string
  valor: string
  ayuda?: string
  className?: string
}) {
  return (
    <Field orientation="vertical" variant="outlined" className={className}>
      <FieldLabel htmlFor={id}>
        {ayuda ? <TituloConAyuda titulo={label} ayuda={ayuda} /> : label}
      </FieldLabel>
      <div className="relative">
        <Input id={id} readOnly disabled value={valor} />
        <LockIcon
          aria-hidden
          className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
        />
      </div>
    </Field>
  )
}
