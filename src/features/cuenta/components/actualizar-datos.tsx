import { useState } from "react"

import { DatePicker } from "@/components/date-picker"
import { FichaDatos } from "@/components/ficha-datos"
import { CampoArchivo } from "@/components/campo-archivo"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { useNotify } from "@/components/notice/notice-context"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { CharacterCounter } from "@/components/ui/character-counter"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { FileTextIcon, FloppyDiskIcon, InfoIcon, LockIcon, PaperPlaneTiltIcon, SpinnerIcon, XIcon } from "@/components/ui/icons"
import { Input } from "@/components/ui/input"
import { Textarea, TEXTAREA_OUTLINED } from "@/components/ui/textarea"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { formatDateValue, parseDateValue } from "@/lib/date-value"
import { toDigitsOnly } from "@/lib/text-input"
import { cn } from "@/lib/utils"

import {
  type CampoPortal,
  type DatoIdentidad,
  type EstudiantePortal,
  type PortalActualizacion,
  useGuardarDatosPortal,
  useSolicitarCorreccion,
} from "@/features/cuenta/api/actualizar-datos"
import { formatoFecha } from "@/features/coverage/promocion-nivelacion/api/formato"
import { Aviso, CampoSelect } from "@/features/coverage/matricula/components/dialogs/acciones/compartido"
import { CampusLocationMap } from "@/features/establishment/campuses/components/map/campus-maps"
import { formatLocation, parseLocation } from "@/features/establishment/campuses/lib/geo"

const TEXTO_MAX = 100
const TELEFONO_MIN = 7
const TELEFONO_MAX = 10
const MOTIVO_MIN = 10
const MOTIVO_MAX = 500
const SOPORTE_MAX_MB = 10
const SOPORTE_TIPOS = ["application/pdf", "image/jpeg", "image/png"]

const etiquetaDe = (c: { tipo: string; valor: string; opciones: { value: string; label: string }[] | null }) =>
  c.tipo === "LISTA"
    ? (c.opciones?.find((o) => o.value === c.valor)?.label ?? "—")
    : c.tipo === "FECHA" && c.valor
      ? formatoFecha(c.valor)
      : c.valor || "—"

const errorCampo = (c: CampoPortal, valor: string) =>
  c.tipo === "TELEFONO" && valor && valor.length < TELEFONO_MIN ? `Entre ${TELEFONO_MIN} y ${TELEFONO_MAX} dígitos.` : undefined

interface BloquePersona {
  clave: string
  /** «Rosa Rincón Pérez» / «Sara Gil Moreno · 6°A». */
  titulo: string
  /** `null` = los datos del acudiente. */
  matricula: number | null
  abierta: boolean
  campos: CampoPortal[]
}

/**
 * Mi cuenta › Datos que puedo actualizar (W.18.DAT.2; Sección 13.5, Regla 69). En la ventana abierta, el acudiente
 * actualiza sus datos y los de cada estudiante a su cargo (lo marcado en la Configuración, C.6.CFG.1), con un bloque
 * y un «Guardar» por persona. Los datos de identidad no se editan: se pide su corrección (W.18.IDE.1, Regla 43).
 */
export function ActualizarDatos({ portal }: { portal: PortalActualizacion }) {
  const [corregir, setCorregir] = useState(false)
  const bloques: BloquePersona[] = [
    ...(portal.acudiente
      ? [{ clave: "acudiente", titulo: portal.acudiente.nombre, matricula: null, abierta: portal.acudiente.abierta, campos: portal.acudiente.campos }]
      : []),
    ...portal.estudiantes.map((e) => ({ clave: String(e.matricula), titulo: `${e.nombre} · ${e.grupo}`, matricula: e.matricula, abierta: e.abierta, campos: e.campos })),
  ]
  const hasta = portal.fechaCierre ? ` hasta el ${formatoFecha(portal.fechaCierre)}` : ""
  const desde = portal.fechaInicio ? ` desde el ${formatoFecha(portal.fechaInicio)}` : ""

  return (
    <div className="flex flex-col gap-4">
      {portal.abierta ? (
        <div className="flex items-center gap-2">
          <Badge variant="soft" color="info">{`Abierta${hasta}`}</Badge>
          <Tooltip>
            <TooltipTrigger render={<Button type="button" variant="ghost" color="neutral" size="icon-sm" aria-label="Sobre la actualización de datos" />}>
              <InfoIcon />
            </TooltipTrigger>
            <TooltipContent>
              Guarde los datos de cada persona por separado. Los cambios quedan en la Bitácora como «Actualizado por el titular».
            </TooltipContent>
          </Tooltip>
        </div>
      ) : (
        <Aviso tono="advertencia" titulo="La actualización de datos está cerrada.">
          {portal.fechaInicio
            ? `El establecimiento la abre${desde}${hasta}. Mientras tanto, sus datos se ven en solo lectura.`
            : "Cuando el establecimiento la abra podrá actualizar sus datos. Mientras tanto, se ven en solo lectura."}
        </Aviso>
      )}

      {bloques.map((b) => (
        <BloqueDatos key={b.clave} bloque={b} avisarCierre={portal.abierta && !b.abierta} />
      ))}

      {portal.estudiantes.some((e) => e.identidad.length) ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-medium">¿Un dato de identidad está mal?</p>
          <Button type="button" variant="outline" color="neutral" size="sm" onClick={() => setCorregir(true)}>
            <FileTextIcon data-icon="inline-start" />
            Solicitar corrección
          </Button>
        </div>
      ) : null}

      {corregir ? <DialogSolicitarCorreccion estudiantes={portal.estudiantes} onClose={() => setCorregir(false)} /> : null}
    </div>
  )
}

/** Los datos de una persona con su propio Guardar en la cabecera (Cancelar solo con cambios, CLAUDE.md §13). */
function BloqueDatos({
  bloque: b,
  avisarCierre,
}: {
  bloque: BloquePersona
  avisarCierre: boolean
}) {
  const { notify } = useNotify()
  const guardar = useGuardarDatosPortal()
  const inicial = Object.fromEntries(b.campos.map((c) => [c.codigo, c.valor ?? ""]))
  const [valores, setValores] = useState<Record<string, string>>(inicial)
  const [intento, setIntento] = useState(false)
  const [errorGuardar, setErrorGuardar] = useState<unknown>(null)

  const cambiados = b.campos.filter((c) => (valores[c.codigo] ?? "") !== (inicial[c.codigo] ?? ""))
  const hayCambios = cambiados.length > 0
  const hayErrores = b.campos.some((c) => errorCampo(c, valores[c.codigo] ?? ""))
  const editable = b.abierta && b.campos.length > 0

  function onGuardar() {
    setIntento(true)
    setErrorGuardar(null)
    if (hayErrores) return
    guardar.mutate(
      { matricula: b.matricula, campos: cambiados.map((c) => ({ codigo: c.codigo, valor: valores[c.codigo] ?? "" })) },
      {
        onSuccess: () => {
          notify(`Se guardaron los datos de ${b.titulo}.`, { variant: "success" })
          setIntento(false)
        },
        onError: setErrorGuardar,
      },
    )
  }

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">{b.titulo}</h3>
        {editable ? (
          <div className="flex gap-2">
            {hayCambios ? (
              <Button
                type="button"
                variant="outline"
                color="neutral"
                size="sm"
                disabled={guardar.isPending}
                onClick={() => {
                  setValores(inicial)
                  setIntento(false)
                  setErrorGuardar(null)
                }}
              >
                <XIcon data-icon="inline-start" />
                Cancelar
              </Button>
            ) : null}
            <Button type="button" variant="outline" color="neutral" size="sm" disabled={!hayCambios || guardar.isPending} onClick={onGuardar}>
              {guardar.isPending ? <SpinnerIcon data-icon="inline-start" className="animate-spin" /> : <FloppyDiskIcon data-icon="inline-start" />}
              Guardar
            </Button>
          </div>
        ) : null}
      </div>
      <div className="flex flex-col gap-4">
        <ErrorNoticeBanner error={errorGuardar} />
        {avisarCierre ? (
          <p className="text-sm text-muted-foreground">El establecimiento de este estudiante tiene cerrada la actualización de datos.</p>
        ) : null}
        {b.campos.length === 0 ? (
          <p className="text-sm text-muted-foreground">El establecimiento no habilitó datos de esta persona para actualizar.</p>
        ) : b.abierta ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {b.campos.map((c) => (
              <CampoEditable
                key={c.codigo}
                campo={c}
                valor={valores[c.codigo] ?? ""}
                error={intento ? errorCampo(c, valores[c.codigo] ?? "") : undefined}
                disabled={guardar.isPending}
                onChange={(v) => setValores((x) => ({ ...x, [c.codigo]: v }))}
              />
            ))}
          </div>
        ) : (
          <Tooltip>
            <TooltipTrigger render={<div className="cursor-not-allowed" />}>
              <FichaDatos datos={b.campos.map((c) => ({ etiqueta: c.nombre, valor: etiquetaDe(c) }))} />
            </TooltipTrigger>
            <TooltipContent>La actualización de datos no está abierta.</TooltipContent>
          </Tooltip>
        )}
      </div>
    </section>
  )
}

function CampoEditable({
  campo: c,
  valor,
  error,
  disabled,
  onChange,
}: {
  campo: CampoPortal
  valor: string
  error?: string
  disabled: boolean
  onChange: (v: string) => void
}) {
  const id = `actualizar-${c.codigo.toLowerCase()}`
  if (c.tipo === "LISTA")
    return (
      <CampoSelect
        id={id}
        label={c.nombre}
        value={valor}
        disabled={disabled}
        onChange={onChange}
        opciones={c.opciones ?? []}
      />
    )
  if (c.tipo === "UBICACION")
    return (
      <div className="flex flex-col gap-2 sm:col-span-2">
        <span className="text-sm font-medium">{c.nombre}</span>
        <div className="max-w-xl">
          <CampusLocationMap
            value={parseLocation(valor)}
            onChange={(punto) => onChange(formatLocation(punto))}
            disabled={disabled}
            placeLabel="el domicilio"
          />
        </div>
      </div>
    )
  const telefono = c.tipo === "TELEFONO"
  const max = telefono ? TELEFONO_MAX : TEXTO_MAX
  return (
    <Field variant="outlined" className="gap-1.5" data-invalid={Boolean(error) || undefined}>
      <FieldLabel htmlFor={id}>{c.nombre}</FieldLabel>
      <Input placeholder="Agregar"
        id={id}
        size="sm"
        inputMode={telefono ? "numeric" : undefined}
        maxLength={max}
        value={valor}
        disabled={disabled}
        aria-invalid={Boolean(error) || undefined}
        className={telefono ? "tabular-nums" : undefined}
        onChange={(ev) => onChange(telefono ? toDigitsOnly(ev.target.value, TELEFONO_MAX) : ev.target.value)}
      />
      {/* Contador «n / máx» solo en los textos; en un teléfono no aporta. */}
      {error ? <FieldError>{error}</FieldError> : null}
    </Field>
  )
}

/** Solicitar corrección de un dato de identidad (W.18.IDE.1, Regla 43): motivo y soporte obligatorios. */
function DialogSolicitarCorreccion({ estudiantes, onClose }: { estudiantes: EstudiantePortal[]; onClose: () => void }) {
  const { notify } = useNotify()
  const solicitar = useSolicitarCorreccion()
  // Con un solo estudiante viene elegido; con varios, el acudiente lo elige.
  const [matricula, setMatricula] = useState(estudiantes.length === 1 ? String(estudiantes[0].matricula) : "")
  const e = estudiantes.find((x) => String(x.matricula) === matricula) ?? { matricula: 0, nombre: "", grupo: "", campos: [], identidad: [] }
  // Un dato con una solicitud Pendiente no se puede volver a pedir.
  const pedibles = e.identidad.filter((d) => !d.solicitudPendiente)
  const [campo, setCampo] = useState("")
  const [valor, setValor] = useState("")
  const [motivo, setMotivo] = useState("")
  const [soporte, setSoporte] = useState<File | null>(null)
  const [intento, setIntento] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const dato: DatoIdentidad | undefined = e.identidad.find((d) => d.campo === campo)

  const largo = motivo.trim().length
  const errores = {
    estudiante: !matricula ? "Elija el estudiante." : undefined,
    campo: !campo ? "Elija el dato." : undefined,
    valor: !valor.trim() ? "Indique el valor correcto." : dato && valor.trim() === dato.valor ? "Es igual al valor actual." : undefined,
    motivo: largo < MOTIVO_MIN || largo > MOTIVO_MAX ? `El motivo debe tener entre ${MOTIVO_MIN} y ${MOTIVO_MAX} caracteres.` : undefined,
    soporte: !soporte
      ? "Adjunte el soporte."
      : !SOPORTE_TIPOS.includes(soporte.type)
        ? "Solo PDF, JPG o PNG."
        : soporte.size > SOPORTE_MAX_MB * 1024 * 1024
          ? `Máximo ${SOPORTE_MAX_MB} MB.`
          : undefined,
  }
  const ver = (k: keyof typeof errores) => (intento ? errores[k] : undefined)
  // Sin nada escrito: Cerrar y Enviar deshabilitado; con algo, Cancelar lo deja en blanco (CLAUDE.md §13).
  const hayCambios = Boolean((estudiantes.length > 1 && matricula) || campo || valor || motivo || soporte)
  function limpiar() {
    if (estudiantes.length > 1) setMatricula("")
    setCampo("")
    setValor("")
    setMotivo("")
    setSoporte(null)
    setIntento(false)
    setError(null)
  }

  function enviar() {
    setIntento(true)
    setError(null)
    if (Object.values(errores).some(Boolean) || !dato || !soporte) return
    solicitar.mutate(
      { matricula: e.matricula, campo, valor: valor.trim(), motivo: motivo.trim(), soporte },
      {
        onSuccess: () => {
          notify(`Se envió la solicitud de corrección de ${dato.nombre.toLowerCase()} de ${e.nombre}. Le avisaremos la decisión.`, {
            variant: "success",
          })
          onClose()
        },
        onError: setError,
      },
    )
  }

  return (
    <Dialog open onOpenChange={(o) => !o && !solicitar.isPending && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Solicitar corrección de un dato de identidad</DialogTitle>
          <DialogDescription>El establecimiento revisa la solicitud con el soporte y le avisa la decisión.</DialogDescription>
        </DialogHeader>
        <ErrorNoticeBanner error={error} />
        <div className="grid gap-4">
          {estudiantes.length > 1 ? (
            <CampoSelect
              id="correccion-estudiante"
              label="Estudiante"
              required
              value={matricula}
              onChange={(v) => {
                setMatricula(v)
                setCampo("")
                setValor("")
              }}
              opciones={estudiantes.map((x) => ({ value: String(x.matricula), label: `${x.nombre} · ${x.grupo}` }))}
              invalido={Boolean(ver("estudiante"))}
              descripcion={ver("estudiante")}
            />
          ) : (
            <Field variant="outlined" className="gap-1.5">
              <FieldLabel htmlFor="correccion-estudiante">Estudiante</FieldLabel>
              <div className="relative">
                <Input placeholder="Agregar" id="correccion-estudiante" size="sm" value={`${e.nombre} · ${e.grupo}`} disabled readOnly className="pr-9" />
                <LockIcon aria-hidden className="absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" />
              </div>
            </Field>
          )}
          <CampoSelect
            id="correccion-dato"
            label="Dato"
            required
            value={campo}
            onChange={(v) => {
              setCampo(v)
              setValor("")
            }}
            opciones={pedibles.map((d) => ({ value: d.campo, label: d.nombre }))}
            disabled={!matricula}
            invalido={Boolean(ver("campo"))}
            descripcion={ver("campo") ?? (pedibles.length < e.identidad.length ? "Los datos con una corrección en revisión no se pueden pedir de nuevo." : undefined)}
          />
          <Field variant="outlined" className="gap-1.5">
            <FieldLabel htmlFor="correccion-actual">Valor actual</FieldLabel>
            {/* Solo lectura con candado (CLAUDE.md §13). */}
            <div className="relative">
              <Input placeholder="Agregar" id="correccion-actual" size="sm" value={dato ? etiquetaDe(dato) : ""} disabled readOnly className="pr-9" />
              <LockIcon aria-hidden className="absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" />
            </div>
          </Field>
          <ValorSolicitado dato={dato} valor={valor} onChange={setValor} error={ver("valor")} />
          <Field variant="outlined" className="gap-1.5" data-invalid={Boolean(ver("motivo")) || undefined}>
            <FieldLabel htmlFor="correccion-motivo">
              Motivo<span data-required-mark="">*</span>
            </FieldLabel>
            <div className="relative">
              <Textarea placeholder="Agregar"
                kind="texto-largo"
                id="correccion-motivo"
                rows={3}
                maxLength={MOTIVO_MAX}
                value={motivo}
                aria-invalid={Boolean(ver("motivo")) || undefined}
                className={cn(TEXTAREA_OUTLINED, "pr-16")}
                onChange={(ev) => setMotivo(ev.target.value)}
              />
              <CharacterCounter value={motivo} max={MOTIVO_MAX} className="absolute top-3 right-3" />
            </div>
            {ver("motivo") ? <FieldError>{ver("motivo")}</FieldError> : <FieldDescription>Por qué el dato está errado.</FieldDescription>}
          </Field>
          <CampoArchivo
            id="correccion-soporte"
            label="Soporte"
            required
            archivo={soporte}
            onChange={setSoporte}
            accept=".pdf,.jpg,.jpeg,.png"
            maxMb={SOPORTE_MAX_MB}
            textoBoton="Cargar archivo"
            error={ver("soporte")}
            descripcion={`Registro civil o documento de identidad. PDF, JPG o PNG · máx. ${SOPORTE_MAX_MB} MB.`}
            disabled={solicitar.isPending}
          />
        </div>
        <DialogFooter>
          <p className="text-xs text-muted-foreground sm:mr-auto">Los campos marcados con * son obligatorios</p>
          {hayCambios ? (
            <Button type="button" variant="outline" color="neutral" size="sm" disabled={solicitar.isPending} onClick={limpiar}>
              <XIcon data-icon="inline-start" />
              Cancelar
            </Button>
          ) : (
            <Button type="button" variant="outline" color="neutral" size="sm" onClick={onClose}>
              <XIcon data-icon="inline-start" />
              Cerrar
            </Button>
          )}
          <Button type="button" variant="fill" color="primary" size="sm" disabled={!hayCambios || solicitar.isPending} onClick={enviar}>
            {solicitar.isPending ? (
              <SpinnerIcon data-icon="inline-start" className="animate-spin" />
            ) : (
              <PaperPlaneTiltIcon data-icon="inline-start" />
            )}
            Enviar solicitud
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** El valor correcto, con el mismo control del dato: lista (tipo de documento, municipio, género), fecha o texto. */
function ValorSolicitado({
  dato,
  valor,
  onChange,
  error,
}: {
  dato: DatoIdentidad | undefined
  valor: string
  onChange: (v: string) => void
  error?: string
}) {
  const id = "correccion-valor"
  if (dato?.tipo === "LISTA")
    return (
      <CampoSelect
        id={id}
        label="Valor solicitado"
        required
        value={valor}
        onChange={onChange}
        opciones={(dato.opciones ?? []).filter((o) => o.value !== dato.valor)}
        invalido={Boolean(error)}
        descripcion={error}
      />
    )
  return (
    <Field variant="outlined" className="gap-1.5" data-invalid={Boolean(error) || undefined}>
      <FieldLabel htmlFor={id}>
        Valor solicitado<span data-required-mark="">*</span>
      </FieldLabel>
      {dato?.tipo === "FECHA" ? (
        <DatePicker
          id={id}
          mode="date"
          value={valor ? parseDateValue(valor) : undefined}
          maxDate={new Date()}
          onChange={(d) => onChange(d ? formatDateValue(d) : "")}
        />
      ) : (
        <Input
          id={id}
          size="sm"
          maxLength={dato?.campo === "IDENTIFICACION" ? 15 : TEXTO_MAX}
          value={valor}
          disabled={!dato}
          placeholder={dato ? undefined : "Elija primero el dato"}
          aria-invalid={Boolean(error) || undefined}
          onChange={(ev) => onChange(dato?.campo === "IDENTIFICACION" ? toDigitsOnly(ev.target.value, 15) : ev.target.value)}
        />
      )}
      {error ? <FieldError>{error}</FieldError> : null}
    </Field>
  )
}
