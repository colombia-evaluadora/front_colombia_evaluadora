import { useState } from "react"
import { format, parseISO } from "date-fns"
import { NoticeBanner } from "@/components/notice/notice-banner"
import { useNotify } from "@/components/notice/notice-context"
import { SelectOpciones } from "@/components/select-opciones"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { CharacterCounter } from "@/components/ui/character-counter"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldLabel } from "@/components/ui/field"
import { EyeIcon, FileTextIcon, GavelIcon, ListIcon, UserSwitchIcon, XIcon } from "@/components/ui/icons"
import { Spinner } from "@/components/ui/spinner"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Textarea, TEXTAREA_OUTLINED } from "@/components/ui/textarea"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { getErrorMessage } from "@/lib/api-client"
import {
  fechaCorta,
  useAccionProceso,
  useActasQuery,
  useDesignacionesQuery,
  useReclamacionesQuery,
} from "@/features/comunicaciones/procesos/api/procesos"
import type { Designacion, EleccionProceso, Proceso, Reclamacion } from "@/features/comunicaciones/procesos/api/procesos"

/**
 * M.4.REC.1 Reclamaciones y formalización: una sola vista con la tabla de reclamaciones de la elección
 * (plazo en el título, responsable por fila, acciones con ícono) y, debajo, la formalización con el acta
 * definitiva vigente y las acciones por persona según el estado de su designación (Regla 52).
 */
export function ReclamacionesFormalizacion({ proceso, e, reclamaciones, formalizacion }: {
  proceso: Proceso
  e: EleccionProceso
  reclamaciones: boolean
  formalizacion: boolean
}) {
  return (
    <div className="flex flex-col gap-6 py-2">
      <Reclamaciones proceso={proceso} e={e} responsable={reclamaciones} />
      <Formalizacion e={e} responsable={formalizacion} />
    </div>
  )
}

const ESTADO_RECLAMACION: Record<Reclamacion["estado"], { label: string; color: "warning" | "success" | "neutral" }> = {
  EN_TRAMITE: { label: "En trámite", color: "warning" },
  // Regla 50: al registrar la decisión queda Resuelta; la decisión se lee en el detalle.
  ACEPTADA: { label: "Resuelta", color: "success" },
  RECHAZADA: { label: "Resuelta", color: "success" },
}

function diaMes(iso: string | null | undefined) {
  return iso ? format(parseISO(iso), "dd/MM") : null
}

function Reclamaciones({ proceso, e, responsable }: { proceso: Proceso; e: EleccionProceso; responsable: boolean }) {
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
      {resolver && <DialogoResolver r={resolver} onCerrar={() => setResolver(null)} onHecho={(m) => { setResolver(null); notify(m) }} />}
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

function Dato({ etiqueta, children }: { etiqueta: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 text-sm">
      <span className="text-xs text-muted-foreground">{etiqueta}</span>
      <span className="whitespace-pre-wrap">{children}</span>
    </div>
  )
}

function DialogoVerReclamacion({ r, onCerrar }: { r: Reclamacion; onCerrar: () => void }) {
  const estado = ESTADO_RECLAMACION[r.estado] ?? ESTADO_RECLAMACION.EN_TRAMITE
  return (
    <Dialog open onOpenChange={(o) => !o && onCerrar()}>
      <DialogContent showCloseButton={false}>
        <DialogHeader><DialogTitle>Reclamación de {r.reclamante}</DialogTitle></DialogHeader>
        <div className="flex flex-col gap-3">
          <Dato etiqueta="Presentada">{fechaCorta(r.creadoEn)}</Dato>
          <Dato etiqueta="Estado"><Badge variant="soft" color={estado.color}>{estado.label}</Badge></Dato>
          <Dato etiqueta="Motivo">{r.motivo}</Dato>
          <Dato etiqueta="Responsable">{r.responsable ?? "—"}</Dato>
          {r.estado !== "EN_TRAMITE" && <Dato etiqueta="Decisión">{r.estado === "ACEPTADA" ? "Aceptada" : "Rechazada"}</Dato>}
          {r.respuesta && <Dato etiqueta="Respuesta">{r.respuesta}</Dato>}
          {r.estado !== "EN_TRAMITE" && <Dato etiqueta="Efecto sobre el resultado">{r.afectaResultado ? "Afecta el resultado (versión nueva del acta)" : "Sin efecto"}</Dato>}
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
        <DialogFooter className="items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">Los campos marcados con * son obligatorios</p>
          <div className="flex gap-2">
            <Button variant="outline" color="neutral" disabled={m.isPending} onClick={onCerrar}><XIcon data-icon="inline-start" />Cancelar</Button>
            <Button disabled={!sustituto || m.isPending} onClick={() => m.mutate(
              { ruta: `/reclamaciones/${r.id}/sustituto`, metodo: "put", cuerpo: { SUSTITUTO: Number(sustituto) } },
              { onSuccess: () => onHecho("Sustituto asignado."), onError: (x) => setError(getErrorMessage(x)) },
            )}>Asignar sustituto</Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function DialogoResolver({ r, onCerrar, onHecho }: { r: Reclamacion; onCerrar: () => void; onHecho: (m: string) => void }) {
  const m = useAccionProceso()
  const [decision, setDecision] = useState("RECHAZADA")
  const [afecta, setAfecta] = useState("N")
  const [respuesta, setRespuesta] = useState("")
  const [error, setError] = useState<string | null>(null)
  return (
    <Dialog open onOpenChange={(o) => !o && !m.isPending && onCerrar()}>
      <DialogContent showCloseButton={false}>
        <DialogHeader><DialogTitle>Resolver reclamación</DialogTitle></DialogHeader>
        {error && <NoticeBanner onClose={() => setError(null)} variant="error" notice={{ id: 0, message: error }} />}
        <div className="rounded-md border bg-muted/40 p-3 text-sm">
          <p className="font-medium">{r.reclamante}</p>
          <p className="whitespace-pre-wrap text-muted-foreground">{r.motivo}</p>
        </div>
        <Field variant="outlined">
          <FieldLabel>Decisión <span className="text-red">*</span></FieldLabel>
          <SelectOpciones
            value={decision}
            onValueChange={setDecision}
            opciones={[{ value: "ACEPTADA", label: "Aceptada" }, { value: "RECHAZADA", label: "Rechazada" }]}
          />
        </Field>
        <Field variant="outlined">
          <FieldLabel>Respuesta <span className="text-red">*</span></FieldLabel>
          <Textarea className={TEXTAREA_OUTLINED} maxLength={1000} value={respuesta} onChange={(x) => setRespuesta(x.target.value)} />
          <CharacterCounter value={respuesta} max={1000} />
        </Field>
        <Field variant="outlined">
          <FieldLabel>Efecto sobre el resultado <span className="text-red">*</span></FieldLabel>
          <SelectOpciones
            value={afecta}
            onValueChange={setAfecta}
            opciones={[
              { value: "N", label: "Sin efecto" },
              { value: "S", label: "Corrección de cómputo (versión nueva del acta)" },
            ]}
          />
        </Field>
        <DialogFooter className="items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">Los campos marcados con * son obligatorios</p>
          <div className="flex gap-2">
            <Button variant="outline" color="neutral" disabled={m.isPending} onClick={onCerrar}><XIcon data-icon="inline-start" />Cancelar</Button>
            <Button disabled={!respuesta.trim() || m.isPending} onClick={() => m.mutate(
              { ruta: `/reclamaciones/${r.id}/resolver`, cuerpo: { DECISION: decision, AFECTA_RESULTADO: afecta, RESPUESTA: respuesta.trim() } },
              { onSuccess: () => onHecho("Reclamación resuelta."), onError: (x) => setError(getErrorMessage(x)) },
            )}>Resolver</Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ── formalización ─────────────────────────────────────────────────────────

type TipoNovedad = "ACEPTACION" | "RENUNCIA" | "REEMPLAZO" | "VACANCIA"
type EstadoDesignacion = "PENDIENTE" | "ACEPTO" | "RENUNCIO" | "REEMPLAZADA" | "VACANTE"

/** Estado de la designación (Regla 52) desde su última novedad; sin novedades queda pendiente de aceptación. */
export function estadoDesignacion(d: Designacion): EstadoDesignacion {
  const ultima = d.novedades.at(-1)?.tipo
  if (ultima === "ACEPTACION") return "ACEPTO"
  if (ultima === "RENUNCIA") return "RENUNCIO"
  if (ultima === "REEMPLAZO") return "REEMPLAZADA"
  if (ultima === "VACANCIA") return "VACANTE"
  return "PENDIENTE"
}

const ESTADO_DESIGNACION: Record<EstadoDesignacion, { label: string; color: "warning" | "success" | "neutral" | "destructive" | "info" }> = {
  PENDIENTE: { label: "Pendiente de aceptación", color: "warning" },
  ACEPTO: { label: "Aceptó", color: "success" },
  RENUNCIO: { label: "Renunció", color: "destructive" },
  REEMPLAZADA: { label: "Renunció · reemplazada", color: "neutral" },
  VACANTE: { label: "Vacante", color: "neutral" },
}

const TITULO_NOVEDAD: Record<TipoNovedad, string> = {
  ACEPTACION: "Registrar aceptación",
  RENUNCIA: "Registrar renuncia",
  REEMPLAZO: "Registrar reemplazo",
  VACANCIA: "Declarar vacancia",
}

function vigencia(d: Designacion) {
  if (!d.desde) return null
  const a = d.desde.slice(0, 4)
  const b = d.hasta?.slice(0, 4)
  return b && b !== a ? `${a}–${b}` : a
}

function Formalizacion({ e, responsable }: { e: EleccionProceso; responsable: boolean }) {
  const q = useDesignacionesQuery(e.id)
  const actas = useActasQuery(e.id)
  const { notify } = useNotify()
  const [ver, setVer] = useState(false)
  const [novedad, setNovedad] = useState<{ d: Designacion; tipo: TipoNovedad } | null>(null)
  const definitiva = actas.data?.filter((a) => a.tipo === "DEFINITIVA").sort((a, b) => b.version - a.version)[0]
  const designaciones = q.data ?? []
  const titulares = designaciones.filter((d) => d.condicion !== "SUPLENTE")
  const acciones = responsable
    ? designaciones.flatMap((d): { d: Designacion; tipo: TipoNovedad }[] => {
        const est = estadoDesignacion(d)
        if (est === "PENDIENTE") return [{ d, tipo: "ACEPTACION" }, { d, tipo: "RENUNCIA" }]
        if (est === "ACEPTO") return [{ d, tipo: "RENUNCIA" }]
        if (est === "RENUNCIO") return [{ d, tipo: "REEMPLAZO" }, { d, tipo: "VACANCIA" }]
        return []
      })
    : []
  return (
    <section className="flex flex-col gap-3 border-t pt-4">
      <h3 className="text-sm font-medium">Formalización</h3>
      {q.isPending ? <Spinner /> : !designaciones.length ? (
        <p className="text-sm text-muted-foreground">Aún no hay acta definitiva ni designaciones formalizadas.</p>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border p-3">
          <div className="text-sm">
            <p className="flex items-center gap-1.5"><FileTextIcon className="size-4" />Acta definitiva{definitiva ? ` v${definitiva.version}` : ""}</p>
            <p className="text-muted-foreground">
              {titulares.map((d) => `${d.nombre} (titular)`).join(", ")}
              {vigencia(titulares[0] ?? designaciones[0]) && ` · vigencia ${vigencia(titulares[0] ?? designaciones[0])}`}
            </p>
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="outline" color="neutral" onClick={() => setVer(true)}><ListIcon data-icon="inline-start" />Ver designaciones</Button>
            {acciones.map((a) => (
              <Button key={`${a.d.id}-${a.tipo}`} variant="outline" color="neutral" onClick={() => setNovedad(a)}>
                {TITULO_NOVEDAD[a.tipo]} de {a.d.nombre}
              </Button>
            ))}
          </div>
        </div>
      )}
      {ver && <DialogoDesignaciones designaciones={designaciones} onCerrar={() => setVer(false)} />}
      {novedad && (
        <DialogoNovedad
          d={novedad.d}
          tipo={novedad.tipo}
          suplentes={designaciones.filter((x) => x.condicion === "SUPLENTE" && x.id !== novedad.d.id)}
          onCerrar={() => setNovedad(null)}
          onHecho={(m) => { setNovedad(null); notify(m) }}
        />
      )}
    </section>
  )
}

function DialogoDesignaciones({ designaciones, onCerrar }: { designaciones: Designacion[]; onCerrar: () => void }) {
  return (
    <Dialog open onOpenChange={(o) => !o && onCerrar()}>
      <DialogContent showCloseButton={false} className="sm:max-w-3xl">
        <DialogHeader><DialogTitle>Designaciones</DialogTitle></DialogHeader>
        <Table>
          <TableHeader>
            <TableRow><TableHead>Persona</TableHead><TableHead>Condición</TableHead><TableHead>Vigencia</TableHead><TableHead>Estado</TableHead></TableRow>
          </TableHeader>
          <TableBody>
            {designaciones.map((d) => {
              const est = ESTADO_DESIGNACION[estadoDesignacion(d)]
              return (
                <TableRow key={d.id}>
                  <TableCell>
                    <p>{d.nombre}</p>
                    {d.novedades.map((n) => <p key={n.creadoEn} className="text-xs text-muted-foreground">{fechaCorta(n.creadoEn)} · {n.detalle}</p>)}
                  </TableCell>
                  <TableCell>{d.condicion === "SUPLENTE" ? "Suplente" : "Titular"}</TableCell>
                  <TableCell>{vigencia(d) ?? "—"}</TableCell>
                  <TableCell><Badge variant="soft" color={est.color}>{est.label}</Badge></TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
        <p className="text-xs text-muted-foreground">La designación no concede roles ni permisos en la plataforma.</p>
        <DialogFooter><Button onClick={onCerrar}>Cerrar</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/**
 * Aceptación, renuncia, reemplazo o vacancia de una designación. El backend guarda la novedad como
 * `{TIPO, DETALLE}`: la fecha y, en el reemplazo, el suplente que asume viajan dentro del detalle.
 */
function DialogoNovedad({ d, tipo, suplentes, onCerrar, onHecho }: {
  d: Designacion
  tipo: TipoNovedad
  suplentes: Designacion[]
  onCerrar: () => void
  onHecho: (m: string) => void
}) {
  const m = useAccionProceso()
  const [fecha, setFecha] = useState(format(new Date(), "yyyy-MM-dd"))
  const [texto, setTexto] = useState("")
  const [suplente, setSuplente] = useState(suplentes[0] ? String(suplentes[0].id) : "")
  const [error, setError] = useState<string | null>(null)
  const textoObligatorio = tipo === "RENUNCIA" || tipo === "VACANCIA"
  const etiquetaFecha = { ACEPTACION: "Fecha de aceptación", RENUNCIA: "Fecha de la renuncia", REEMPLAZO: "Vigente desde", VACANCIA: "Vacante desde" }[tipo]
  const etiquetaTexto = tipo === "ACEPTACION" || tipo === "REEMPLAZO" ? "Observación" : "Motivo"
  const nombreSuplente = suplentes.find((s) => String(s.id) === suplente)?.nombre
  const invalido = !fecha || (textoObligatorio && !texto.trim()) || (tipo === "REEMPLAZO" && !nombreSuplente)
  const detalle = [
    `${etiquetaFecha}: ${format(parseISO(fecha || "2000-01-01"), "dd/MM/yyyy")}`,
    tipo === "REEMPLAZO" && nombreSuplente ? `Asume: ${nombreSuplente}` : null,
    texto.trim() || null,
  ].filter(Boolean).join(" · ")
  return (
    <Dialog open onOpenChange={(o) => !o && !m.isPending && onCerrar()}>
      <DialogContent showCloseButton={false}>
        <DialogHeader><DialogTitle>{TITULO_NOVEDAD[tipo]}</DialogTitle></DialogHeader>
        {error && <NoticeBanner onClose={() => setError(null)} variant="error" notice={{ id: 0, message: error }} />}
        <Dato etiqueta={tipo === "REEMPLAZO" || tipo === "VACANCIA" ? "Titular que renunció" : "Persona y cargo"}>
          {d.nombre} · {d.condicion === "SUPLENTE" ? "Suplente" : "Titular"}
        </Dato>
        {tipo === "REEMPLAZO" && (
          <Field variant="outlined">
            <FieldLabel>Suplente que asume <span className="text-red">*</span></FieldLabel>
            <SelectOpciones value={suplente} onValueChange={setSuplente} opciones={suplentes.map((s) => ({ value: String(s.id), label: s.nombre }))} />
          </Field>
        )}
        <Field variant="outlined">
          <FieldLabel htmlFor="fecha-novedad">{etiquetaFecha} <span className="text-red">*</span></FieldLabel>
          <input
            id="fecha-novedad"
            type="date"
            className="h-10 rounded-md border bg-transparent px-3 text-sm"
            value={fecha}
            onChange={(x) => setFecha(x.target.value)}
          />
        </Field>
        <Field variant="outlined">
          <FieldLabel>{etiquetaTexto}{textoObligatorio && <span className="text-red"> *</span>}</FieldLabel>
          <Textarea className={TEXTAREA_OUTLINED} maxLength={500} value={texto} onChange={(x) => setTexto(x.target.value)} />
          <CharacterCounter value={texto} max={500} />
        </Field>
        <DialogFooter className="items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">Los campos marcados con * son obligatorios</p>
          <div className="flex gap-2">
            <Button variant="outline" color="neutral" disabled={m.isPending} onClick={onCerrar}><XIcon data-icon="inline-start" />Cancelar</Button>
            <Button disabled={invalido || m.isPending} onClick={() => m.mutate(
              { ruta: `/designaciones/${d.id}/novedad`, cuerpo: { TIPO: tipo, DETALLE: detalle } },
              { onSuccess: () => onHecho("Novedad registrada."), onError: (x) => setError(getErrorMessage(x)) },
            )}>{TITULO_NOVEDAD[tipo]}</Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
