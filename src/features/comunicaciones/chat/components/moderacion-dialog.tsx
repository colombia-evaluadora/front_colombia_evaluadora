import { useId, useState } from "react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { CharacterCounter } from "@/components/ui/character-counter"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field"
import { Textarea, TEXTAREA_OUTLINED } from "@/components/ui/textarea"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Switch } from "@/components/ui/switch"
import { DatePicker } from "@/components/date-picker"
import { useEstablishmentsOptionsQuery } from "@/features/establishment/institution/api/query/use-establishments-options"
import {
  ArrowCounterClockwiseIcon,
  ControlPointIcon,
  DotsThreeVerticalIcon,
  GearIcon,
  InfoIcon,
  ProhibitIcon,
  WarningIcon,
  XIcon,
} from "@/components/ui/icons"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { AccionesFila } from "@/components/acciones-fila"
import { MarcoOpciones } from "@/components/marco-opciones"
import { useAuth } from "@/features/auth/hooks/use-auth"
import { usePersonasQuery } from "@/features/comunicaciones/chat/api/query/use-personas-query"
import { etiquetaOrigen, etiquetaSedes } from "@/features/comunicaciones/chat/lib/suspension-mensajeria"
import { useChatAccess } from "@/features/comunicaciones/chat/api/use-chat-access"
import { getErrorMessage } from "@/lib/api-client"
import { cn } from "@/lib/utils"
import {
  useConfiguracionQuery,
  useGuardarConfiguracion,
  useLevantarParticipantes,
  useLevantarSuspension,
  useMensajesReportadosQuery,
  useParticipantesReporteQuery,
  useReportarConversacion,
  useReportesQuery,
  useRevisarReporte,
  useSedesPersonaQuery,
  useSuspender,
  useSuspenderParticipantes,
  useSuspensionesQuery,
  type ParticipanteReportado,
  type SuspensionMensajeria,
} from "@/features/comunicaciones/chat/api/use-moderacion"
import { textoPlano } from "@/features/comunicaciones/chat/lib/menciones"
import { pestanasModeracion, type PestanaModeracion as Pestana } from "@/features/comunicaciones/chat/lib/pestanas-moderacion"

const MAX_MOTIVO = 500

function Motivo({ valor, onCambiar, placeholder }: { valor: string; onCambiar: (v: string) => void; placeholder: string }) {
  const id = useId()
  return (
    <Field variant="outlined">
      <FieldLabel htmlFor={id}>
        Motivo<span className="text-red">*</span>
      </FieldLabel>
      <Textarea
        id={id}
        value={valor}
        maxLength={MAX_MOTIVO}
        rows={3}
        placeholder={placeholder}
        onChange={(e) => onCambiar(e.target.value)}
        className={TEXTAREA_OUTLINED}
      />
      <CharacterCounter value={valor} max={MAX_MOTIVO} />
    </Field>
  )
}

/** M.2.MOD.1: disponible para cualquier participante. */
export function ReportarDialog({
  conversacionId,
  nombre,
  open,
  onClose,
  onReportada,
}: {
  conversacionId: number
  nombre: string
  open: boolean
  onClose: () => void
  onReportada: () => void
}) {
  const [motivo, setMotivo] = useState("")
  const reportar = useReportarConversacion()
  return (
    <Dialog open={open} onOpenChange={(o) => !o && !reportar.isPending && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Reportar conversación — {nombre}</DialogTitle>
          <DialogDescription>Avisaremos al Supervisor de sede, que podrá leer esta conversación.</DialogDescription>
        </DialogHeader>
        {reportar.isError && <p role="alert" className="text-sm text-red">{getErrorMessage(reportar.error)}</p>}
        <Motivo valor={motivo} onCambiar={setMotivo} placeholder="Describa lo que ocurrió" />
        <DialogFooter>
          <Button variant="outline" color="neutral" disabled={reportar.isPending} onClick={onClose}>
            <XIcon data-icon="inline-start" />
            Cancelar
          </Button>
          <Button
            disabled={!motivo.trim() || reportar.isPending}
            onClick={() =>
              reportar.mutate({ conversacionId, motivo: motivo.trim() }, { onSuccess: () => { setMotivo(""); onReportada() } })
            }
          >
            Reportar conversación
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/**
 * Opción de la vista de mensajería (Guía M.2.MOD.1). PROVISIONAL: Supervisor de sede = coordinador,
 * Administrador del establecimiento = rector. Reportes: solo el Supervisor de sede (`puedeRevisarReportes`,
 * en su alcance; el rector ya no los ve). Suspensiones y Configuración: solo el Administrador; el
 * Supervisor de sede suspende desde la conversación reportada (Comunicaciones 4.7).
 */
export function ModeracionDialog({
  open,
  onClose,
  esAdministrador,
  puedeSuspender,
  puedeRevisarReportes,
  reporteResaltado,
}: {
  open: boolean
  onClose: () => void
  esAdministrador: boolean
  puedeSuspender: boolean
  puedeRevisarReportes: boolean
  reporteResaltado?: number
}) {
  const pestanas = pestanasModeracion({ esAdministrador, puedeSuspender, puedeRevisarReportes })
  const [elegida, setPestana] = useState<Pestana | null>(null)
  // La política llega después de montar: sin elección propia, la primera pestaña disponible.
  const pestana = elegida && pestanas.some(([id]) => id === elegida) ? elegida : pestanas[0]?.[0]
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Moderación de la mensajería</DialogTitle>
        </DialogHeader>
        <div role="tablist" className="flex flex-wrap gap-1 border-b pb-2">
          {pestanas.map(([id, etiqueta]) => (
            <Button key={id} role="tab" aria-selected={pestana === id} size="sm" variant={pestana === id ? "soft" : "ghost"} onClick={() => setPestana(id)}>
              {etiqueta}
            </Button>
          ))}
        </div>
        <div className="max-h-[60vh] overflow-y-auto">
          {pestana === "reportes" && <Reportes activo={open} puedeSuspender={puedeSuspender} resaltado={reporteResaltado} />}
          {pestana === "suspensiones" && <Suspensiones activo={open} />}
          {pestana === "configuracion" && <Configuracion activo={open} />}
        </div>
      </DialogContent>
    </Dialog>
  )
}

const fechaCorta = (iso: string) => new Date(iso).toLocaleString("es-CO", { dateStyle: "short", timeStyle: "short" })

/**
 * Bandeja del Supervisor de sede. Al abrir un reporte se ve la conversación reportada (M.2.BAN.2a): el
 * aviso «Conversación reportada por X», sus mensajes en solo lectura y el menú ⁞ con Suspender
 * participantes y Levantar suspensión (Comunicaciones 4.7). Solo por ahí suspende el Supervisor.
 */
function Reportes({ activo, puedeSuspender, resaltado }: { activo: boolean; puedeSuspender: boolean; resaltado?: number }) {
  const reportes = useReportesQuery(activo)
  const [elegido, setElegido] = useState<number | null>(null)
  const revisar = useRevisarReporte()
  const mensajes = useMensajesReportadosQuery(elegido)
  const [dialogo, setDialogo] = useState<"suspender" | "levantar" | null>(null)
  const participantes = useParticipantesReporteQuery(elegido != null && puedeSuspender ? elegido : null)
  if (reportes.isPending) return <p className="p-3 text-sm text-muted-foreground">Cargando…</p>
  if (reportes.isError) return <p role="alert" className="text-sm text-red">{getErrorMessage(reportes.error)}</p>
  if (reportes.data.length === 0) return <p className="p-3 text-sm text-muted-foreground">No hay conversaciones reportadas.</p>
  const lista = participantes.data ?? []
  const haySuspendidos = lista.some((p) => p.suspendido)
  return (
    <ul className="space-y-2">
      {reportes.data.map((r) => (
        <li
          key={r.id}
          aria-current={resaltado === r.id ? "true" : undefined}
          className={cn("rounded-lg border p-3 text-sm", resaltado === r.id && "border-primary ring-1 ring-primary")}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-medium">{r.conversacion}</span>
            <span className="text-xs text-muted-foreground">
              {r.reportante} · {fechaCorta(r.fecha)} · {r.estado === "PENDIENTE" ? "Pendiente" : "Revisado"}
            </span>
          </div>
          <p className="mt-1">{r.motivo}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={() => setElegido(elegido === r.id ? null : r.id)}>
              {elegido === r.id ? "Cerrar conversación" : "Ver conversación"}
            </Button>
            {r.estado === "PENDIENTE" && (
              <Button size="sm" variant="ghost" disabled={revisar.isPending} onClick={() => revisar.mutate(r.id)}>
                Marcar revisado
              </Button>
            )}
          </div>
          {revisar.isError && <p role="alert" className="text-sm text-red">{getErrorMessage(revisar.error)}</p>}
          {elegido === r.id && (
            <div className="mt-3 space-y-2 border-t pt-3">
              <p role="status" className="flex items-start gap-2 rounded-md border border-blue-stroke bg-blue-22 px-3 py-2 text-sm">
                <InfoIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-blue" />
                Conversación reportada por {r.reportante}. Usted ve solo esta conversación.
              </p>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-medium">{r.conversacion}</p>
                  {lista.length > 0 && (
                    <p className="truncate text-xs text-muted-foreground">
                      {lista.map((p) => p.nombre + (p.suspendido ? " (suspendido)" : "")).join(" · ")}
                    </p>
                  )}
                </div>
                {puedeSuspender && (
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      aria-label="Opciones de la conversación reportada"
                      title="Opciones"
                      className="grid size-8 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
                    >
                      <DotsThreeVerticalIcon className="size-5" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-72">
                      <DropdownMenuItem variant="destructive" disabled={lista.length === 0} onClick={() => setDialogo("suspender")}>
                        <ProhibitIcon data-icon="inline-start" />
                        Suspender participantes
                      </DropdownMenuItem>
                      <DropdownMenuItem disabled={!haySuspendidos} onClick={() => setDialogo("levantar")}>
                        <ArrowCounterClockwiseIcon data-icon="inline-start" />
                        Levantar suspensión
                      </DropdownMenuItem>
                      <p className="flex items-start gap-2 border-t px-2 pt-2 pb-1 text-xs text-muted-foreground">
                        <InfoIcon aria-hidden className="mt-0.5 size-3.5 shrink-0" />
                        Suspender impide iniciar conversaciones y enviar mensajes de cualquier tipo en su sede; la
                        persona sigue recibiendo y leyendo.
                      </p>
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </div>
              <div className="space-y-2" aria-label="Conversación reportada, solo lectura">
                {mensajes.isError && <p role="alert" className="text-sm text-red">{getErrorMessage(mensajes.error)}</p>}
                {(mensajes.data ?? []).map((m) => (
                  <p key={m.id}>
                    <span className="font-medium">{m.autor.nombre}</span>{" "}
                    <span className="text-xs text-muted-foreground">{fechaCorta(m.fecha)}</span>
                    <br />
                    {m.eliminado ? <em>Mensaje retirado por el remitente</em> : textoPlano(m.texto, m.menciones)}
                  </p>
                ))}
              </div>
            </div>
          )}
          {dialogo && elegido === r.id && (
            <ParticipantesDialog
              modo={dialogo}
              reporteId={r.id}
              participantes={dialogo === "suspender" ? lista : lista.filter((p) => p.suspendido)}
              onClose={() => setDialogo(null)}
            />
          )}
        </li>
      ))}
    </ul>
  )
}

/**
 * M.2.MOD.2a (Suspender participantes) y M.2.MOD.3b (Levantar suspensión): casillas con los
 * participantes y motivo obligatorio. Al suspender, los ya suspendidos aparecen marcados y no se eligen.
 */
export function ParticipantesDialog({
  modo,
  reporteId,
  participantes,
  onClose,
}: {
  modo: "suspender" | "levantar"
  reporteId: number
  participantes: ParticipanteReportado[]
  onClose: () => void
}) {
  const [marcados, setMarcados] = useState<number[]>([])
  const [motivo, setMotivo] = useState("")
  const suspender = useSuspenderParticipantes()
  const levantar = useLevantarParticipantes()
  const accion = modo === "suspender" ? suspender : levantar
  const id = useId()
  const suspendiendo = modo === "suspender"
  return (
    <Dialog open onOpenChange={(o) => !o && !accion.isPending && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{suspendiendo ? "Suspender participantes" : "Levantar suspensión"}</DialogTitle>
          <DialogDescription>
            {suspendiendo
              ? "Quienes marque no podrán iniciar conversaciones ni enviar mensajes de ningún tipo en las sedes que usted supervisa de esta conversación. Seguirán recibiendo y leyendo mensajes."
              : "Los participantes que marque volverán a poder iniciar conversaciones y enviar mensajes en las sedes que usted supervisa de esta conversación."}
          </DialogDescription>
        </DialogHeader>
        {accion.isError && <p role="alert" className="text-sm text-red">{getErrorMessage(accion.error)}</p>}
        <MarcoOpciones
          id={`${id}-participantes`}
          label={suspendiendo ? "Participantes" : "Participantes suspendidos"}
          required
          contentClassName="flex-col items-start"
        >
          {/* M.2.MOD.3b: al levantar solo se listan los suspendidos, con la etiqueta «Suspendido». */}
          {(suspendiendo ? participantes : participantes.filter((p) => p.suspendido)).map((p) => {
            const yaSuspendido = suspendiendo && p.suspendido
            return (
              <label key={p.id} className={cn("flex items-center gap-2 text-sm", yaSuspendido && "opacity-60")}>
                <Checkbox
                  checked={yaSuspendido || marcados.includes(p.id)}
                  disabled={yaSuspendido}
                  onCheckedChange={(c) =>
                    setMarcados((prev) => (c === true ? [...prev, p.id] : prev.filter((x) => x !== p.id)))
                  }
                />
                {p.nombre}
                {/* M.2.MOD.3: rol y quién reportó junto al nombre. */}
                {(p.perfil || p.reporto) && (
                  <span className="text-xs text-muted-foreground">
                    ({[p.perfil ? p.perfil.charAt(0) + p.perfil.slice(1).toLowerCase() : null, p.reporto ? "reportó" : null]
                      .filter(Boolean)
                      .join(" · ")})
                  </span>
                )}
                {yaSuspendido && <span className="text-xs text-muted-foreground">(ya suspendido)</span>}
                {!suspendiendo && (
                  <Badge variant="soft" color="warning">
                    Suspendido
                  </Badge>
                )}
              </label>
            )
          })}
        </MarcoOpciones>
        <Motivo valor={motivo} onCambiar={setMotivo} placeholder="Describa el motivo" />
        <DialogFooter className="items-center">
          <p className="mr-auto text-xs text-muted-foreground">Los campos marcados con * son obligatorios</p>
          <Button variant="outline" color="neutral" disabled={accion.isPending} onClick={onClose}>
            <XIcon data-icon="inline-start" />
            Cancelar
          </Button>
          <Button
            color={suspendiendo ? "destructive" : "primary"}
            disabled={marcados.length === 0 || !motivo.trim() || accion.isPending}
            onClick={() => accion.mutate({ reporteId, usuarios: marcados, motivo: motivo.trim() }, { onSuccess: onClose })}
          >
            {suspendiendo ? "Suspender" : "Levantar suspensión"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/**
 * Botón de la ficha de la persona en el chat: solo el Administrador del establecimiento, que suspende
 * sin reporte (4.7). Abre el formulario Suspender mensajería con la persona ya elegida.
 */
export function SuspenderPersona({ persona }: { persona: { id: number; nombre: string; rol?: string } }) {
  const { puedeSuspender } = useChatAccess()
  const esAdministrador = (useAuth().user?.roles ?? []).includes("CEVAL-RECTOR")
  const [abierto, setAbierto] = useState(false)
  if (!puedeSuspender || !esAdministrador) return null
  return (
    <>
      <button
        type="button"
        aria-label={`Suspender mensajería de ${persona.nombre}`}
        title="Suspender mensajería"
        onClick={() => setAbierto(true)}
        className="grid size-8 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-red-22 hover:text-red focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
      >
        <WarningIcon className="size-4" />
      </button>
      {abierto && <SuspenderMensajeriaDialog persona={persona} onClose={() => setAbierto(false)} />}
    </>
  )
}

/**
 * «Suspender mensajería» del Administrador (M.2.MOD.3): Persona (búsqueda), Sedes donde participa
 * (todas marcadas al elegir la persona) y Motivo.
 */
function SuspenderMensajeriaDialog({
  persona: inicial,
  onClose,
}: {
  persona?: { id: number; nombre: string; rol?: string }
  onClose: () => void
}) {
  const [persona, setPersona] = useState(inicial ?? null)
  const [busqueda, setBusqueda] = useState("")
  const [sedes, setSedes] = useState<number[] | null>(null)
  const [motivo, setMotivo] = useState("")
  const id = useId()
  const personas = usePersonasQuery(!persona && busqueda.trim().length >= 2, busqueda, { paraGrupo: true })
  const sedesPersona = useSedesPersonaQuery(persona?.id ?? null)
  const opciones = sedesPersona.data ?? []
  const elegidas = sedes ?? opciones.map((s) => s.id)
  const suspender = useSuspender()
  return (
    <Dialog open onOpenChange={(o) => !o && !suspender.isPending && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Suspender mensajería</DialogTitle>
          <DialogDescription>
            La persona no podrá iniciar conversaciones ni enviar mensajes internos en las sedes elegidas hasta que se
            levante la suspensión. Seguirá recibiendo y leyendo mensajes y comunicados.
          </DialogDescription>
        </DialogHeader>
        {suspender.isError && <p role="alert" className="text-sm text-red">{getErrorMessage(suspender.error)}</p>}
        {persona ? (
          <Field variant="outlined">
            <FieldLabel htmlFor={`${id}-persona`}>
              Persona<span className="text-red">*</span>
            </FieldLabel>
            <div id={`${id}-persona`} className="flex min-h-10 items-center justify-between gap-2 rounded-sm border border-input px-3 text-sm">
              <span>
                {persona.nombre}
                {persona.rol ? ` (${persona.rol.toLowerCase()})` : ""}
              </span>
              {!inicial && (
                <Button size="sm" variant="ghost" onClick={() => { setPersona(null); setSedes(null) }}>
                  Cambiar
                </Button>
              )}
            </div>
          </Field>
        ) : (
          <Field variant="outlined">
            <FieldLabel htmlFor={`${id}-buscar`}>
              Persona<span className="text-red">*</span>
            </FieldLabel>
            <Input
              id={`${id}-buscar`}
              value={busqueda}
              placeholder="Buscar por nombre o documento"
              onChange={(e) => setBusqueda(e.target.value)}
            />
            {(personas.data ?? []).length > 0 && (
              <ul className="mt-1 max-h-48 overflow-y-auto rounded-sm border text-sm">
                {(personas.data ?? []).slice(0, 8).map((p) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      className="w-full px-3 py-2 text-left hover:bg-muted/60"
                      onClick={() => setPersona({ id: p.id, nombre: p.nombre, rol: p.perfil })}
                    >
                      {p.nombre}
                      {p.cargo ? <span className="text-xs text-muted-foreground"> · {p.cargo}</span> : null}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Field>
        )}
        {persona && (
          <MarcoOpciones id={`${id}-sedes`} label="Sedes" required contentClassName="flex-col items-start">
            {sedesPersona.isPending && <span className="text-muted-foreground">Cargando…</span>}
            {opciones.map((s) => (
              <label key={s.id} className="flex items-center gap-2 text-sm">
                <Checkbox
                  checked={elegidas.includes(s.id)}
                  onCheckedChange={(c) =>
                    setSedes(c === true ? [...elegidas, s.id] : elegidas.filter((x) => x !== s.id))
                  }
                />
                {s.nombre}
              </label>
            ))}
          </MarcoOpciones>
        )}
        <Motivo valor={motivo} onCambiar={setMotivo} placeholder="Describa el motivo" />
        <DialogFooter className="items-center">
          <p className="mr-auto text-xs text-muted-foreground">Los campos marcados con * son obligatorios</p>
          <Button variant="outline" color="neutral" disabled={suspender.isPending} onClick={onClose}>
            <XIcon data-icon="inline-start" />
            Cancelar
          </Button>
          <Button
            color="destructive"
            disabled={!persona || elegidas.length === 0 || !motivo.trim() || suspender.isPending}
            onClick={() =>
              persona &&
              suspender.mutate({ usuarioId: persona.id, motivo: motivo.trim(), sedes: elegidas }, { onSuccess: onClose })
            }
          >
            Suspender mensajería
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** Levantar una suspensión de la lista del Administrador: motivo obligatorio (Regla 58). */
function LevantarDialog({ suspension, onClose }: { suspension: SuspensionMensajeria; onClose: () => void }) {
  const [motivo, setMotivo] = useState("")
  const levantar = useLevantarSuspension()
  return (
    <Dialog open onOpenChange={(o) => !o && !levantar.isPending && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Levantar suspensión — {suspension.usuario}</DialogTitle>
          <DialogDescription>
            Podrá volver a enviar mensajes internos en{" "}
            {etiquetaSedes(suspension.sedes ?? [], suspension.todasLasSedes ?? false) === "Todas"
              ? "todas sus sedes"
              : etiquetaSedes(suspension.sedes ?? [], false)}
            . Las demás suspensiones vigentes se mantienen.
          </DialogDescription>
        </DialogHeader>
        {levantar.isError && <p role="alert" className="text-sm text-red">{getErrorMessage(levantar.error)}</p>}
        <Motivo valor={motivo} onCambiar={setMotivo} placeholder="Describa el motivo" />
        <DialogFooter className="items-center">
          <p className="mr-auto text-xs text-muted-foreground">Los campos marcados con * son obligatorios</p>
          <Button variant="outline" color="neutral" disabled={levantar.isPending} onClick={onClose}>
            <XIcon data-icon="inline-start" />
            Cancelar
          </Button>
          <Button
            disabled={!motivo.trim() || levantar.isPending}
            onClick={() => levantar.mutate({ id: suspension.id, motivo: motivo.trim() }, { onSuccess: onClose })}
          >
            Levantar suspensión
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/**
 * Suspensiones vigentes del establecimiento (solo el Administrador, M.2.MOD.3): persona, sedes, desde
 * cuándo, quién la aplicó, origen y motivo; «Suspender mensajería» y «Levantar suspensión» por fila.
 */
function Suspensiones({ activo }: { activo: boolean }) {
  const suspensiones = useSuspensionesQuery(activo)
  const [nueva, setNueva] = useState(false)
  const [levantando, setLevantando] = useState<SuspensionMensajeria | null>(null)
  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <Button size="sm" onClick={() => setNueva(true)}>
          <ControlPointIcon data-icon="inline-start" />
          Suspender mensajería
        </Button>
      </div>
      {suspensiones.isPending ? (
        <p className="p-3 text-sm text-muted-foreground">Cargando…</p>
      ) : suspensiones.isError ? (
        <p role="alert" className="text-sm text-red">{getErrorMessage(suspensiones.error)}</p>
      ) : suspensiones.data.length === 0 ? (
        <p className="p-3 text-sm text-muted-foreground">No hay suspensiones vigentes.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 text-left text-xs text-muted-foreground">
              <tr>
                <th className="px-3 py-2 font-medium">Persona</th>
                <th className="px-3 py-2 font-medium">Sedes</th>
                <th className="px-3 py-2 font-medium">Origen</th>
                <th className="px-3 py-2 font-medium">Desde</th>
                <th className="px-3 py-2 font-medium">Aplicada por</th>
                <th className="px-3 py-2 font-medium">Motivo</th>
                <th className="px-3 py-2">
                  <span className="sr-only">Acciones</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {suspensiones.data.map((s) => (
                <tr key={s.id} className="border-t align-top">
                  <td className="px-3 py-2 font-medium">{s.usuario}</td>
                  <td className="px-3 py-2">{etiquetaSedes(s.sedes ?? [], s.todasLasSedes ?? false)}</td>
                  <td className="px-3 py-2">{etiquetaOrigen(s.origen ?? "DIRECTA")}</td>
                  <td className="px-3 py-2 whitespace-nowrap">{fechaCorta(s.fecha)}</td>
                  <td className="px-3 py-2">{s.suspendidoPor ?? "—"}</td>
                  <td className="px-3 py-2">{s.motivo}</td>
                  <td className="px-3 py-2 text-right">
                    <AccionesFila
                      etiqueta={`Acciones de la suspensión de ${s.usuario}`}
                      acciones={[
                        {
                          id: "levantar",
                          label: "Levantar suspensión",
                          icon: <ArrowCounterClockwiseIcon />,
                          onSelect: () => setLevantando(s),
                          disabled: s.puedeLevantar === false,
                          motivo: "Esta suspensión está fuera de su alcance",
                        },
                      ]}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {nueva && <SuspenderMensajeriaDialog onClose={() => setNueva(false)} />}
      {levantando && <LevantarDialog suspension={levantando} onClose={() => setLevantando(null)} />}
    </div>
  )
}

interface ValoresConfiguracion {
  horaInicio: string
  horaFin: string
  incluyeSabado: boolean
  permitirMenoresIniciar: boolean
}

function Configuracion({ activo, onCancelar }: { activo: boolean; onCancelar?: () => void }) {
  const config = useConfiguracionQuery(activo)
  if (config.isPending) return <p className="p-3 text-sm text-muted-foreground">Cargando…</p>
  if (config.isError) return <p role="alert" className="text-sm text-red">{getErrorMessage(config.error)}</p>
  return (
    <FormConfiguracion
      onCancelar={onCancelar}
      inicial={{
        horaInicio: config.data?.horaInicio?.slice(0, 5) ?? "06:00",
        horaFin: config.data?.horaFin?.slice(0, 5) ?? "18:00",
        incluyeSabado: config.data?.incluyeSabado ?? false,
        permitirMenoresIniciar: config.data?.permitirMenoresIniciar ?? false,
      }}
    />
  )
}

/**
 * Entrada del Administrador del establecimiento en el encabezado de Mensajería interna (M.2.MOD.2 y
 * M.2.MOD.3): «Suspensiones» abre la lista de suspensiones vigentes (con «Suspender mensajería» y Levantar
 * por fila) y «Configuración», «Configuración de la mensajería — <EE>». El Supervisor de sede no las ve:
 * suspende desde la conversación reportada de su bandeja (4.7).
 */
export function AccionesAdministradorMensajeria() {
  const { puedeSuspender } = useChatAccess()
  const esAdministrador = (useAuth().user?.roles ?? []).includes("CEVAL-RECTOR")
  const [abierto, setAbierto] = useState<"suspensiones" | "configuracion" | null>(null)
  const establecimiento = useEstablishmentsOptionsQuery(abierto === "suspensiones").data?.[0]?.name
  if (!esAdministrador) return null
  return (
    <>
      {puedeSuspender && (
        <Button variant="outline" color="neutral" onClick={() => setAbierto("suspensiones")}>
          <ProhibitIcon data-icon="inline-start" />
          Suspensiones
        </Button>
      )}
      <Button variant="outline" color="neutral" onClick={() => setAbierto("configuracion")}>
        <GearIcon data-icon="inline-start" />
        Configuración
      </Button>
      {abierto === "suspensiones" && (
        <Dialog open onOpenChange={(o) => !o && setAbierto(null)}>
          {/* M.2.MOD.3: título con el establecimiento y «Cerrar» en el pie (sin X, regla de UI §13). */}
          <DialogContent className="sm:max-w-3xl">
            <DialogHeader>
              <DialogTitle className="text-balance break-words">
                Suspensiones de la mensajería{establecimiento ? ` — ${establecimiento}` : ""}
              </DialogTitle>
            </DialogHeader>
            <div className="max-h-[60vh] overflow-y-auto">
              <Suspensiones activo />
            </div>
            <DialogFooter>
              <Button variant="outline" color="neutral" onClick={() => setAbierto(null)}>
                <XIcon data-icon="inline-start" />
                Cerrar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
      <ConfiguracionMensajeriaDialog open={abierto === "configuracion"} onClose={() => setAbierto(null)} />
    </>
  )
}

/**
 * "Configuración de la mensajería — {Establecimiento}" (prototipo M.2.CFG.1): se abre desde la vista
 * Mensajería interna (Administrador del establecimiento) y también es la pestaña de Moderación.
 */
export function ConfiguracionMensajeriaDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const establecimiento = useEstablishmentsOptionsQuery(open).data?.[0]?.name
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-balance break-words">Configuración de la mensajería{establecimiento ? ` — ${establecimiento}` : ""}</DialogTitle>
        </DialogHeader>
        <Configuracion activo={open} onCancelar={onClose} />
      </DialogContent>
    </Dialog>
  )
}

/**
 * Mismo patrón de interruptor que Preferencias de notificaciones: `Field orientation="horizontal"`
 * con `Switch round` a la izquierda y el label (clickeable) con su descripción a la derecha.
 */
function FormConfiguracion({ inicial, onCancelar }: { inicial: ValoresConfiguracion; onCancelar?: () => void }) {
  const [valores, setValores] = useState(inicial)
  const guardar = useGuardarConfiguracion()
  const incompleto = !valores.horaInicio || !valores.horaFin
  const idSabado = useId()
  const idMenores = useId()
  const cambiar = (v: Partial<ValoresConfiguracion>) => setValores({ ...valores, ...v })
  return (
    <div className="flex flex-col gap-6">
      {guardar.isError && <p role="alert" className="text-sm text-red">{getErrorMessage(guardar.error)}</p>}
      {guardar.isSuccess && <p role="status" className="text-sm text-green">Configuración guardada.</p>}
      <FieldGroup>
        <FieldSet>
          <FieldLegend variant="label">
            Horario de atención<span className="text-red">*</span>
          </FieldLegend>
          <FieldDescription>lun–vie</FieldDescription>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field variant="outlined" data-invalid={!valores.horaInicio || undefined}>
              <FieldLabel htmlFor="config-hora-inicio">Desde*</FieldLabel>
              <DatePicker id="config-hora-inicio" mode="time" value={valores.horaInicio} onChange={(v) => cambiar({ horaInicio: v })} />
            </Field>
            <Field variant="outlined" data-invalid={!valores.horaFin || undefined}>
              <FieldLabel htmlFor="config-hora-fin">Hasta*</FieldLabel>
              <DatePicker id="config-hora-fin" mode="time" value={valores.horaFin} onChange={(v) => cambiar({ horaFin: v })} />
            </Field>
          </div>
          {incompleto && <FieldError>Indique la hora de inicio y la de fin.</FieldError>}
          <MarcoOpciones id={idSabado} label="Incluir sábado" className="sm:max-w-xs">
            <label className="flex w-fit cursor-pointer items-center gap-2">
              <Switch
                round
                size="sm"
                aria-labelledby={`${idSabado}-label`}
                checked={valores.incluyeSabado}
                onCheckedChange={(v) => cambiar({ incluyeSabado: v })}
              />
              <span className={valores.incluyeSabado ? undefined : "text-muted-foreground"}>
                {valores.incluyeSabado ? "Sí" : "No"}
              </span>
            </label>
          </MarcoOpciones>
          <FieldDescription className="flex items-start gap-2">
            <InfoIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
            Fuera del horario no se envían avisos por correo; la campana sí.
          </FieldDescription>
        </FieldSet>
        {/* W.17.EST.1: por defecto un estudiante menor solo responde donde lo incluyeron. */}
        <MarcoOpciones
          id={idMenores}
          label="Permitir que estudiantes menores inicien conversaciones"
          descripcion="Apagado: los menores solo responden en las conversaciones donde los incluyen."
        >
          <label className="flex w-fit cursor-pointer items-center gap-2">
            <Switch
              round
              size="sm"
              aria-labelledby={`${idMenores}-label`}
              checked={valores.permitirMenoresIniciar}
              onCheckedChange={(v) => cambiar({ permitirMenoresIniciar: v })}
            />
            <span className={valores.permitirMenoresIniciar ? undefined : "text-muted-foreground"}>
              {valores.permitirMenoresIniciar ? "Sí" : "No"}
            </span>
          </label>
        </MarcoOpciones>
      </FieldGroup>
      <DialogFooter>
        {onCancelar && (
          <Button variant="outline" color="neutral" size="sm" disabled={guardar.isPending} onClick={onCancelar}>
            <XIcon data-icon="inline-start" />
            Cancelar
          </Button>
        )}
        <Button
          size="sm"
          color="primary"
          disabled={guardar.isPending || incompleto}
          aria-busy={guardar.isPending}
          onClick={() => guardar.mutate(valores, { onSuccess: () => onCancelar?.() })}
        >
          Guardar
        </Button>
      </DialogFooter>
    </div>
  )
}
