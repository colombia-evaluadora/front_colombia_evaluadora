import { DialogoDecisionIniciada } from "@/features/comunicaciones/procesos/components/dialogo-decision-iniciada"
import { eleccionesEnDecision } from "@/features/comunicaciones/procesos/lib/comparar-version"
import { useState } from "react"
import {
  TableScreen,
  TableScreenBody,
  TableScreenHeader,
  TableScreenTitle,
} from "@/components/layout/table-screen"
import { Link, useNavigate } from "@tanstack/react-router"

import { NoticeOutlet, NoticeProvider, useNotify } from "@/components/notice/notice-context"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import type { ComponentType } from "react"
import {
  ControlPointIcon,
  DotsThreeVerticalIcon,
  EyeIcon,
  FileTextIcon,
  FunnelXIcon,
  PaperPlaneTiltIcon,
  PauseCircleIcon,
  PencilIcon,
  PlayCircleIcon,
  ProhibitIcon,
  TrashIcon,
  XIcon,
} from "@/components/ui/icons"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { usePaginaLocal } from "@/features/comunicaciones/procesos/components/paginar"
import { Spinner } from "@/components/ui/spinner"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea, TEXTAREA_OUTLINED } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { SelectOpciones } from "@/components/select-opciones"
import { SearchQueryBar } from "@/components/search/search-query-bar"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { NoticeBanner } from "@/components/notice/notice-banner"
import { getErrorMessage } from "@/lib/api-client"
import { paths } from "@/config/paths"
import { DialogoPublicar } from "@/features/comunicaciones/procesos/components/dialogo-publicar"
import { DialogoProceso, DialogoTexto } from "@/features/comunicaciones/procesos/components/dialogos"
import { DialogoEliminarProceso } from "@/features/comunicaciones/procesos/components/dialogo-eliminar-proceso"
import { DialogoPresentarReclamacion, MisReclamaciones } from "@/features/comunicaciones/procesos/components/mis-reclamaciones"
import { DialogoAnular } from "@/features/comunicaciones/procesos/components/dialogo-anular"
import { DialogoReanudar } from "@/features/comunicaciones/procesos/components/dialogo-reanudar"
import { DialogoSuspender } from "@/features/comunicaciones/procesos/components/dialogo-suspender"
import { useMenuPermission } from "@/features/navigation/api/use-menu-permission"
import {
  ESTADO_POSTULACION_LABEL,
  ETAPA_LABEL,
  fechaCorta,
  useAccionProceso,
  useAdjuntarDocumento,
  useMisProcesosQuery,
  usePersonasQuery,
  useProcesoQuery,
  useProcesosQuery,
} from "@/features/comunicaciones/procesos/api/procesos"
import type { Etapa, MiProceso, ProcesoFila } from "@/features/comunicaciones/procesos/api/procesos"
import { evalCol } from "@/lib/eval-col-client"
import { useQuery } from "@tanstack/react-query"
import { useEleccionQuery } from "@/features/comunicaciones/chat/api/query/use-eleccion-query"
import type { Postulacion } from "@/features/comunicaciones/procesos/api/procesos"

export function ProcesosPage() {
  return (
    <NoticeProvider>
      <ProcesosContent />
    </NoticeProvider>
  )
}

function ProcesosContent() {
  const permiso = useMenuPermission("PROCESOS_CREAR")
  const { notify } = useNotify()
  const [nuevo, setNuevo] = useState(false)
  return (
    <TableScreen>
      <TableScreenHeader>
        <TableScreenTitle
          action={
            permiso.puedeCrear ? (
              <Button onClick={() => setNuevo(true)}>
                <ControlPointIcon data-icon="inline-start" /> Nuevo proceso
              </Button>
            ) : undefined
          }
        >
          Procesos de postulación y elección
        </TableScreenTitle>
        <NoticeOutlet className="mx-(--screen-spacing) my-4" />
      </TableScreenHeader>
      <TableScreenBody contentClassName="flex flex-col gap-4">
      <Tabs defaultValue="mios">
        <TabsList>
          <TabsTrigger value="mios">Mis procesos</TabsTrigger>
          <TabsTrigger value="reclamaciones">Mis reclamaciones</TabsTrigger>
          <TabsTrigger value="todos">Procesos</TabsTrigger>
        </TabsList>
        <TabsContent value="mios"><MisProcesos /></TabsContent>
        <TabsContent value="reclamaciones"><MisReclamaciones /></TabsContent>
        <TabsContent value="todos"><ListaProcesos /></TabsContent>
      </Tabs>
      {nuevo && <DialogoProceso onCerrar={() => setNuevo(false)} onHecho={(m) => { setNuevo(false); notify(m) }} />}
      </TableScreenBody>
    </TableScreen>
  )
}

const ESTADO_LABEL: Record<ProcesoFila["estado"], string> = { BORRADOR: "Borrador", ABIERTO: "Abierto", CERRADO: "Cerrado" }
const ETAPAS = Object.keys(ETAPA_LABEL) as Etapa[]

/**
 * M.4.LIS.1 / LIS.1a. El endpoint no filtra ni pagina: se hace en front. El menú ⁞ (M.4.LIS.1a) deshabilita,
 * con el motivo al lado, lo que no corresponde a la etapa. Suspender (M.4.LIS.3), Reanudar (M.4.LIS.4) y Anular
 * (M.4.LIS.5) abren su diálogo, que elige la elección.
 */
function ListaProcesos() {
  const lista = useProcesosQuery()
  const accion = useAccionProceso()
  const { notify } = useNotify()
  const navigate = useNavigate()
  const [texto, setTexto] = useState("")
  const [estado, setEstado] = useState("")
  const [etapa, setEtapa] = useState("")
  const [abierto, setAbierto] = useState(false)
  const [borradorEstado, setBorradorEstado] = useState("")
  const [borradorEtapa, setBorradorEtapa] = useState("")
  const [modificar, setModificar] = useState<number | null>(null)
  const [eliminar, setEliminar] = useState<ProcesoFila | null>(null)
  const termino = texto.trim().toLowerCase()
  const filtradas = (lista.data ?? []).filter(
    (p) => (!termino || p.nombre.toLowerCase().includes(termino)) && (!estado || p.estado === estado) && (!etapa || p.etapa === etapa),
  )
  const { filas, paginacion, reiniciar } = usePaginaLocal(filtradas)
  const filtrar = (f: () => void) => {
    f()
    reiniciar()
  }
  const hayFiltros = Boolean(texto || estado || etapa)
  const chips = [
    estado && { clave: "estado", texto: `Estado: ${ESTADO_LABEL[estado as ProcesoFila["estado"]]}`, quitar: () => setEstado("") },
    etapa && { clave: "etapa", texto: `Etapa: ${ETAPA_LABEL[etapa as Etapa]}`, quitar: () => setEtapa("") },
  ].filter(Boolean) as { clave: string; texto: string; quitar: () => void }[]
  const limpiar = () => filtrar(() => { setTexto(""); setEstado(""); setEtapa("") })
  const detalle = (id: number) => navigate({ to: paths.app.comunicacionesProcesoDetalle.getHref(id) })
  const [publicando, setPublicando] = useState<number | null>(null)
  const [suspendiendo, setSuspendiendo] = useState<number | null>(null)
  const [reanudando, setReanudando] = useState<number | null>(null)
  const [anulando, setAnulando] = useState<number | null>(null)
  const publicar = (p: ProcesoFila) => setPublicando(p.id)
  if (lista.isPending) return <Spinner />
  if (lista.isError) return <p className="text-sm text-red">{getErrorMessage(lista.error)}</p>
  return (
    <div className="flex flex-col gap-3 pt-2">
      {/* M.4.LIS.1: buscador con embudo (Estado y Etapa) y los filtros aplicados como chips debajo. */}
      <div className="flex flex-col gap-2">
        <SearchQueryBar
          id="procesos-q"
          label="Buscar por nombre"
          placeholder="Buscar por nombre"
          value={texto}
          onValueChange={(v) => filtrar(() => setTexto(v))}
          onClearAll={() => { limpiar(); setAbierto(false) }}
          activeFilterCount={chips.length + (texto ? 1 : 0)}
          badgeCount={chips.length}
          open={abierto}
          onOpenChange={(o) => { if (o) { setBorradorEstado(estado); setBorradorEtapa(etapa) } setAbierto(o) }}
          onApply={() => { filtrar(() => { setEstado(borradorEstado); setEtapa(borradorEtapa) }); setAbierto(false) }}
          size="sm"
        >
          <div className="flex flex-col gap-3 px-4">
            <Field variant="outlined">
              <FieldLabel htmlFor="procesos-estado">Estado</FieldLabel>
              <SelectOpciones
                id="procesos-estado"
                value={borradorEstado}
                onValueChange={setBorradorEstado}
                opciones={[{ value: "", label: "Todos" }, ...(Object.keys(ESTADO_LABEL) as ProcesoFila["estado"][]).map((k) => ({ value: k, label: ESTADO_LABEL[k] }))]}
              />
            </Field>
            <Field variant="outlined">
              <FieldLabel htmlFor="procesos-etapa">Etapa</FieldLabel>
              <SelectOpciones
                id="procesos-etapa"
                value={borradorEtapa}
                onValueChange={setBorradorEtapa}
                opciones={[{ value: "", label: "Todas" }, ...ETAPAS.map((k) => ({ value: k, label: ETAPA_LABEL[k] }))]}
              />
            </Field>
          </div>
        </SearchQueryBar>
        {chips.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            {chips.map((c) => (
              <span key={c.clave} className="inline-flex max-w-full items-center gap-1 rounded-full border bg-muted px-2.5 py-0.5">
                <span className="truncate">{c.texto}</span>
                <button type="button" aria-label={`Quitar filtro ${c.texto}`} onClick={() => filtrar(c.quitar)} className="grid size-4 place-items-center rounded-full text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none">
                  <XIcon aria-hidden className="size-3.5" />
                </button>
              </span>
            ))}
            <button type="button" onClick={limpiar} className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
              <FunnelXIcon aria-hidden className="size-3.5" />
              Limpiar filtros
            </button>
          </div>
        )}
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Nombre</TableHead><TableHead className="text-center">Elecciones</TableHead><TableHead>Etapa</TableHead><TableHead>Estado</TableHead><TableHead className="w-12" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {filas.length === 0 && <TableRow><TableCell colSpan={5}>{hayFiltros ? "Ningún proceso coincide con los filtros." : "Aún no hay procesos."}</TableCell></TableRow>}
          {filas.map((p) => {
            const preparacion = p.gestiona && !p.publicado
            // Ver acta existe desde el acta inicial (Resultados provisionales) en adelante.
            const conActa = ["RESULTADOS", "RECLAMACIONES", "FORMALIZACION", "CERRADA"].includes(p.etapa)
            const enCurso = p.gestiona && p.publicado && p.estado !== "CERRADO"
            return (
              <TableRow key={p.id}>
                <TableCell>
                  <Link className="text-primary underline-offset-2 hover:underline" to={paths.app.comunicacionesProcesoDetalle.getHref(p.id)}>{p.nombre}</Link>
                </TableCell>
                <TableCell className="text-center tabular-nums">{p.elecciones}</TableCell>
                <TableCell>{ETAPA_LABEL[p.etapa]}</TableCell>
                <TableCell><Badge variant="soft" color={p.estado === "ABIERTO" ? "success" : "neutral"}>{ESTADO_LABEL[p.estado]}</Badge></TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger render={<Button variant="ghost" color="muted" size="icon" aria-label={`Acciones de ${p.nombre}`} />}>
                      <DotsThreeVerticalIcon />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-72">
                      <MenuItem icono={EyeIcon} onClick={() => detalle(p.id)}>Ver detalle</MenuItem>
                      <MenuItem icono={PencilIcon} disabled={!p.gestiona || p.estado === "CERRADO"} onClick={() => setModificar(p.id)}>Modificar</MenuItem>
                      <MenuItem icono={TrashIcon} destructivo disabled={!p.gestiona} onClick={() => setEliminar(p)}>Eliminar</MenuItem>
                      <MenuItem icono={PaperPlaneTiltIcon} disabled={!preparacion || accion.isPending} nota={p.publicado ? "Ya publicada" : undefined} onClick={() => publicar(p)}>Publicar convocatoria</MenuItem>
                      <MenuItem icono={PauseCircleIcon} disabled={!enCurso} onClick={() => setSuspendiendo(p.id)}>Suspender</MenuItem>
                      <MenuItem icono={PlayCircleIcon} disabled={!(p.gestiona && p.suspendida)} nota="Solo si está suspendida" onClick={() => setReanudando(p.id)}>Reanudar</MenuItem>
                      <MenuItem icono={ProhibitIcon} destructivo disabled={!enCurso} onClick={() => setAnulando(p.id)}>Anular</MenuItem>
                      <MenuItem icono={FileTextIcon} disabled={!conActa} nota="Hasta formalizar" onClick={() => detalle(p.id)}>Ver acta</MenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
      {paginacion}
      {anulando && <DialogoAnular procesoId={anulando} onCerrar={() => setAnulando(null)} onHecho={() => { setAnulando(null); notify("Elección anulada.") }} />}
      {reanudando && <DialogoReanudar procesoId={reanudando} onCerrar={() => setReanudando(null)} onHecho={() => { setReanudando(null); notify("Elección reanudada.") }} />}
      {suspendiendo && <DialogoSuspender procesoId={suspendiendo} onCerrar={() => setSuspendiendo(null)} onHecho={() => { setSuspendiendo(null); notify("Elección suspendida.") }} />}
      {publicando && <DialogoPublicar id={publicando} onCerrar={() => setPublicando(null)} onHecho={() => setPublicando(null)} />}
      {modificar && <ModificarProceso id={modificar} onCerrar={() => setModificar(null)} onHecho={(m) => { setModificar(null); notify(m) }} />}
      {eliminar && <DialogoEliminarProceso proceso={eliminar} onCerrar={() => setEliminar(null)} onHecho={() => { setEliminar(null); notify("Proceso eliminado.") }} />}
    </div>
  )
}

/** Una sola medida para el menú ⁞ (Guía, Sección 6): íconos de 15 px y el motivo a la derecha si está deshabilitada. */
function MenuItem({ icono: Icono, disabled, destructivo, nota, onClick, children }: {
  icono: ComponentType<{ className?: string }>
  disabled?: boolean
  destructivo?: boolean
  nota?: string
  onClick: () => void
  children: string
}) {
  return (
    <DropdownMenuItem disabled={disabled} variant={destructivo ? "destructive" : undefined} onClick={onClick}>
      <Icono className="size-[15px]" />
      <span className="flex-1">{children}</span>
      {disabled && nota && <span className="ml-4 text-xs text-muted-foreground">{nota}</span>}
    </DropdownMenuItem>
  )
}

/** El diálogo de proceso necesita el detalle completo (funciones, reglamento), que la fila no trae. */
function ModificarProceso({ id, onCerrar, onHecho }: { id: number; onCerrar: () => void; onHecho: (m: string) => void }) {
  const q = useProcesoQuery(id)
  if (!q.data) return null
  // M.4.PRO.3a: si todas las elecciones vigentes ya iniciaron la decisión no queda nada modificable (Regla 37).
  const vigentes = q.data.elecciones.filter((e) => e.condicion !== "ANULADA")
  if (vigentes.length > 0 && eleccionesEnDecision(vigentes).length === vigentes.length) {
    return <DialogoDecisionIniciada nombre={q.data.nombre} onCerrar={onCerrar} />
  }
  return <DialogoProceso proceso={q.data} onCerrar={onCerrar} onHecho={onHecho} />
}

/** M.4.POS.2: bandeja personal. Solo elecciones en las que la persona puede participar. */
function MisProcesos() {
  const mios = useMisProcesosQuery()
  const { notify } = useNotify()
  const [postular, setPostular] = useState<MiProceso | null>(null)
  const [tramite, setTramite] = useState<number | null>(null)
  const [reclamar, setReclamar] = useState<MiProceso | null>(null)
  const [responder, setResponder] = useState<{ id: number; acepta: boolean } | null>(null)
  const [retirar, setRetirar] = useState<number | null>(null)
  if (mios.isPending) return <Spinner />
  if (mios.isError) return <p className="text-sm text-red">{getErrorMessage(mios.error)}</p>
  if (mios.data.length === 0) return <p className="py-6 text-sm text-muted-foreground">No tienes convocatorias ni elecciones habilitadas.</p>
  return (
    <div className="flex flex-col gap-3 pt-2">
      {mios.data.map((m) => (
        <div key={m.eleccion} className="flex flex-col gap-2 rounded-lg border p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <Link className="font-medium hover:underline" to={paths.app.comunicacionesProcesoDetalle.getHref(m.proceso)}>{m.procesoNombre}</Link>
              <p className="text-sm text-muted-foreground">{m.nombre} · {ETAPA_LABEL[m.etapa]}</p>
            </div>
            {m.condicion !== "NORMAL" && <Badge variant="soft" color="warning">{m.condicion === "SUSPENDIDA" ? "Suspendida" : "Anulada"}</Badge>}
          </div>
          {m.postulacionEstado && (
            <p className="text-sm">Mi postulación: {ESTADO_POSTULACION_LABEL[m.postulacionEstado]}{m.subsanarHasta ? ` · subsanar hasta ${fechaCorta(m.subsanarHasta)}` : ""}{m.propuestoPor ? ` · propuesto por ${m.propuestoPor}` : ""}</p>
          )}
          {m.canal && m.etapa === "DECISION" && <p className="text-sm">Votación abierta: {m.nombre} · cierra {fechaCorta(m.votacionCierre)}</p>}
          {m.canal && m.etapa === "DECISION" && m.enPadron && <MiParticipacion canal={m.canal} />}
          <div className="flex flex-wrap gap-2">
            {m.puedePostular && <Button size="sm" onClick={() => setPostular(m)}>Postularme</Button>}
            {m.postulacionEstado === "PENDIENTE" && m.postulacion && (
              <>
                <Button size="sm" onClick={() => setResponder({ id: m.postulacion as number, acepta: true })}>Aceptar</Button>
                <Button size="sm" variant="outline" color="neutral" onClick={() => setResponder({ id: m.postulacion as number, acepta: false })}>Rechazar</Button>
              </>
            )}
            {m.postulacion && (m.postulacionEstado === "BORRADOR" || m.postulacionEstado === "SUBSANACION") && (
              <Button size="sm" onClick={() => setTramite(m.postulacion)}>Completar y presentar</Button>
            )}
            {m.canal && m.etapa === "DECISION" && m.condicion === "NORMAL" && (
              <Button size="sm" nativeButton={false} render={<Link to={paths.app.comunicacionesChat.getHref()} search={{ canal: m.canal } as never} />}>Votar</Button>
            )}
            {m.postulacion && m.postulacionEstado && !["RETIRADA", "NO_HABILITADA", "PENDIENTE"].includes(m.postulacionEstado) && ["POSTULACIONES", "DECISION"].includes(m.etapa) && (
              <Button size="sm" variant="outline" color="neutral" onClick={() => setRetirar(m.postulacion)}>Retirar candidatura</Button>
            )}
            {m.puedeReclamar && <Button size="sm" variant="outline" color="neutral" onClick={() => setReclamar(m)}>Presentar reclamación</Button>}
          </div>
        </div>
      ))}
      {postular && <DialogoPostular eleccion={postular} onCerrar={() => setPostular(null)} onCreada={(id) => { setPostular(null); setTramite(id) }} />}
      {tramite && <DialogoTramite id={tramite} onCerrar={() => setTramite(null)} onHecho={(t) => { setTramite(null); notify(t) }} />}
      {reclamar && (
        <DialogoPresentarReclamacion elecciones={[reclamar]}
          onCerrar={() => setReclamar(null)} onHecho={(t) => { setReclamar(null); notify(t) }} />
      )}
      {retirar && (
        <DialogoTexto titulo="Retirar candidatura" etiqueta="* Motivo" accion={`/postulaciones/${retirar}/retirar`}
          descripcion="Si la votación ya se abrió, la elección se suspende para tramitar lo que diga el reglamento."
          onCerrar={() => setRetirar(null)} onHecho={(t) => { setRetirar(null); notify(t) }} />
      )}
      {responder && (
        <DialogoTexto titulo={responder.acepta ? "Aceptar candidatura" : "Rechazar candidatura"}
          descripcion={responder.acepta ? "Aceptas ser candidato. Luego completa y presenta tu postulación." : "Rechazas la candidatura propuesta."}
          accion={`/postulaciones/${responder.id}/${responder.acepta ? "aceptar" : "rechazar"}`}
          onCerrar={() => setResponder(null)} onHecho={(t) => { setResponder(null); notify(t) }} />
      )}
    </div>
  )
}

/**
 * M.4.VOT.1 "Consultar mi participación": si se pierde la conexión al votar, indica si el voto llegó.
 * La urna es la elección del chat (`canal`), que ya expone `yaVoto`; nunca revela la opción elegida.
 */
function MiParticipacion({ canal }: { canal: number }) {
  const [consultar, setConsultar] = useState(false)
  const q = useEleccionQuery(consultar ? canal : undefined)
  if (!consultar) {
    return <Button size="sm" variant="link" className="self-start px-0" onClick={() => setConsultar(true)}>Consultar mi participación</Button>
  }
  if (q.isPending || q.isFetching) return <Spinner />
  if (q.isError) return <p className="text-sm text-red">{getErrorMessage(q.error)}</p>
  return (
    <div className="flex items-center gap-2 text-sm">
      <span>{q.data?.yaVoto ? "Su voto fue recibido. Es secreto y no se puede modificar." : "Aún no hay un voto suyo registrado en esta elección."}</span>
      <Button size="sm" variant="link" onClick={() => q.refetch()}>Volver a consultar</Button>
    </div>
  )
}

const TIPOS_POBLACION =["ESTUDIANTES", "ACUDIENTES", "FUNCIONARIOS"] as const

function DialogoPostular({ eleccion, onCerrar, onCreada }: { eleccion: MiProceso; onCerrar: () => void; onCreada: (id: number) => void }) {
  const m = useAccionProceso()
  const [propuesta, setPropuesta] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [tipo, setTipo] = useState<(typeof TIPOS_POBLACION)[number]>("ESTUDIANTES")
  const [tercero, setTercero] = useState("")
  const personas = usePersonasQuery(tipo, eleccion.puedeProponer)
  return (
    <Dialog open onOpenChange={(o) => !o && onCerrar()}>
      <DialogContent showCloseButton={false}>
        <DialogHeader><DialogTitle>{eleccion.nombre} › Postular</DialogTitle></DialogHeader>
        {error && <NoticeBanner onClose={() => setError(null)} variant="error" notice={{ id: 0, message: error }} />}
        {eleccion.puedeProponer && (
          <>
            <Field variant="outlined">
              <FieldLabel>Proponer a otra persona (opcional)</FieldLabel>
              <SelectOpciones
                value={tipo}
                onValueChange={(x) => { setTipo(x as typeof tipo); setTercero("") }}
                opciones={TIPOS_POBLACION.map((t) => ({ value: t, label: t }))}
              />
            </Field>
            <Field variant="outlined">
              <FieldLabel>Persona</FieldLabel>
              <SelectOpciones
                value={tercero}
                onValueChange={setTercero}
                opciones={[
                  { value: "", label: "Yo mismo" },
                  ...(personas.data ?? []).map((p) => ({ value: String(p.id), label: p.nombre })),
                ]}
              />
            </Field>
          </>
        )}
        <Field variant="outlined">
          <FieldLabel>* Propuesta o presentación</FieldLabel>
          <Textarea className={TEXTAREA_OUTLINED} maxLength={2000} value={propuesta} onChange={(e) => setPropuesta(e.target.value)} />
        </Field>
        <DialogFooter>
          <Button variant="outline" color="neutral" onClick={onCerrar}><XIcon data-icon="inline-start" />Cancelar</Button>
          <Button disabled={m.isPending} onClick={() => m.mutate(
            { ruta: `/elecciones/${eleccion.eleccion}/postulaciones`, cuerpo: { PROPUESTA: propuesta, USUARIO: tercero ? Number(tercero) : null } },
            { onSuccess: (r) => tercero ? onCerrar() : onCreada((r.rows[0] as { id: number }).id), onError: (e) => setError(getErrorMessage(e)) },
          )}>Continuar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

const EXTENSIONES = ".pdf,.doc,.docx,.jpg,.jpeg,.png"
const MAX_BYTES = 10 * 1024 * 1024

/** M.4.POS.3: documentos reservados, aceptación y presentación (también al subsanar). */
function DialogoTramite({ id, onCerrar, onHecho }: { id: number; onCerrar: () => void; onHecho: (m: string) => void }) {
  const postulacion = useQuery({
    queryKey: ["procesos", "postulacion", id],
    queryFn: async () => (await evalCol.getRows<Postulacion>(`/comunicaciones/procesos/postulaciones/${id}`))[0],
  })
  const accion = useAccionProceso()
  const adjuntar = useAdjuntarDocumento()
  const [error, setError] = useState<string | null>(null)
  const [acepta, setAcepta] = useState(false)
  const [propuesta, setPropuesta] = useState<string | null>(null)
  const p = postulacion.data
  const subir = (archivo: File | undefined, tipo: "SOPORTE" | "AUTORIZACION") => {
    if (!archivo) return
    if (archivo.size > MAX_BYTES) return setError("Cada archivo admite hasta 10 MB.")
    setError(null)
    adjuntar.mutate({ postulacion: id, archivo, tipo }, {
      onSuccess: () => postulacion.refetch(),
      onError: (e) => setError(getErrorMessage(e)),
    })
  }
  const presentar = async () => {
    setError(null)
    try {
      if (propuesta !== null) await accion.mutateAsync({ ruta: `/postulaciones/${id}`, metodo: "put", cuerpo: { PROPUESTA: propuesta, FOTO: p?.foto } })
      await accion.mutateAsync({ ruta: `/postulaciones/${id}/presentar`, cuerpo: { ACEPTA: "S" } })
      onHecho("Postulación presentada.")
    } catch (e) {
      setError(getErrorMessage(e))
    }
  }
  return (
    <Dialog open onOpenChange={(o) => !o && onCerrar()}>
      <DialogContent showCloseButton={false} className="max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Completar postulación</DialogTitle></DialogHeader>
        {error && <NoticeBanner onClose={() => setError(null)} variant="error" notice={{ id: 0, message: error }} />}
        {!p ? <Spinner /> : (
          <div className="flex flex-col gap-4">
            {p.motivo && <p className="text-sm">{p.motivo}</p>}
            {p.requisitos.filter((r) => r.resultado === "SUBSANAR").map((r) => (
              <p key={r.requisito} className="text-sm text-yellow">Subsanar: {r.requisito}{r.observacion ? ` — ${r.observacion}` : ""}</p>
            ))}
            <Field variant="outlined">
              <FieldLabel>* Propuesta o presentación</FieldLabel>
              <Textarea className={TEXTAREA_OUTLINED} maxLength={2000} value={propuesta ?? p.propuesta} onChange={(e) => setPropuesta(e.target.value)} />
            </Field>
            <Field variant="outlined">
              <FieldLabel>Documentos exigidos (reservados; hasta 5 archivos de 10 MB)</FieldLabel>
              <Input type="file" accept={EXTENSIONES} onChange={(e) => { subir(e.target.files?.[0], "SOPORTE"); e.target.value = "" }} />
            </Field>
            <Field variant="outlined">
              <FieldLabel>Autorización del acudiente (obligatoria para estudiantes; reservada)</FieldLabel>
              <Input type="file" accept={EXTENSIONES} onChange={(e) => { subir(e.target.files?.[0], "AUTORIZACION"); e.target.value = "" }} />
            </Field>
            {p.documentos.length > 0 && (
              <ul className="list-disc pl-5 text-sm">
                {p.documentos.map((d) => <li key={d.id}>{d.nombre} ({d.tipo === "AUTORIZACION" ? "autorización" : "soporte"})</li>)}
              </ul>
            )}
            <label className="flex items-center gap-2 text-sm">
              <Checkbox checked={acepta} onCheckedChange={(c) => setAcepta(Boolean(c))} /> Acepto las condiciones del proceso y la publicación
            </label>
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" color="neutral" onClick={onCerrar}>Guardar y salir</Button>
          <Button disabled={!acepta || accion.isPending || adjuntar.isPending} onClick={presentar}>Presentar postulación</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
