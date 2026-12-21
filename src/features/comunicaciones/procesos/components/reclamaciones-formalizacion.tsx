import { useState } from "react"
import { format, parseISO } from "date-fns"
import { CampoArchivo } from "@/components/campo-archivo"
import { DatePicker } from "@/components/date-picker"
import { MarcoOpciones } from "@/components/marco-opciones"
import { NoticeBanner } from "@/components/notice/notice-banner"
import { useNotify } from "@/components/notice/notice-context"
import { SearchQueryBar } from "@/components/search/search-query-bar"
import { SelectOpciones } from "@/components/select-opciones"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { CharacterCounter } from "@/components/ui/character-counter"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import {
  CheckIcon,
  ClockCounterClockwiseIcon,
  EyeIcon,
  FileDownloadOutlinedIcon,
  FileTextIcon,
  GavelIcon,
  LockIcon,
  PaperclipIcon,
  UserMinusIcon,
  UserSwitchIcon,
  XIcon,
} from "@/components/ui/icons"
import { Input } from "@/components/ui/input"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Spinner } from "@/components/ui/spinner"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Textarea, TEXTAREA_OUTLINED } from "@/components/ui/textarea"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { getErrorMessage } from "@/lib/api-client"
import { fetchArchivoViewUrl } from "@/lib/files"
import {
  fechaCorta,
  useAccionProceso,
  useActasQuery,
  useDescargarActa,
  useDesignacionesQuery,
  useNovedadDesignacion,
  useReclamacionesQuery,
  useResolverReclamacion,
} from "@/features/comunicaciones/procesos/api/procesos"
import type {
  Designacion,
  EfectoReclamacion,
  EleccionProceso,
  EstadoDesignacion,
  Proceso,
  Reclamacion,
  TipoNovedad,
} from "@/features/comunicaciones/procesos/api/procesos"

/**
 * M.4.REC.1 Reclamaciones y formalización: una sola vista con la tabla de reclamaciones de la elección
 * (plazo en el título, responsable por fila, acciones con ícono) y, debajo, la formalización (M.4.REC.5) con
 * el acta definitiva vigente y una tabla de designaciones con las novedades por persona (Regla 52).
 */
export function ReclamacionesFormalizacion({ proceso, e, reclamaciones, formalizacion, onRepetir, onAnular }: {
  proceso: Proceso
  e: EleccionProceso
  reclamaciones: boolean
  formalizacion: boolean
  /** Efecto «Repetir la votación»: la página abre el diálogo de la elección vinculada. */
  onRepetir?: () => void
  /** Efecto «Anular la elección»: la página abre el diálogo de anulación. */
  onAnular?: () => void
}) {
  return (
    <div className="flex flex-col gap-6 py-2">
      <Reclamaciones proceso={proceso} e={e} responsable={reclamaciones} onRepetir={onRepetir} onAnular={onAnular} />
      <Formalizacion e={e} responsable={formalizacion} />
    </div>
  )
}

export const ESTADO_RECLAMACION: Record<Reclamacion["estado"], { label: string; color: "warning" | "success" | "neutral" }> = {
  EN_TRAMITE: { label: "En trámite", color: "warning" },
  // Regla 50: al registrar la decisión queda Resuelta; la decisión se lee en el detalle.
  ACEPTADA: { label: "Resuelta", color: "success" },
  ACEPTADA_PARCIAL: { label: "Resuelta", color: "success" },
  RECHAZADA: { label: "Resuelta", color: "success" },
}

export type Decision = "ACEPTADA" | "ACEPTADA_PARCIAL" | "RECHAZADA"

export const DECISION_LABEL: Record<Decision, string> = {
  ACEPTADA: "Aceptada",
  ACEPTADA_PARCIAL: "Aceptada parcialmente",
  RECHAZADA: "Rechazada",
}

export const EFECTO_LABEL: Record<EfectoReclamacion, string> = {
  SIN_EFECTO: "Sin efecto",
  CORRECCION_COMPUTO: "Corrección de cómputo",
  REPETIR_VOTACION: "Repetir la votación",
  ANULAR_ELECCION: "Anular la elección",
}

export const MAX_SOPORTES = 5
export const MAX_BYTES = 10 * 1024 * 1024
export const ACCEPT_SOPORTE = ".pdf,.doc,.docx,.jpg,.jpeg,.png"

function diaMes(iso: string | null | undefined) {
  return iso ? format(parseISO(iso), "dd/MM") : null
}

/** `yyyy-MM-dd` o ISO completo → dd/MM/yyyy. */
export function fecha(iso: string | null | undefined) {
  return iso ? format(parseISO(iso.slice(0, 10)), "dd/MM/yyyy") : "—"
}

function Reclamaciones({ proceso, e, responsable, onRepetir, onAnular }: {
  proceso: Proceso
  e: EleccionProceso
  responsable: boolean
  onRepetir?: () => void
  onAnular?: () => void
}) {
  const q = useReclamacionesQuery(e.id)
  const { notify } = useNotify()
  const [resolver, setResolver] = useState<Reclamacion | null>(null)
  const [ver, setVer] = useState<Reclamacion | null>(null)
  const [sustituir, setSustituir] = useState<Reclamacion | null>(null)
  const plazo = diaMes(e.reclamacionHasta)
  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-sm">
        <span className="font-medium">Reclamaciones · {e.nombre}</span>
        {plazo && <span className="ml-2 text-muted-foreground">Plazo hasta {plazo}</span>}
      </h3>
      {q.isPending ? <Spinner /> : !e.reclamacionDias ? (
        <p className="text-sm text-muted-foreground">Esta convocatoria no contempla reclamaciones.</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Reclamante</TableHead>
              <TableHead>Motivo</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead>Responsable</TableHead>
              <TableHead className="w-24" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {!q.data?.length && <TableRow><TableCell colSpan={5} className="text-muted-foreground">Sin reclamaciones.</TableCell></TableRow>}
            {q.data?.map((r) => {
              const estado = ESTADO_RECLAMACION[r.estado] ?? ESTADO_RECLAMACION.EN_TRAMITE
              return (
                <TableRow key={r.id}>
                  <TableCell>{r.reclamante}</TableCell>
                  <TableCell className="max-w-md truncate">{r.motivo}</TableCell>
                  <TableCell><Badge variant="soft" color={estado.color}>{estado.label}</Badge></TableCell>
                  <TableCell>{r.responsable ?? "—"}</TableCell>
                  <TableCell className="text-right">
                    <Accion etiqueta="Ver detalle" onClick={() => setVer(r)}><EyeIcon /></Accion>
                    {(r.puedeResolver ?? responsable) && r.estado === "EN_TRAMITE" && (
                      <Accion etiqueta="Resolver reclamación" onClick={() => setResolver(r)}><GavelIcon /></Accion>
                    )}
                    {r.puedeAsignarSustituto && (
                      <Accion etiqueta="Asignar sustituto" onClick={() => setSustituir(r)}><UserSwitchIcon /></Accion>
                    )}
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      )}
      {ver && <DialogoVerReclamacion r={ver} onCerrar={() => setVer(null)} />}
      {sustituir && <DialogoSustituto proceso={proceso} r={sustituir} onCerrar={() => setSustituir(null)} onHecho={(m) => { setSustituir(null); notify(m) }} />}
      {resolver && (
        <DialogoResolver
          r={resolver}
          onCerrar={() => setResolver(null)}
          onHecho={(efecto) => {
            setResolver(null)
            notify("Decisión registrada.")
            if (efecto === "REPETIR_VOTACION") onRepetir?.()
            if (efecto === "ANULAR_ELECCION") onAnular?.()
          }}
        />
      )}
    </section>
  )
}

function Accion({ etiqueta, onClick, children }: { etiqueta: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger render={<Button size="icon-sm" variant="ghost" color="neutral" aria-label={etiqueta} onClick={onClick} />}>
        {children}
      </TooltipTrigger>
      <TooltipContent>{etiqueta}</TooltipContent>
    </Tooltip>
  )
}

export function Dato({ etiqueta, children }: { etiqueta: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 text-sm">
      <span className="text-xs text-muted-foreground">{etiqueta}</span>
      <span className="whitespace-pre-wrap">{children}</span>
    </div>
  )
}

export function SoloLectura({ id, label, value }: { id: string; label: string; value: string }) {
  return (
    <Field variant="outlined">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <div className="relative">
        <Input placeholder="Agregar" id={id} readOnly disabled value={value} className="pr-9" />
        <LockIcon className="absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
      </div>
    </Field>
  )
}

/** Enlace a un archivo de file-service: acuña un token de vista al hacer clic (dura pocos minutos) y lo abre. */
function EnlaceSoporte({ id, nombre }: { id: number; nombre: string | null }) {
  const [abriendo, setAbriendo] = useState(false)
  const [error, setError] = useState(false)
  return (
    <button
      type="button"
      className="inline-flex max-w-full items-center gap-1 text-left text-sm text-primary hover:underline disabled:opacity-60"
      disabled={abriendo}
      title={error ? "No se pudo abrir el archivo" : undefined}
      onClick={() => {
        setAbriendo(true)
        setError(false)
        // Sin try/finally: el React Compiler no soporta esa sintaxis (react-doctor lo bloquea).
        fetchArchivoViewUrl(id)
          .then(({ url }) => { window.open(url, "_blank", "noopener") })
          .catch(() => setError(true))
          .then(() => setAbriendo(false))
      }}
    >
      <span className="truncate">{nombre || `Archivo ${id}`}</span>
      <FileDownloadOutlinedIcon className="size-4 shrink-0" aria-hidden />
    </button>
  )
}

export function ListaSoportes({ soportes }: { soportes: { id: number; nombre: string | null }[] }) {
  if (!soportes.length) return <span className="text-sm text-muted-foreground">Sin soportes</span>
  return (
    <span className="flex flex-col items-start gap-1">
      {soportes.map((s) => <EnlaceSoporte key={s.id} id={s.id} nombre={s.nombre} />)}
    </span>
  )
}

function decisionDe(r: Reclamacion): Decision | null {
  return r.estado === "EN_TRAMITE" ? null : r.estado
}

function DialogoVerReclamacion({ r, onCerrar }: { r: Reclamacion; onCerrar: () => void }) {
  const estado = ESTADO_RECLAMACION[r.estado] ?? ESTADO_RECLAMACION.EN_TRAMITE
  const decision = decisionDe(r)
  // Reclamaciones resueltas antes de M.4.REC.4 no traen `efecto`: se deduce de `afectaResultado`.
  const efecto: EfectoReclamacion = r.efecto ?? (r.afectaResultado ? "CORRECCION_COMPUTO" : "SIN_EFECTO")
  const soportes = r.soportes ?? []
  return (
    <Dialog open onOpenChange={(o) => !o && onCerrar()}>
      <DialogContent showCloseButton={false}>
        <DialogHeader><DialogTitle>Reclamación de {r.reclamante}</DialogTitle></DialogHeader>
        <div className="flex flex-col gap-3">
          <Dato etiqueta="Presentada">{fechaCorta(r.creadoEn)}</Dato>
          <Dato etiqueta="Estado"><Badge variant="soft" color={estado.color}>{estado.label}</Badge></Dato>
          <Dato etiqueta="Motivo">{r.motivo}</Dato>
          <Dato etiqueta="Soportes de la reclamación"><ListaSoportes soportes={soportes.filter((s) => s.tipo === "RECLAMACION")} /></Dato>
          <Dato etiqueta="Responsable">{r.responsable ?? "—"}</Dato>
          {decision && <Dato etiqueta="Decisión">{DECISION_LABEL[decision]}</Dato>}
          {r.respuesta && <Dato etiqueta="Respuesta">{r.respuesta}</Dato>}
          {decision && <Dato etiqueta="Efecto sobre el resultado">{EFECTO_LABEL[efecto]}</Dato>}
          {decision && <Dato etiqueta="Soportes de la decisión"><ListaSoportes soportes={soportes.filter((s) => s.tipo === "DECISION")} /></Dato>}
        </div>
        <DialogFooter><Button onClick={onCerrar}>Cerrar</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/**
 * Regla 7: el Administrador del proceso asigna quién resuelve en lugar del Responsable de reclamaciones
 * cuando este es parte. Se elige entre quienes tienen una función en el proceso; el backend rechaza al
 * reclamante y a candidatos o reclamantes de la elección.
 */
function DialogoSustituto({ proceso, r, onCerrar, onHecho }: { proceso: Proceso; r: Reclamacion; onCerrar: () => void; onHecho: (m: string) => void }) {
  const m = useAccionProceso()
  const [sustituto, setSustituto] = useState("")
  const [error, setError] = useState<string | null>(null)
  const opciones = [...new Map(proceso.funciones.filter((f) => f.nombre !== r.reclamante && f.nombre !== r.responsable)
    .map((f) => [f.usuario, { value: String(f.usuario), label: f.nombre }])).values()]
  return (
    <Dialog open onOpenChange={(o) => !o && !m.isPending && onCerrar()}>
      <DialogContent showCloseButton={false}>
        <DialogHeader><DialogTitle>Asignar sustituto</DialogTitle></DialogHeader>
        {error && <NoticeBanner onClose={() => setError(null)} variant="error" notice={{ id: 0, message: error }} />}
        <Dato etiqueta="Reclamación">{r.reclamante} · {r.motivo}</Dato>
        <Dato etiqueta="Responsable actual">{r.responsable ?? "—"}</Dato>
        <Field variant="outlined">
          <FieldLabel>Sustituto <span className="text-red">*</span></FieldLabel>
          <SelectOpciones value={sustituto} onValueChange={setSustituto} opciones={opciones} />
        </Field>
        <p className="text-xs text-muted-foreground">Quien es parte de la reclamación no la resuelve: la resolverá el sustituto.</p>
        <Pie pendiente={m.isPending} onCerrar={onCerrar}>
          <Button disabled={!sustituto || m.isPending} onClick={() => m.mutate(
            { ruta: `/reclamaciones/${r.id}/sustituto`, metodo: "put", cuerpo: { SUSTITUTO: Number(sustituto) } },
            { onSuccess: () => onHecho("Sustituto asignado."), onError: (x) => setError(getErrorMessage(x)) },
          )}>Asignar sustituto</Button>
        </Pie>
      </DialogContent>
    </Dialog>
  )
}

/** Pie de los diálogos de formulario: nota de obligatorios a la izquierda, Cancelar y el primario a la derecha. */
export function Pie({ pendiente, onCerrar, children }: { pendiente: boolean; onCerrar: () => void; children: React.ReactNode }) {
  return (
    <DialogFooter className="items-center sm:justify-between">
      <p className="text-xs text-muted-foreground">Los campos marcados con <span className="text-red">*</span> son obligatorios</p>
      <div className="flex gap-2">
        <Button variant="outline" color="neutral" disabled={pendiente} onClick={onCerrar}><XIcon data-icon="inline-start" />Cancelar</Button>
        {children}
      </div>
    </DialogFooter>
  )
}

/**
 * Varios soportes (hasta 5, 10 MB cada uno): los elegidos se listan con su ×, y un `CampoArchivo` vacío
 * agrega el siguiente mientras quede cupo.
 */
function CampoSoportes({ id, label, archivos, onChange, disabled }: {
  id: string
  label: string
  archivos: File[]
  onChange: (archivos: File[]) => void
  disabled?: boolean
}) {
  const [error, setError] = useState<string | null>(null)
  return (
    <div className="flex flex-col gap-2">
      {archivos.length > 0 && (
        <ul className="flex flex-col gap-1 text-sm">
          {archivos.map((a, i) => (
            <li key={`${a.name}-${i}`} className="flex items-center gap-2">
              <PaperclipIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              <span className="truncate" title={a.name}>{a.name}</span>
              <Button
                type="button"
                variant="ghost"
                color="neutral"
                size="icon-sm"
                aria-label={`Quitar ${a.name}`}
                disabled={disabled}
                onClick={() => onChange(archivos.filter((_, j) => j !== i))}
              >
                <XIcon />
              </Button>
            </li>
          ))}
        </ul>
      )}
      {archivos.length < MAX_SOPORTES && (
        <CampoArchivo
          id={id}
          label={label}
          archivo={null}
          accept={ACCEPT_SOPORTE}
          descripcion={`Hasta ${MAX_SOPORTES} · 10 MB cada uno`}
          maxMb={MAX_BYTES / 1024 / 1024}
          error={error ?? undefined}
          disabled={disabled}
          onChange={(f) => {
            if (!f) return
            if (f.size > MAX_BYTES) { setError("El archivo supera 10 MB."); return }
            setError(null)
            onChange([...archivos, f])
          }}
        />
      )}
    </div>
  )
}

/** M.4.REC.4 Resolver reclamación: decisión, respuesta, efecto sobre el resultado y soportes de la decisión. */
function DialogoResolver({ r, onCerrar, onHecho }: { r: Reclamacion; onCerrar: () => void; onHecho: (efecto: EfectoReclamacion) => void }) {
  const m = useResolverReclamacion()
  const [decision, setDecision] = useState<Decision | "">("")
  const [efecto, setEfecto] = useState<EfectoReclamacion | "">("")
  const [respuesta, setRespuesta] = useState("")
  const [soportes, setSoportes] = useState<File[]>([])
  const [error, setError] = useState<string | null>(null)
  const rechazada = decision === "RECHAZADA"
  const invalido = !decision || !efecto || !respuesta.trim() || (rechazada && efecto !== "SIN_EFECTO")
  const soportesReclamacion = (r.soportes ?? []).filter((s) => s.tipo === "RECLAMACION")
  return (
    <Dialog open onOpenChange={(o) => !o && !m.isPending && onCerrar()}>
      <DialogContent showCloseButton={false} className="sm:max-w-2xl">
        <DialogHeader><DialogTitle>Resolver reclamación — {r.reclamante}</DialogTitle></DialogHeader>
        {error && <NoticeBanner onClose={() => setError(null)} variant="error" notice={{ id: 0, message: error }} />}
        <div className="grid gap-4 sm:grid-cols-2">
          <SoloLectura id="resolver-reclamacion" label="Reclamación" value={`${r.motivo} · presentada ${fecha(r.creadoEn)}`} />
          <Dato etiqueta="Soportes"><ListaSoportes soportes={soportesReclamacion} /></Dato>
        </div>
        <MarcoOpciones id="resolver-decision" label="Decisión" required>
          <RadioGroup
            aria-labelledby="resolver-decision-label"
            className="flex flex-wrap gap-x-6"
            value={decision}
            disabled={m.isPending}
            onValueChange={(x) => {
              setDecision(x as Decision)
              // Una reclamación rechazada no cambia el resultado (M.4.REC.4).
              if (x === "RECHAZADA") setEfecto("SIN_EFECTO")
            }}
          >
            {(Object.keys(DECISION_LABEL) as Decision[]).map((k) => (
              <label key={k} className="flex items-center gap-2"><RadioGroupItem value={k} /> {DECISION_LABEL[k]}</label>
            ))}
          </RadioGroup>
        </MarcoOpciones>
        <Field variant="outlined">
          <FieldLabel htmlFor="resolver-respuesta">Respuesta <span className="text-red">*</span></FieldLabel>
          <Textarea placeholder="Agregar" id="resolver-respuesta" className={TEXTAREA_OUTLINED} maxLength={1000} value={respuesta} disabled={m.isPending} onChange={(x) => setRespuesta(x.target.value)} />
          <CharacterCounter value={respuesta} max={1000} />
        </Field>
        <MarcoOpciones id="resolver-efecto" label="Efecto sobre el resultado" required contentClassName="flex-col items-start">
          <RadioGroup aria-labelledby="resolver-efecto-label" value={efecto} disabled={m.isPending} onValueChange={(x) => setEfecto(x as EfectoReclamacion)}>
            <label className="flex items-center gap-2"><RadioGroupItem value="SIN_EFECTO" /> Sin efecto</label>
            <label className="flex items-center gap-2">
              <RadioGroupItem value="CORRECCION_COMPUTO" disabled={rechazada} /> Corrección de cómputo
              {r.actaSiguiente != null && <Badge variant="soft" color="info">Acta v{r.actaSiguiente}</Badge>}
            </label>
            <label className="flex items-center gap-2">
              <RadioGroupItem value="REPETIR_VOTACION" disabled={rechazada} /> Repetir la votación
              <span className="text-muted-foreground">(crea una elección vinculada)</span>
            </label>
            <label className="flex items-center gap-2">
              <RadioGroupItem value="ANULAR_ELECCION" disabled={rechazada} /> Anular la elección
              <span className="text-muted-foreground">(solicita al Administrador del establecimiento)</span>
            </label>
          </RadioGroup>
        </MarcoOpciones>
        <CampoSoportes id="resolver-soportes" label="Soportes de la decisión" archivos={soportes} onChange={setSoportes} disabled={m.isPending} />
        <Pie pendiente={m.isPending} onCerrar={onCerrar}>
          <Button
            disabled={invalido || m.isPending}
            onClick={() => {
              if (!decision || !efecto) return
              m.mutate(
                { reclamacion: r.id, decision, efecto, respuesta: respuesta.trim(), soportes },
                { onSuccess: () => onHecho(efecto), onError: (x) => setError(getErrorMessage(x)) },
              )
            }}
          >
            Registrar decisión
          </Button>
        </Pie>
      </DialogContent>
    </Dialog>
  )
}

// ── formalización ─────────────────────────────────────────────────────────

/**
 * Estado de la designación (Regla 52): el que calcula el servidor o, en respuestas anteriores, el de la
 * última novedad; sin novedades queda pendiente de aceptación.
 */
function estadoDesignacion(d: Designacion): EstadoDesignacion {
  if (d.estado) return d.estado
  const ultima = d.novedades.at(-1)?.tipo
  if (ultima === "ACEPTACION") return "ACEPTO"
  if (ultima === "RENUNCIA") return "RENUNCIO"
  if (ultima === "REEMPLAZO") return "REEMPLAZADA"
  if (ultima === "VACANCIA") return "VACANTE"
  return "PENDIENTE"
}

const ESTADO_DESIGNACION: Record<EstadoDesignacion, { label: string; color: "warning" | "success" | "neutral" }> = {
  PENDIENTE: { label: "Pend. aceptación", color: "warning" },
  ACEPTO: { label: "Aceptó", color: "success" },
  RENUNCIO: { label: "Renunció", color: "neutral" },
  REEMPLAZADA: { label: "Renunció · reemplazada", color: "neutral" },
  VACANTE: { label: "Vacante", color: "neutral" },
}

/** Filtro de Estado: «Renunció» incluye las reemplazadas. */
type FiltroEstado = "" | "PENDIENTE" | "ACEPTO" | "RENUNCIO" | "VACANTE"
const FILTRO_ESTADO_LABEL: Record<Exclude<FiltroEstado, "">, string> = {
  PENDIENTE: "Pend. aceptación",
  ACEPTO: "Aceptó",
  RENUNCIO: "Renunció",
  VACANTE: "Vacante",
}

const TIPO_NOVEDAD_LABEL: Record<string, string> = {
  ACEPTACION: "Aceptación",
  RENUNCIA: "Renuncia",
  REEMPLAZO: "Reemplazo",
  VACANCIA: "Vacancia",
}

const condicionLabel = (d: Designacion) => (d.condicion === "SUPLENTE" ? "Suplente" : "Titular")
const cargoDe = (d: Designacion, e: EleccionProceso) => d.cargo || e.nombre

function vigencia(d: Designacion) {
  if (!d.desde) return "—"
  return `${fecha(d.desde)} – ${d.hasta ? fecha(d.hasta) : "…"}`
}

type Novedad = { d: Designacion; tipo: "ACEPTACION" | "RENUNCIA" | "REEMPLAZO_VACANCIA" | "HISTORIAL" }

/** M.4.REC.5 Formalización: acta definitiva vigente y designaciones con sus novedades. */
function Formalizacion({ e, responsable }: { e: EleccionProceso; responsable: boolean }) {
  const q = useDesignacionesQuery(e.id)
  const actas = useActasQuery(e.id)
  const descargar = useDescargarActa()
  const { notify } = useNotify()
  const [abierto, setAbierto] = useState<Novedad | null>(null)
  const [busqueda, setBusqueda] = useState("")
  const [estado, setEstado] = useState<FiltroEstado>("")
  const [borrador, setBorrador] = useState<FiltroEstado>("")
  const [filtrosAbiertos, setFiltrosAbiertos] = useState(false)
  const definitiva = actas.data?.filter((a) => a.tipo === "DEFINITIVA").sort((a, b) => b.version - a.version)[0]
  const designaciones = q.data ?? []
  const texto = busqueda.trim().toLocaleLowerCase("es")
  const filas = designaciones.filter((d) => {
    const est = estadoDesignacion(d)
    if (estado && (estado === "RENUNCIO" ? est !== "RENUNCIO" && est !== "REEMPLAZADA" : est !== estado)) return false
    return !texto || `${d.nombre} ${cargoDe(d, e)}`.toLocaleLowerCase("es").includes(texto)
  })
  const hecho = (m: string) => { setAbierto(null); notify(m) }
  return (
    <section className="flex flex-col gap-3 border-t pt-4">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-sm font-medium">Formalización · {e.nombre}</h3>
        {definitiva && <Badge variant="soft" color="success">Acta definitiva v{definitiva.version}</Badge>}
        {definitiva && (
          <Button
            className="ml-auto"
            variant="outline"
            color="neutral"
            disabled={descargar.isPending}
            onClick={() => descargar.mutate(
              { eleccion: e.id, acta: definitiva.id },
              { onError: (x) => notify(getErrorMessage(x), { variant: "error" }) },
            )}
          >
            <FileTextIcon data-icon="inline-start" />Ver acta
          </Button>
        )}
      </div>
      {q.isPending ? <Spinner /> : !designaciones.length ? (
        <p className="text-sm text-muted-foreground">Aún no hay acta definitiva ni designaciones formalizadas.</p>
      ) : (
        <>
          <SearchQueryBar
            id="designaciones-q"
            label="Buscar por persona o cargo"
            placeholder="Buscar"
            value={busqueda}
            onValueChange={setBusqueda}
            onClearAll={() => { setBusqueda(""); setEstado(""); setBorrador(""); setFiltrosAbiertos(false) }}
            onClearFilters={() => { setEstado(""); setBorrador(""); setFiltrosAbiertos(false) }}
            activeFilterCount={(estado ? 1 : 0) + (busqueda ? 1 : 0)}
            badgeCount={estado ? 1 : 0}
            open={filtrosAbiertos}
            onOpenChange={(o) => { if (o) setBorrador(estado); setFiltrosAbiertos(o) }}
            onApply={() => { setEstado(borrador); setFiltrosAbiertos(false) }}
            size="sm"
          >
            <div className="flex flex-col gap-3 px-4">
              <Field variant="outlined">
                <FieldLabel htmlFor="designaciones-estado">Estado</FieldLabel>
                <SelectOpciones
                  id="designaciones-estado"
                  value={borrador}
                  onValueChange={(x) => setBorrador(x as FiltroEstado)}
                  opciones={[
                    { value: "", label: "Todos" },
                    ...(Object.keys(FILTRO_ESTADO_LABEL) as Exclude<FiltroEstado, "">[]).map((k) => ({ value: k, label: FILTRO_ESTADO_LABEL[k] })),
                  ]}
                />
              </Field>
            </div>
          </SearchQueryBar>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Persona</TableHead>
                <TableHead>Cargo</TableHead>
                <TableHead>Condición</TableHead>
                <TableHead>Vigencia</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="w-36" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {!filas.length && <TableRow><TableCell colSpan={6} className="text-muted-foreground">Sin resultados.</TableCell></TableRow>}
              {filas.map((d) => {
                const est = estadoDesignacion(d)
                const badge = ESTADO_DESIGNACION[est]
                return (
                  <TableRow key={d.id}>
                    <TableCell>
                      <p>{d.nombre}</p>
                      {est === "RENUNCIO" && <Badge variant="soft" color="warning" className="mt-1">Reemplazo o vacancia pendiente</Badge>}
                    </TableCell>
                    <TableCell>{cargoDe(d, e)}</TableCell>
                    <TableCell>{condicionLabel(d)}</TableCell>
                    <TableCell className="tabular-nums">{vigencia(d)}</TableCell>
                    <TableCell><Badge variant="soft" color={badge.color}>{badge.label}</Badge></TableCell>
                    <TableCell className="text-right">
                      {responsable && est === "PENDIENTE" && (
                        <Accion etiqueta="Registrar aceptación" onClick={() => setAbierto({ d, tipo: "ACEPTACION" })}><CheckIcon /></Accion>
                      )}
                      {responsable && (est === "PENDIENTE" || est === "ACEPTO") && (
                        <Accion etiqueta="Registrar renuncia" onClick={() => setAbierto({ d, tipo: "RENUNCIA" })}><UserMinusIcon /></Accion>
                      )}
                      {responsable && est === "RENUNCIO" && (
                        <Accion etiqueta="Registrar reemplazo o vacancia" onClick={() => setAbierto({ d, tipo: "REEMPLAZO_VACANCIA" })}><UserSwitchIcon /></Accion>
                      )}
                      <Accion etiqueta="Ver historial" onClick={() => setAbierto({ d, tipo: "HISTORIAL" })}><ClockCounterClockwiseIcon /></Accion>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>La designación no concede roles ni permisos en la plataforma.</span>
            <span>{filas.length} {filas.length === 1 ? "designación" : "designaciones"}</span>
          </div>
        </>
      )}
      {(abierto?.tipo === "ACEPTACION" || abierto?.tipo === "RENUNCIA") && (
        <DialogoAceptacionRenuncia d={abierto.d} e={e} tipo={abierto.tipo} onCerrar={() => setAbierto(null)} onHecho={hecho} />
      )}
      {abierto?.tipo === "REEMPLAZO_VACANCIA" && (
        <DialogoReemplazoVacancia
          d={abierto.d}
          e={e}
          // Solo suplentes vigentes de la misma elección (el servidor valida lo mismo).
          suplentes={designaciones.filter((x) => x.id !== abierto.d.id && x.condicion === "SUPLENTE" && ["PENDIENTE", "ACEPTO"].includes(estadoDesignacion(x)))}
          onCerrar={() => setAbierto(null)}
          onHecho={hecho}
        />
      )}
      {abierto?.tipo === "HISTORIAL" && <DialogoHistorial d={abierto.d} onCerrar={() => setAbierto(null)} />}
    </section>
  )
}

function CampoFecha({ id, label, value, onChange, disabled }: { id: string; label: string; value: string; onChange: (v: string) => void; disabled?: boolean }) {
  return (
    <Field variant="outlined">
      <FieldLabel htmlFor={id}>{label} <span className="text-red">*</span></FieldLabel>
      <DatePicker id={id} value={value ? parseISO(value) : undefined} onChange={(d) => onChange(d ? format(d, "yyyy-MM-dd") : "")} disabled={disabled} />
    </Field>
  )
}

function CampoTexto({ id, label, required, value, onChange, disabled }: { id: string; label: string; required?: boolean; value: string; onChange: (v: string) => void; disabled?: boolean }) {
  return (
    <Field variant="outlined">
      <FieldLabel htmlFor={id}>{label}{required && <> <span className="text-red">*</span></>}</FieldLabel>
      <Textarea placeholder="Agregar" id={id} className={TEXTAREA_OUTLINED} maxLength={500} value={value} disabled={disabled} onChange={(x) => onChange(x.target.value)} />
      <CharacterCounter value={value} max={500} />
    </Field>
  )
}

const hoy = () => format(new Date(), "yyyy-MM-dd")

/** M.4.REC.6 / M.4.REC.7: aceptación (soporte y observación opcionales) o renuncia (soporte y motivo obligatorios). */
function DialogoAceptacionRenuncia({ d, e, tipo, onCerrar, onHecho }: {
  d: Designacion
  e: EleccionProceso
  tipo: "ACEPTACION" | "RENUNCIA"
  onCerrar: () => void
  onHecho: (m: string) => void
}) {
  const m = useNovedadDesignacion()
  const renuncia = tipo === "RENUNCIA"
  const [fechaNovedad, setFechaNovedad] = useState(hoy())
  const [soporte, setSoporte] = useState<File | null>(null)
  const [texto, setTexto] = useState("")
  const [error, setError] = useState<string | null>(null)
  const invalido = !fechaNovedad || (renuncia && (!soporte || !texto.trim()))
  const titulo = renuncia ? "Registrar renuncia" : "Registrar aceptación del cargo"
  return (
    <Dialog open onOpenChange={(o) => !o && !m.isPending && onCerrar()}>
      <DialogContent showCloseButton={false} className="sm:max-w-2xl">
        <DialogHeader><DialogTitle>{titulo}</DialogTitle></DialogHeader>
        {error && <NoticeBanner onClose={() => setError(null)} variant="error" notice={{ id: 0, message: error }} />}
        <div className="grid gap-4 sm:grid-cols-2">
          <SoloLectura id="novedad-persona" label="Persona" value={d.nombre} />
          <SoloLectura id="novedad-cargo" label="Cargo" value={`${cargoDe(d, e)} · ${condicionLabel(d)}`} />
          <CampoFecha id="novedad-fecha" label={renuncia ? "Fecha de la renuncia" : "Fecha de aceptación"} value={fechaNovedad} onChange={setFechaNovedad} disabled={m.isPending} />
          <CampoArchivo
            id="novedad-soporte"
            label="Soporte"
            required={renuncia}
            descripcion={renuncia ? "Carta de renuncia" : undefined}
            archivo={soporte}
            onChange={setSoporte}
            accept={ACCEPT_SOPORTE}
            maxMb={MAX_BYTES / 1024 / 1024}
            disabled={m.isPending}
          />
        </div>
        <CampoTexto id="novedad-texto" label={renuncia ? "Motivo" : "Observación"} required={renuncia} value={texto} onChange={setTexto} disabled={m.isPending} />
        <Pie pendiente={m.isPending} onCerrar={onCerrar}>
          <Button disabled={invalido || m.isPending} onClick={() => m.mutate(
            { designacion: d.id, tipo, fecha: fechaNovedad, detalle: texto.trim() || null, suplente: null, soporte },
            { onSuccess: () => onHecho(renuncia ? "Renuncia registrada." : "Aceptación registrada."), onError: (x) => setError(getErrorMessage(x)) },
          )}>{renuncia ? "Registrar renuncia" : "Registrar aceptación"}</Button>
        </Pie>
      </DialogContent>
    </Dialog>
  )
}

/** M.4.REC.8 / 8a: reemplazar al titular que renunció por un suplente, o declarar la vacancia. */
function DialogoReemplazoVacancia({ d, e, suplentes, onCerrar, onHecho }: {
  d: Designacion
  e: EleccionProceso
  suplentes: Designacion[]
  onCerrar: () => void
  onHecho: (m: string) => void
}) {
  const m = useNovedadDesignacion()
  const [accion, setAccion] = useState<Extract<TipoNovedad, "REEMPLAZO" | "VACANCIA">>(suplentes.length ? "REEMPLAZO" : "VACANCIA")
  const [suplente, setSuplente] = useState("")
  const [fechaNovedad, setFechaNovedad] = useState(hoy())
  const [soporte, setSoporte] = useState<File | null>(null)
  const [motivo, setMotivo] = useState("")
  const [error, setError] = useState<string | null>(null)
  const vacancia = accion === "VACANCIA"
  const invalido = !fechaNovedad || (vacancia ? !soporte || !motivo.trim() : !suplente)
  return (
    <Dialog open onOpenChange={(o) => !o && !m.isPending && onCerrar()}>
      <DialogContent showCloseButton={false} className="sm:max-w-2xl">
        <DialogHeader><DialogTitle>{vacancia ? "Declarar vacancia" : "Registrar reemplazo"}</DialogTitle></DialogHeader>
        {error && <NoticeBanner onClose={() => setError(null)} variant="error" notice={{ id: 0, message: error }} />}
        <SoloLectura id="reemplazo-titular" label="Titular que renunció" value={`${d.nombre} · ${cargoDe(d, e)}`} />
        <MarcoOpciones id="reemplazo-accion" label="Acción" required>
          <RadioGroup
            aria-labelledby="reemplazo-accion-label"
            className="flex flex-wrap gap-x-6"
            value={accion}
            disabled={m.isPending}
            onValueChange={(x) => setAccion(x as typeof accion)}
          >
            <label className="flex items-center gap-2"><RadioGroupItem value="REEMPLAZO" disabled={!suplentes.length} /> Reemplazar por el suplente</label>
            <label className="flex items-center gap-2"><RadioGroupItem value="VACANCIA" /> Declarar vacancia</label>
          </RadioGroup>
        </MarcoOpciones>
        <div className="grid gap-4 sm:grid-cols-2">
          {!vacancia && (
            <Field variant="outlined">
              <FieldLabel htmlFor="reemplazo-suplente">Suplente que asume <span className="text-red">*</span></FieldLabel>
              <SelectOpciones
                id="reemplazo-suplente"
                value={suplente}
                onValueChange={setSuplente}
                disabled={m.isPending}
                opciones={suplentes.map((s) => ({ value: String(s.id), label: s.nombre }))}
              />
              {!suplentes.length && <FieldError>No hay suplentes vigentes en esta elección.</FieldError>}
            </Field>
          )}
          <CampoFecha id="reemplazo-fecha" label={vacancia ? "Vacante desde" : "Vigente desde"} value={fechaNovedad} onChange={setFechaNovedad} disabled={m.isPending} />
          <CampoArchivo
            id="reemplazo-soporte"
            label="Soporte"
            required={vacancia}
            archivo={soporte}
            onChange={setSoporte}
            accept={ACCEPT_SOPORTE}
            maxMb={MAX_BYTES / 1024 / 1024}
            disabled={m.isPending}
          />
        </div>
        {vacancia && <CampoTexto id="reemplazo-motivo" label="Motivo" required value={motivo} onChange={setMotivo} disabled={m.isPending} />}
        <Pie pendiente={m.isPending} onCerrar={onCerrar}>
          <Button
            color={vacancia ? "destructive" : "primary"}
            disabled={invalido || m.isPending}
            onClick={() => m.mutate(
              {
                designacion: d.id,
                tipo: accion,
                fecha: fechaNovedad,
                detalle: vacancia ? motivo.trim() : null,
                suplente: vacancia ? null : Number(suplente),
                soporte,
              },
              { onSuccess: () => onHecho(vacancia ? "Vacancia declarada." : "Reemplazo registrado."), onError: (x) => setError(getErrorMessage(x)) },
            )}
          >
            {vacancia ? "Declarar vacancia" : "Registrar reemplazo"}
          </Button>
        </Pie>
      </DialogContent>
    </Dialog>
  )
}

function DialogoHistorial({ d, onCerrar }: { d: Designacion; onCerrar: () => void }) {
  return (
    <Dialog open onOpenChange={(o) => !o && onCerrar()}>
      <DialogContent showCloseButton={false} className="sm:max-w-3xl">
        <DialogHeader><DialogTitle>Historial de {d.nombre}</DialogTitle></DialogHeader>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Fecha</TableHead>
              <TableHead>Novedad</TableHead>
              <TableHead>Detalle</TableHead>
              <TableHead>Suplente</TableHead>
              <TableHead>Soporte</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {!d.novedades.length && <TableRow><TableCell colSpan={5} className="text-muted-foreground">Sin novedades registradas.</TableCell></TableRow>}
            {d.novedades.map((n, i) => (
              <TableRow key={`${n.creadoEn}-${i}`}>
                <TableCell className="tabular-nums">{n.fecha ? fecha(n.fecha) : fechaCorta(n.creadoEn)}</TableCell>
                <TableCell>{TIPO_NOVEDAD_LABEL[n.tipo] ?? n.tipo}</TableCell>
                <TableCell className="max-w-xs whitespace-pre-wrap">{n.detalle || "—"}</TableCell>
                <TableCell>{n.suplente ?? "—"}</TableCell>
                <TableCell>{n.soporte ? <EnlaceSoporte id={n.soporte.id} nombre={n.soporte.nombre} /> : "—"}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <DialogFooter><Button onClick={onCerrar}>Cerrar</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
