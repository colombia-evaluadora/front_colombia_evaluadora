import { useEffect, useState } from "react"
import { useNavigate } from "@tanstack/react-router"
import { useStore } from "@tanstack/react-form"

import { ConfirmDiscardDialog } from "@/components/confirm-discard-dialog"
import { MarcoOpciones } from "@/components/marco-opciones"
import { NoticeBanner, type Notice } from "@/components/notice/notice-banner"
import { NoticeProvider, queueNotice } from "@/components/notice/notice-context"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  TableScreen,
  TableScreenBody,
  TableScreenFooter,
  TableScreenHeader,
  TableScreenTitle,
} from "@/components/layout/table-screen"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { CheckIcon, FloppyDiskIcon, InfoIcon, PencilIcon, ProhibitIcon, SpinnerIcon, XIcon } from "@/components/ui/icons"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { paths } from "@/config/paths"
import { getErrorMessage, isConflictError } from "@/lib/api-client"
import { superadministradorDetalleRoute, superadministradorEditarRoute } from "@/router"
import { useMenuPermission } from "@/features/navigation/api/use-menu-permission"
import { FormDisabledProvider, useAppForm, useFieldContext } from "@/lib/forms"
import { SUCCESS_MESSAGES, superadministradorSaveNotice } from "@/lib/success-messages"
import { toDigitsOnly, toEmailInput } from "@/lib/text-input"
import { limpiarNombre } from "@/features/establishment/shared/person-field-rules"
import { cn } from "@/lib/utils"

import { useEstadoSuperadministrador } from "@/features/administration/superadministradores/api/mutations/estado-superadministrador"
import { useSaveSuperadministrador } from "@/features/administration/superadministradores/api/mutations/save-superadministrador"
import { usePersonaPorDocumentoQuery } from "@/features/administration/superadministradores/api/query/use-persona-por-documento"
import {
  useSuperadministradoresQuery,
  useTiposDocumentoXlQuery,
} from "@/features/administration/superadministradores/api/query/use-superadministradores-query"
import {
  superadministradorFormSchema,
  type SuperadministradorFormValues,
} from "@/features/administration/superadministradores/api/schema"
import {
  NO_PUEDE_INACTIVARSE_MENSAJE,
  type Superadministrador,
  type TipoDocumentoXl,
} from "@/features/administration/superadministradores/api/types/superadministrador"

const FORM_ID = "superadministrador-form"

/** nuevo · modificar · ver (solo lectura, con Modificar al pie). */
export type ModoSuperadministrador = "nuevo" | "modificar" | "ver"

/** S.6.EDI.1: pantalla propia «Superadministradores › Nuevo superadministrador». */
export function SuperadministradorNuevoPage() {
  return <SuperadministradorPantalla modo="nuevo" id={null} />
}

/** S.6.EDI.2: pantalla propia para modificar. */
export function SuperadministradorEditarPage() {
  const { id } = superadministradorEditarRoute.useParams()
  return <SuperadministradorPantalla modo="modificar" id={Number(id)} />
}

/** Ver detalle: la misma pantalla en solo lectura, con Modificar al pie. */
export function SuperadministradorDetallePage() {
  const { id } = superadministradorDetalleRoute.useParams()
  return <SuperadministradorPantalla modo="ver" id={Number(id)} />
}

interface ContentProps {
  modo: ModoSuperadministrador
  superadministrador: Superadministrador | null
  puedeEditar: boolean
  /** El listado: para avisar en el alta si el documento ya es de un Superadministrador. */
  existentes: Superadministrador[]
  onClose: () => void
  onModificar: (s: Superadministrador) => void
}

/** No hay endpoint de detalle: la persona sale del listado (son pocos). */
function SuperadministradorPantalla({ modo, id }: { modo: ModoSuperadministrador; id: number | null }) {
  const navigate = useNavigate()
  const permisos = useMenuPermission("SUPERADMINISTRADORES")
  const lista = useSuperadministradoresQuery()
  const tipos = useTiposDocumentoXlQuery()
  const volver = () => navigate({ to: paths.app.superadministradores.getHref() })
  const actual = id == null ? null : (lista.data?.find((s) => s.pkSuperadministrador === id) ?? null)
  const noExiste = id != null && lista.data != null && actual == null
  const error = lista.error ?? tipos.error

  if (lista.data && tipos.data && !noExiste)
    return (
      <NoticeProvider>
        <SuperadministradorForm
          key={`${modo}-${id ?? "nuevo"}`}
          modo={modo}
          superadministrador={actual}
          puedeEditar={permisos.puedeEditar}
          existentes={lista.data}
          tipos={tipos.data}
          onClose={volver}
          onModificar={(s) => navigate({ to: paths.app.superadministradorEditar.getHref(s.pkSuperadministrador) })}
        />
      </NoticeProvider>
    )
  return (
    <TableScreen>
      <TableScreenHeader>
        <TableScreenTitle ruta="Superadministradores" onVolver={volver}>
          {modo === "nuevo" ? "Nuevo superadministrador" : "Superadministrador"}
        </TableScreenTitle>
      </TableScreenHeader>
      <TableScreenBody contentClassName="flex flex-col gap-3">
        {error || noExiste ? (
          <NoticeBanner
            notice={{ id: 0, message: noExiste ? "El superadministrador no existe." : getErrorMessage(error) }}
            onClose={volver}
            variant="error"
          />
        ) : (
          <>
            <Skeleton className="h-10" />
            <Skeleton className="h-24" />
            <Skeleton className="h-10" />
          </>
        )}
      </TableScreenBody>
    </TableScreen>
  )
}

/** Alta: Cédula de ciudadanía (CC) por defecto, como el prototipo (S.6.EDI.1). */
function toValues(s: Superadministrador | null, tipos: TipoDocumentoXl[]): SuperadministradorFormValues {
  return {
    tipoDocumento: s ? (s.tipoDocumento?.pk ?? 0) : (tipos.find((t) => t.sigla === "CC")?.pk ?? 0),
    numeroDocumento: s?.numeroDocumento ?? "",
    primerNombre: s?.primerNombre ?? "",
    segundoNombre: s?.segundoNombre ?? "",
    primerApellido: s?.primerApellido ?? "",
    segundoApellido: s?.segundoApellido ?? "",
    correo: s?.correo ?? "",
    activo: s?.activo ?? true,
  }
}

function SuperadministradorForm({
  modo,
  superadministrador: actual,
  puedeEditar,
  existentes,
  onClose,
  onModificar,
  tipos,
}: ContentProps & { tipos: TipoDocumentoXl[] }) {
  const [notice, setNotice] = useState<Notice | null>(null)
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false)
  const [bloqueo, setBloqueo] = useState<string | null>(null)

  const soloLectura = modo === "ver"
  const esNumerico = (pk: number) => tipos.find((t) => t.pk === pk)?.numerico ?? false
  const defaultValues = toValues(actual, tipos)

  const save = useSaveSuperadministrador()
  const estado = useEstadoSuperadministrador()
  const busy = save.isPending || estado.isPending

  const form = useAppForm({
    defaultValues,
    validators: { onSubmit: superadministradorFormSchema(esNumerico) },
    onSubmit: ({ value }) => guardar(value),
  })
  const tipo = useStore(form.store, (s) => s.values.tipoDocumento)
  const numeroDoc = useStore(form.store, (s) => s.values.numeroDocumento.trim().toUpperCase())

  // Autocompletado del alta: con el documento de alguien que ya existe en la
  // plataforma, el back le suma el rol a su cuenta (Regla 24) y no usa los
  // nombres ni el correo del formulario; por eso se muestran los suyos y se bloquean.
  const [numeroBuscado, setNumeroBuscado] = useState("")
  useEffect(() => {
    const t = setTimeout(() => setNumeroBuscado(numeroDoc), 400)
    return () => clearTimeout(t)
  }, [numeroDoc])
  const yaEs =
    modo === "nuevo" && numeroDoc
      ? existentes.find(
          (s) => s.tipoDocumento?.pk === tipo && s.numeroDocumento?.toUpperCase() === numeroDoc,
        )
      : undefined
  const consulta = usePersonaPorDocumentoQuery(tipo, numeroBuscado, modo === "nuevo" && !yaEs)
  const persona = consulta.data && numeroBuscado === numeroDoc && !yaEs ? consulta.data : null
  const [aplicada, setAplicada] = useState<number | null>(null)
  useEffect(() => {
    const poner = (v: {
      primerNombre: string
      segundoNombre: string
      primerApellido: string
      segundoApellido: string
      correo: string
    }) => {
      form.setFieldValue("primerNombre", v.primerNombre)
      form.setFieldValue("segundoNombre", v.segundoNombre)
      form.setFieldValue("primerApellido", v.primerApellido)
      form.setFieldValue("segundoApellido", v.segundoApellido)
      form.setFieldValue("correo", v.correo)
    }
    if (persona && persona.pkUsuario !== aplicada) {
      poner(persona)
      setAplicada(persona.pkUsuario)
    } else if (!persona && aplicada != null) {
      // Cambió el documento: los datos eran de otra persona.
      poner({
        primerNombre: "",
        segundoNombre: "",
        primerApellido: "",
        segundoApellido: "",
        correo: "",
      })
      setAplicada(null)
    }
  }, [persona, aplicada, form])

  // Datos y estado son dos endpoints: primero los datos, luego el estado.
  async function guardar(value: SuperadministradorFormValues) {
    const { activo: _a, ...datos } = value
    const { activo: _b, ...iniciales } = defaultValues
    const cambianDatos = actual == null || JSON.stringify(datos) !== JSON.stringify(iniciales)
    const cambiaEstado = actual != null && value.activo !== actual.activo
    try {
      let aviso: { message: string; variant: "success" | "warning" } | null = null
      // Alta como Inactivo (S.6.EDI.1 tiene Estado): se crea y luego se inactiva, como en Festivos.
      let creadoId: number | null = null
      if (cambianDatos) {
        const result = await save.mutateAsync({
          id: actual?.pkSuperadministrador,
          tipoDocumento: value.tipoDocumento,
          numeroDocumento: value.numeroDocumento.trim().toUpperCase(),
          primerNombre: value.primerNombre.trim(),
          segundoNombre: value.segundoNombre.trim() || null,
          primerApellido: value.primerApellido.trim(),
          segundoApellido: value.segundoApellido.trim() || null,
          correo: toEmailInput(value.correo).toLowerCase(),
        })
        aviso = superadministradorSaveNotice(result, actual == null)
        if (actual == null && !value.activo) creadoId = result.superadministrador.pkSuperadministrador
      }
      if (cambiaEstado || creadoId != null) {
        try {
          await estado.mutateAsync({ id: creadoId ?? actual!.pkSuperadministrador, activo: value.activo })
        } catch (err) {
          // Último activo (409, S.6.BLO.1): el mismo aviso de bloqueo que en el listado, con «Entendido».
          if (cambiaEstado && isConflictError(err)) {
            setBloqueo(getErrorMessage(err))
            return
          }
          throw err
        }
        aviso ??= {
          message: value.activo
            ? SUCCESS_MESSAGES.superadministrador.activated
            : SUCCESS_MESSAGES.superadministrador.deactivated,
          variant: "success",
        }
      }
      // Vuelve al listado, que muestra el aviso al montar.
      if (aviso) queueNotice(aviso.message, { variant: aviso.variant })
      onClose()
    } catch (err) {
      // Documento o correo repetidos (409) llegan con el texto del requerimiento.
      setNotice({ id: Date.now(), message: getErrorMessage(err) })
    }
  }

  const sucio = useStore(form.store, (s) => JSON.stringify(s.values) !== JSON.stringify(defaultValues))

  function requestClose() {
    if (busy) return
    if (sucio) {
      setConfirmDiscardOpen(true)
      return
    }
    onClose()
  }

  const titulo =
    modo === "nuevo"
      ? "Nuevo superadministrador"
      : modo === "modificar"
        ? "Modificar superadministrador"
        : (actual?.nombre ?? "Superadministrador")
  const tipoOptions = tipos.map((t) => ({ value: t.pk, label: `${t.sigla} · ${t.nombre}` }))
  const numerico = esNumerico(tipo)

  return (
    <TableScreen>
      <TableScreenHeader>
        <TableScreenTitle
          ruta="Superadministradores"
          onVolver={requestClose}
          description="Administra la plataforma: siempre hay al menos uno activo."
        >
          <span className="flex flex-wrap items-center gap-2">
            {titulo}
            {actual?.esUsted && (
              <span className="text-base font-normal text-muted-foreground">(usted)</span>
            )}
            {actual?.activo && actual.pendienteActivacion && (
              <Badge variant="soft" color="warning">
                Pendiente de activación
              </Badge>
            )}
          </span>
        </TableScreenTitle>
      </TableScreenHeader>
      <TableScreenBody className="rounded-b-none border-b-0" contentClassName="flex flex-col gap-4">
        {modo === "nuevo" && (
          <p className="flex items-start gap-2 rounded-md border border-blue-stroke bg-blue-22 px-3 py-2 text-sm text-blue">
            <InfoIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
            Se enviará un enlace de un solo uso, válido por 48 horas, para que establezca su
            contraseña. Si la persona ya tiene una cuenta activa en la plataforma, conserva la suya.
          </p>
        )}
        {yaEs && (
          <p className="flex items-start gap-2 rounded-md border border-yellow-stroke bg-yellow-22 px-3 py-2 text-sm text-yellow">
            <InfoIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
            {yaEs.nombre} ya es Superadministrador.
          </p>
        )}
        {persona && (
          <p className="flex items-start gap-2 rounded-md border border-blue-stroke bg-blue-22 px-3 py-2 text-sm text-blue">
            <InfoIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
            Esta persona ya existe en la plataforma: se le agregará el rol de Superadministrador con
            su cuenta actual{persona.correo ? ` (${persona.correo})` : ""}, sin crear una nueva.
          </p>
        )}
        <NoticeBanner notice={notice} onClose={() => setNotice(null)} variant="error" />

        <form
          id={FORM_ID}
          onSubmit={(e) => {
            e.preventDefault()
            form.handleSubmit()
          }}
          className="grid gap-4 px-0.5 py-1 sm:grid-cols-2"
        >
          <FormDisabledProvider disabled={soloLectura}>
            <form.AppField
              name="tipoDocumento"
              listeners={{
                // Un número con letras deja de valer si el tipo pasa a ser numérico.
                onChange: ({ value }) => {
                  if (esNumerico(value))
                    form.setFieldValue(
                      "numeroDocumento",
                      toDigitsOnly(form.getFieldValue("numeroDocumento"), 20),
                    )
                },
              }}
            >
              {(f) => (
                <f.SelectField
                  label="Tipo de documento"
                  required
                  options={tipoOptions}
                  emptyValue={0}
                />
              )}
            </form.AppField>
            <form.AppField name="numeroDocumento">
              {(f) => (
                <f.TextField
                  label="Número de documento"
                  required
                  maxLength={20}
                  inputMode={numerico ? "numeric" : "text"}
                  transform={(v) =>
                    numerico ? toDigitsOnly(v, 20) : v.replace(/[^A-Za-z0-9]/g, "").toUpperCase()
                  }
                  description={
                    consulta.isFetching
                      ? "Buscando a la persona en la plataforma…"
                      : numerico
                        ? "Solo dígitos, sin puntos ni espacios."
                        : "Letras y dígitos, sin puntos ni espacios."
                  }
                />
              )}
            </form.AppField>
            {/* Persona existente: nombres y correo son los suyos, no se editan aquí. */}
            <FormDisabledProvider disabled={persona != null}>
              <form.AppField name="primerNombre">
                {(f) => (
                  <f.TextField kind="nombre"
                    label="Primer nombre"
                    required
                    maxLength={50}
                    transform={(v) => limpiarNombre(v).slice(0, 50)}
                  />
                )}
              </form.AppField>
              <form.AppField name="segundoNombre">
                {(f) => (
                  <f.TextField kind="nombre"
                    label="Segundo nombre"
                    maxLength={50}
                    transform={(v) => limpiarNombre(v).slice(0, 50)}
                  />
                )}
              </form.AppField>
              <form.AppField name="primerApellido">
                {(f) => (
                  <f.TextField kind="nombre"
                    label="Primer apellido"
                    required
                    maxLength={50}
                    transform={(v) => limpiarNombre(v).slice(0, 50)}
                  />
                )}
              </form.AppField>
              <form.AppField name="segundoApellido">
                {(f) => (
                  <f.TextField kind="nombre"
                    label="Segundo apellido"
                    maxLength={50}
                    transform={(v) => limpiarNombre(v).slice(0, 50)}
                  />
                )}
              </form.AppField>
            </FormDisabledProvider>
            {/* Con su correo de ingreso: el alta exige que documento y correo sean de la misma persona. */}
            <FormDisabledProvider disabled={Boolean(persona?.correo)}>
              <form.AppField name="correo">
                {(f) => (
                  <f.TextField kind="correo"
                    label="Correo electrónico"
                    required
                    type="email"
                    maxLength={200}
                    autoComplete="off"
                    transform={toEmailInput}
                    className="sm:col-span-2"
                    description={
                      modo === "modificar"
                        ? "Si lo cambia, la cuenta vuelve a pendiente y se envía el enlace al correo nuevo."
                        : "Con este correo inicia sesión."
                    }
                  />
                )}
              </form.AppField>
            </FormDisabledProvider>
          </FormDisabledProvider>
          {/* También al crear, como el prototipo (S.6.EDI.1). */}
          <form.AppField name="activo">
            {() => (
              <EstadoSuperadministrador
                disabled={soloLectura || Boolean(actual?.esUsted)}
                bloqueo={actual?.esUsted ? NO_PUEDE_INACTIVARSE_MENSAJE : undefined}
              />
            )}
          </form.AppField>
        </form>
      </TableScreenBody>

      {/* Cancelar/Cerrar primero; el primario al final (CLAUDE.md §13). */}
      <TableScreenFooter>
        {soloLectura ? (
          <span />
        ) : (
          <p className="text-xs text-muted-foreground">Los campos marcados con * son obligatorios</p>
        )}
        <div className="flex gap-2">
          {/* Sin cambios: Cerrar y Guardar deshabilitado (reglas de UI). */}
          <Button size="sm" type="button" variant="outline" color="neutral" onClick={requestClose}>
            <XIcon data-icon="inline-start" />
            {soloLectura || !sucio ? "Cerrar" : "Cancelar"}
          </Button>
          {soloLectura && actual != null && puedeEditar && (
            <Button
              size="sm"
              type="button"
              variant="outline"
              color="neutral"
              onClick={() => onModificar(actual)}
            >
              <PencilIcon data-icon="inline-start" />
              Modificar
            </Button>
          )}
          {!soloLectura && (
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
          )}
        </div>
      </TableScreenFooter>
      <ConfirmDiscardDialog
        open={confirmDiscardOpen}
        onOpenChange={setConfirmDiscardOpen}
        onConfirm={() => {
          setConfirmDiscardOpen(false)
          onClose()
        }}
      />
      <AlertDialog open={bloqueo != null} onOpenChange={(open) => !open && setBloqueo(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            {/* Aviso de bloqueo (CLAUDE.md §13): ícono rojo junto al título y un solo «Entendido». */}
            <AlertDialogTitle className="flex items-center gap-2.5">
              <ProhibitIcon aria-hidden className="size-6 shrink-0 text-red" />
              No se puede inactivar a {actual?.nombre}
            </AlertDialogTitle>
            <AlertDialogDescription>{bloqueo}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction color="primary" onClick={() => setBloqueo(null)}>
              <CheckIcon data-icon="inline-start" />
              Entendido
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </TableScreen>
  )
}

/**
 * Activo / Inactivo, con el efecto de inactivar (Sección 7). Interruptor dentro del recuadro de
 * opciones con label flotante y * (reglas de UI), y la explicación debajo.
 */
function EstadoSuperadministrador({ disabled, bloqueo }: { disabled?: boolean; bloqueo?: string }) {
  const field = useFieldContext<boolean>()
  const checked = Boolean(useStore(field.store, (s) => s.value))
  return (
    <MarcoOpciones
      id="superadministrador-estado-marco"
      label="Estado"
      required
      className="sm:col-span-2"
      descripcion={
        bloqueo ??
        (checked
          ? "Puede ingresar y administrar la plataforma. Si lo inactiva, pierde el acceso y se cierran sus sesiones."
          : "No puede ingresar a la plataforma.")
      }
    >
      <label
        htmlFor="superadministrador-estado"
        className={cn("flex items-center gap-2", disabled ? "cursor-not-allowed" : "cursor-pointer")}
      >
        <Switch
          id="superadministrador-estado"
          size="sm"
          round
          checked={checked}
          disabled={disabled}
          onCheckedChange={(next) => !disabled && field.handleChange(next)}
        />
        <span className={cn(!checked && "text-muted-foreground")}>{checked ? "Activo" : "Inactivo"}</span>
      </label>
    </MarcoOpciones>
  )
}
