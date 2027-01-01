import { ParticipacionPanel } from "@/features/comunicaciones/procesos/components/participacion-panel"
import { DialogoSeleccionMotivada } from "@/features/comunicaciones/procesos/components/dialogo-seleccion-motivada"
import { DialogoDecisionIniciada } from "@/features/comunicaciones/procesos/components/dialogo-decision-iniciada"
import { eleccionesEnDecision } from "@/features/comunicaciones/procesos/lib/comparar-version"
import { useState } from "react"
import { ReclamacionesFormalizacion } from "@/features/comunicaciones/procesos/components/reclamaciones-formalizacion"
import { FileTextIcon, PaperPlaneTiltIcon, XIcon } from "@/components/ui/icons"
import { DialogoPublicar } from "@/features/comunicaciones/procesos/components/dialogo-publicar"
import { DialogoEliminarEleccion } from "@/features/comunicaciones/procesos/components/dialogo-eliminar-proceso"
import { DialogoAnular } from "@/features/comunicaciones/procesos/components/dialogo-anular"
import { DialogoReanudar } from "@/features/comunicaciones/procesos/components/dialogo-reanudar"
import { DialogoSuspender } from "@/features/comunicaciones/procesos/components/dialogo-suspender"
import { DialogoEleccionVinculada } from "@/features/comunicaciones/procesos/components/dialogo-eleccion-vinculada"

import {
  TableScreen,
  TableScreenBody,
  TableScreenHeader,
  TableScreenTitle,
} from "@/components/layout/table-screen"
import { NoticeOutlet, NoticeProvider, useNotify } from "@/components/notice/notice-context"
import { NoticeBanner } from "@/components/notice/notice-banner"
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldLabel } from "@/components/ui/field"
import { SelectOpciones } from "@/components/select-opciones"
import { Spinner } from "@/components/ui/spinner"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea, TEXTAREA_OUTLINED } from "@/components/ui/textarea"
import { getErrorMessage } from "@/lib/api-client"
import { cn } from "@/lib/utils"
import { CampoArchivo } from "@/components/campo-archivo"
import { CharacterCounter } from "@/components/ui/character-counter"
import { DialogoEleccion, DialogoProceso, DialogoTexto } from "@/features/comunicaciones/procesos/components/dialogos"
import { paths } from "@/config/paths"
import { procesoDetalleRoute } from "@/router"
import {
  ETAPA_LABEL,
  FUNCION_LABEL,
  METODO_LABEL,
  fechaCorta,
  useAccionProceso,
  useActasQuery,
  useCandidaturasQuery,
  useDescargarActa,
  useProcesoQuery,
  useSeleccionMotivada,
} from "@/features/comunicaciones/procesos/api/procesos"
import type { EleccionProceso, Funcion, Proceso } from "@/features/comunicaciones/procesos/api/procesos"
import { PostulacionesPanel } from "@/features/comunicaciones/procesos/components/postulaciones/postulaciones-panel"
import { PadronPanel } from "@/features/comunicaciones/procesos/components/padron/padron-panel"
import { ValoracionPanel } from "@/features/comunicaciones/procesos/components/valoracion/valoracion-panel"
import { PuestosPanel } from "@/features/comunicaciones/procesos/components/puestos/puestos-panel"

export function ProcesoDetallePage() {
  return (
    <NoticeProvider>
      <Contenido />
    </NoticeProvider>
  )
}

function Contenido() {
  const { id } = procesoDetalleRoute.useParams()
  const q = useProcesoQuery(Number(id))
  const { notify } = useNotify()
  const [editar, setEditar] = useState(false)
  const [agregar, setAgregar] = useState(false)
  const [eliminar, setEliminar] = useState(false)
  const [publicar, setPublicar] = useState(false)
  const navigate = procesoDetalleRoute.useNavigate()
  const hecho = (m: string) => notify(m)
  if (q.isPending) return <Spinner className="m-6" />
  if (q.isError || !q.data) return <p className="p-6 text-sm text-red">{q.isError ? getErrorMessage(q.error) : "El proceso no existe."}</p>
  const p = q.data
  const admin = p.misFunciones.includes("ADMINISTRADOR")
  return (
    <TableScreen>
      <TableScreenHeader>
        <TableScreenTitle
          description={p.objeto}
          action={
            admin ? (
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" color="neutral" onClick={() => setEditar(true)}>Modificar</Button>
                {!p.publicadoEn && <Button variant="outline" color="destructive" onClick={() => setEliminar(true)}>Eliminar</Button>}
                {!p.publicadoEn && <Button variant="outline" color="neutral" onClick={() => setAgregar(true)}>Agregar elección</Button>}
                {!p.publicadoEn && <Button onClick={() => setPublicar(true)}>Publicar convocatoria</Button>}
              </div>
            ) : undefined
          }
        >
          {p.nombre}
        </TableScreenTitle>
        <NoticeOutlet className="mx-(--screen-spacing) my-4" />
        {publicar && <DialogoPublicar id={p.id} onCerrar={() => setPublicar(false)} onHecho={() => setPublicar(false)} />}
      </TableScreenHeader>
      <TableScreenBody contentClassName="flex flex-col gap-4">
      <p className="text-xs text-muted-foreground">Convocatoria versión {p.version}{p.publicadoEn ? ` · publicada ${fechaCorta(p.publicadoEn)}` : " · sin publicar"}</p>
      {p.reglamento && (
        <section>
          <h2 className="text-base font-semibold">Reglamento</h2>
          <p className="whitespace-pre-wrap text-sm">{p.reglamento}</p>
        </section>
      )}
      {p.funciones.length > 0 && (
        <section className="text-sm">
          <h2 className="text-base font-semibold">Funciones</h2>
          <ul className="list-disc pl-5">
            {p.funciones.map((f) => <li key={`${f.usuario}-${f.funcion}`}>{FUNCION_LABEL[f.funcion]}: {f.nombre}</li>)}
          </ul>
        </section>
      )}
      {p.elecciones.length === 0 ? <p className="text-sm text-muted-foreground">Agrega al menos una elección o selección.</p> : (
        <Tabs defaultValue={String(p.elecciones[0].id)}>
          <TabsList>
            {p.elecciones.map((e) => <TabsTrigger key={e.id} value={String(e.id)}>{e.nombre}</TabsTrigger>)}
          </TabsList>
          {p.elecciones.map((e) => (
            <TabsContent key={e.id} value={String(e.id)}>
              <PanelEleccion proceso={p} e={e} onHecho={hecho} />
            </TabsContent>
          ))}
        </Tabs>
      )}
      {editar && <DialogoProceso proceso={p} onCerrar={() => setEditar(false)} onHecho={(m) => { setEditar(false); notify(m) }} />}
      {eliminar && (
        <DialogoTexto titulo="Eliminar proceso" descripcion="Se elimina con sus elecciones en preparación y queda en la Bitácora."
          accion={`/${p.id}/eliminar`} metodo="patch" onCerrar={() => setEliminar(false)}
          onHecho={() => navigate({ to: paths.app.comunicacionesProcesos.getHref() })} />
      )}
      {agregar && <DialogoEleccion proceso={p} onCerrar={() => setAgregar(false)} onHecho={(m) => { setAgregar(false); notify(m) }} />}
      </TableScreenBody>
    </TableScreen>
  )
}

type Texto = { titulo: string; etiqueta?: string; descripcion?: string; accion: string; metodo?: "patch"; campo?: string; extra?: Record<string, unknown> }

type Paso = { titulo: string; consecuencia: string; boton: string; ruta: string; mensaje: string }

const PASOS = {
  abrir: {
    titulo: "¿Abrir la votación?",
    consecuencia: "Se avisa a las personas habilitadas y desde ahora pueden votar. El padrón y las candidaturas quedan como están y no se puede volver atrás.",
    boton: "Abrir votación",
    ruta: "abrir-votacion",
    mensaje: "Votación abierta.",
  },
  cerrar: {
    titulo: "¿Cerrar la votación y escrutar?",
    consecuencia: "Nadie más podrá votar y se cuentan los votos recibidos. No se puede volver a abrir.",
    boton: "Cerrar y escrutar",
    ruta: "cerrar-votacion",
    mensaje: "Votación cerrada y escrutinio generado.",
  },
  publicar: {
    titulo: "¿Publicar los resultados provisionales?",
    consecuencia: "Se avisa a votantes y candidatos y, si la elección tiene plazo de reclamaciones, empieza a correr. No se puede deshacer.",
    boton: "Publicar resultados",
    ruta: "publicar-resultados",
    mensaje: "Resultados provisionales publicados.",
  },
  formalizar: {
    titulo: "¿Formalizar la elección?",
    consecuencia: "Se genera el acta definitiva con los resultados actuales. No se puede deshacer.",
    boton: "Formalizar",
    ruta: "formalizar",
    mensaje: "Acta definitiva generada.",
  },
} satisfies Record<string, Paso>

function PanelEleccion({ proceso, e, onHecho }: { proceso: Proceso; e: EleccionProceso; onHecho: (m: string) => void }) {
  const mias = (f: Funcion) => proceso.misFunciones.includes(f)
  const [editar, setEditar] = useState(false)
  const [texto, setTexto] = useState<Texto | null>(null)
  const [decidir, setDecidir] = useState<"seleccion" | "decision" | null>(null)
  const [suspender, setSuspender] = useState(false)
  const [reanudar, setReanudar] = useState(false)
  const [anular, setAnular] = useState(false)
  const [borrar, setBorrar] = useState(false)
  const [vinculada, setVinculada] = useState(false)
  const admin = mias("ADMINISTRADOR")
  const m = useAccionProceso()
  const { notify } = useNotify()
  const [paso, setPaso] = useState<Paso | null>(null)
  const base = `/elecciones/${e.id}`
  const ejecutar = ({ ruta, mensaje }: Paso) =>
    m.mutate(
      { ruta: `${base}/${ruta}` },
      {
        onSuccess: () => notify(mensaje),
        onError: (x) => notify(getErrorMessage(x), { variant: "error" }),
        onSettled: () => setPaso(null),
      },
    )
  const cerrada = ["RESULTADOS", "RECLAMACIONES", "FORMALIZACION", "CERRADA"].includes(e.etapa)
  return (
    <div className="flex flex-col gap-4 pt-2">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <Badge variant="soft" color="info">{ETAPA_LABEL[e.etapa]}</Badge>
        {e.condicion !== "NORMAL" && <Badge variant="soft" color="warning">{e.condicion === "SUSPENDIDA" ? "Suspendida" : "Anulada"}</Badge>}
        <span>{e.metodo === "VOTACION" ? "Votación secreta" : METODO_LABEL[e.metodo]} · {e.titulares} titular(es), {e.suplentes} suplente(s)</span>
        <span className="text-muted-foreground">Postulaciones {fechaCorta(e.postulacionDesde)} – {fechaCorta(e.postulacionHasta)}</span>
        {e.reclamacionHasta && <span className="text-muted-foreground">Reclamaciones hasta {fechaCorta(e.reclamacionHasta)}</span>}
      </div>
      <div className="flex flex-wrap gap-2">
        {admin && e.condicion !== "ANULADA" && e.etapa !== "CERRADA" && <Button size="sm" variant="outline" color="neutral" onClick={() => setEditar(true)}>Modificar</Button>}
        {admin && e.etapa === "PREPARACION" && <Button size="sm" variant="outline" color="destructive" onClick={() => setBorrar(true)}>Eliminar</Button>}
        {admin && e.etapa === "DECISION" && e.metodo === "VOTACION" && !e.canal && <Button size="sm" onClick={() => setPaso(PASOS.abrir)}>Abrir votación</Button>}
        {mias("ESCRUTINIO") && e.etapa === "DECISION" && e.canal && <Button size="sm" onClick={() => setPaso(PASOS.cerrar)}>Cerrar y escrutar</Button>}
        {mias("SELECTOR") && e.etapa === "DECISION" && e.metodo !== "VOTACION" && <Button size="sm" onClick={() => setDecidir("seleccion")}>Registrar selección</Button>}
        {(mias("ESCRUTINIO") || mias("SELECTOR")) && e.etapa === "RESULTADOS" && <Button size="sm" onClick={() => setPaso(PASOS.publicar)}>Publicar resultados</Button>}
        {(mias("ESCRUTINIO") || mias("SELECTOR") || mias("RECLAMACIONES")) && ["RESULTADOS", "RECLAMACIONES", "FORMALIZACION"].includes(e.etapa) && <Button size="sm" variant="outline" color="neutral" onClick={() => setDecidir("decision")}>Decisión documentada</Button>}
        {mias("FORMALIZACION") && ["RECLAMACIONES", "FORMALIZACION"].includes(e.etapa) && <Button size="sm" onClick={() => setPaso(PASOS.formalizar)}>Formalizar</Button>}
        {admin && e.condicion === "NORMAL" && e.etapa !== "CERRADA" && e.etapa !== "PREPARACION" && <Button size="sm" variant="outline" color="neutral" onClick={() => setSuspender(true)}>Suspender</Button>}
        {admin && e.condicion === "SUSPENDIDA" && <Button size="sm" variant="outline" color="neutral" onClick={() => setReanudar(true)}>Reanudar</Button>}
        {proceso.puedeAnular && e.condicion !== "ANULADA" && e.etapa !== "PREPARACION" && <Button size="sm" variant="outline" color="destructive" onClick={() => setAnular(true)}>Anular</Button>}
        {admin && (cerrada || e.condicion === "ANULADA") && <Button size="sm" variant="outline" color="neutral" onClick={() => setVinculada(true)}>Crear elección vinculada</Button>}
      </div>
      <Tabs defaultValue="candidaturas">
        <TabsList>
          <TabsTrigger value="candidaturas">Candidaturas</TabsTrigger>
          {(admin || mias("REVISOR")) && <TabsTrigger value="postulaciones">Postulaciones</TabsTrigger>}
          {e.metodo === "VOTACION" && (admin || mias("ESCRUTINIO")) && <TabsTrigger value="padron">Padrón</TabsTrigger>}
          {e.metodo === "VALORACION_COMITE" && (admin || mias("SELECTOR")) && <TabsTrigger value="valoracion">Valoración</TabsTrigger>}
          {e.metodo === "VOTACION" && e.etapa === "DECISION" && e.condicion === "NORMAL" && e.canal && (admin || mias("ESCRUTINIO") || proceso.puedeAnular) && <TabsTrigger value="participacion">Participación</TabsTrigger>}
          {e.metodo === "VOTACION" && e.canalEnPuesto && (admin || mias("ESCRUTINIO")) && <TabsTrigger value="puestos">Puestos de votación</TabsTrigger>}
          <TabsTrigger value="resultados">Resultados y actas</TabsTrigger>
          <TabsTrigger value="reclamaciones">Reclamaciones y formalización</TabsTrigger>
        </TabsList>
        <TabsContent value="candidaturas"><Candidaturas e={e} /></TabsContent>
        <TabsContent value="postulaciones"><PostulacionesPanel proceso={proceso} e={e} revisor={mias("REVISOR")} admin={admin} /></TabsContent>
        <TabsContent value="padron"><PadronPanel e={e} admin={admin} /></TabsContent>
        <TabsContent value="valoracion"><ValoracionPanel proceso={proceso} e={e} /></TabsContent>
        <TabsContent value="participacion"><ParticipacionPanel e={e} /></TabsContent>
        <TabsContent value="puestos"><PuestosPanel e={e} /></TabsContent>
        <TabsContent value="resultados">
          <Resultados
            e={e}
            admin={admin && (cerrada || e.condicion === "ANULADA")}
            puedePublicar={(mias("ESCRUTINIO") || mias("SELECTOR")) && e.etapa === "RESULTADOS"}
            onPublicar={() => setPaso(PASOS.publicar)}
            onVinculada={() => setVinculada(true)}
          />
        </TabsContent>
        <TabsContent value="reclamaciones"><ReclamacionesFormalizacion proceso={proceso} e={e} reclamaciones={mias("RECLAMACIONES")} formalizacion={mias("FORMALIZACION")} onRepetir={() => setVinculada(true)} onAnular={proceso.puedeAnular ? () => setAnular(true) : undefined} /></TabsContent>
      </Tabs>
      <AlertDialog open={paso != null} onOpenChange={(abierto) => !abierto && !m.isPending && setPaso(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{paso?.titulo}</AlertDialogTitle>
            <AlertDialogDescription>
              {e.nombre}. {paso?.consecuencia}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel variant="outline" color="neutral" disabled={m.isPending}>
              Cancelar
            </AlertDialogCancel>
            <Button disabled={m.isPending} aria-busy={m.isPending} onClick={() => paso && ejecutar(paso)}>
              {m.isPending && <Spinner data-icon="inline-start" />}
              {paso?.boton}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {editar && eleccionesEnDecision([e]).length > 0 && <DialogoDecisionIniciada nombre={e.nombre} onCerrar={() => setEditar(false)} />}
      {editar && eleccionesEnDecision([e]).length === 0 && <DialogoEleccion proceso={proceso} eleccion={e} onCerrar={() => setEditar(false)} onHecho={(x) => { setEditar(false); onHecho(x) }} />}
      {texto && <DialogoTexto {...texto} onCerrar={() => setTexto(null)} onHecho={(x) => { setTexto(null); onHecho(x) }} />}
      {vinculada && <DialogoEleccionVinculada e={e} onCerrar={() => setVinculada(false)} onHecho={() => { setVinculada(false); onHecho("Elección vinculada creada, sin trasladar votos.") }} />}
      {borrar && <DialogoEliminarEleccion eleccion={e} proceso={proceso.nombre} onCerrar={() => setBorrar(false)} onHecho={() => { setBorrar(false); onHecho("Elección eliminada.") }} />}
      {anular && <DialogoAnular procesoId={proceso.id} eleccionId={e.id} onCerrar={() => setAnular(false)} onHecho={() => { setAnular(false); onHecho("Elección anulada.") }} />}
      {reanudar && <DialogoReanudar procesoId={proceso.id} eleccionId={e.id} onCerrar={() => setReanudar(false)} onHecho={() => { setReanudar(false); onHecho("Elección reanudada.") }} />}
      {suspender && <DialogoSuspender procesoId={proceso.id} eleccionId={e.id} onCerrar={() => setSuspender(false)} onHecho={() => { setSuspender(false); onHecho("Elección suspendida.") }} />}
      {decidir === "seleccion" && <DialogoSeleccionMotivada e={e} onCerrar={() => setDecidir(null)} onHecho={(x) => { setDecidir(null); onHecho(x) }} />}
      {decidir === "decision" && <DialogoDecision e={e} tipo={decidir} onCerrar={() => setDecidir(null)} onHecho={(x) => { setDecidir(null); onHecho(x) }} />}
    </div>
  )
}

function Candidaturas({ e }: { e: EleccionProceso }) {
  const q = useCandidaturasQuery(e.id)
  if (q.isPending) return <Spinner />
  if (!e.listaPublicadaEn) return <p className="py-4 text-sm text-muted-foreground">La lista definitiva aún no se ha publicado.</p>
  if (!q.data?.length) return <p className="py-4 text-sm text-muted-foreground">No hay candidaturas habilitadas.</p>
  return (
    <ul className="flex flex-col gap-2 py-2">
      {q.data.map((c) => <li key={c.id} className="rounded border p-3 text-sm"><p className="font-medium">{c.nombre}</p><p className="whitespace-pre-wrap">{c.propuesta}</p></li>)}
    </ul>
  )
}

const MECANISMO_LABEL: Record<string, string> = { DECISION: "decisión documentada", SEGUNDA_VUELTA: "segunda vuelta", NUEVA_VOTACION: "nueva votación" }

/**
 * M.4.ESC.1 Escrutinio y resultados provisionales (Informe 9.8): tarjeta «Escrutinio · {elección}» con la
 * insignia del estado, «Generar acta» (PDF de la última versión) y «Publicar acta» (publica los resultados
 * provisionales; solo escrutinio o selector en la etapa Resultados). Conteos en cuatro columnas, barras por
 * candidatura con el voto en blanco en gris (porcentaje sobre votos aceptados, como el acta) y las
 * incidencias con el mecanismo publicado: no se resuelven solas (Regla 14). Quien administra crea la
 * elección vinculada desde la incidencia cuando el mecanismo es repetir la votación.
 */
function Resultados({ e, puedePublicar, admin, onPublicar, onVinculada }: {
  e: EleccionProceso
  puedePublicar: boolean
  admin: boolean
  onPublicar: () => void
  onVinculada: () => void
}) {
  const q = useActasQuery(e.id)
  const descargar = useDescargarActa()
  const { notify } = useNotify()
  if (q.isPending) return <Spinner />
  if (!q.data?.length) return <p className="py-4 text-sm text-muted-foreground">Aún no hay resultados publicados.</p>
  const [ultima] = q.data
  const c = ultima.contenido
  const definitiva = ultima.tipo === "DEFINITIVA"
  const generar = (acta: number) =>
    descargar.mutate({ eleccion: e.id, acta }, { onError: (x) => notify(getErrorMessage(x), { variant: "error" }) })
  const barras = [
    ...(c.candidaturas ?? []).map((k) => ({ ...k, blanco: false })),
    ...(c.blancos != null ? [{ nombre: "Voto en blanco", votos: c.blancos, blanco: true }] : []),
  ]
  const mecanismo = MECANISMO_LABEL[e.mecanismoEmpate ?? ""] ?? "nueva votación"
  const repetir = e.mecanismoEmpate !== "DECISION"
  return (
    <div className="flex flex-col gap-4 py-2 text-sm">
      <section className="rounded-lg border bg-card">
        <header className="flex flex-wrap items-center gap-2 border-b px-5 py-3">
          <h3 className="text-base font-semibold">Escrutinio · {e.nombre}</h3>
          <Badge variant="soft" color={definitiva ? "success" : "warning"}>{definitiva ? "Definitivos" : "Provisionales"}</Badge>
          <div className="ml-auto flex gap-2">
            <Button variant="outline" color="neutral" disabled={descargar.isPending} onClick={() => generar(ultima.id)}>
              <FileTextIcon data-icon="inline-start" />
              Generar acta
            </Button>
            {puedePublicar && (
              <Button onClick={onPublicar}>
                <PaperPlaneTiltIcon data-icon="inline-start" />
                Publicar acta
              </Button>
            )}
          </div>
        </header>
        <div className="flex flex-col gap-4 px-5 py-4">
          {c.votos != null && (
            <dl className="grid grid-cols-2 gap-y-3 sm:grid-cols-4 sm:divide-x">
              <Cifra valor={c.habilitados} etiqueta="Habilitados" />
              <Cifra valor={c.votos} etiqueta="Votos aceptados" />
              <Cifra valor={c.participacionPct != null ? `${pct(c.participacionPct)} %` : undefined} etiqueta="Participación" />
              <Cifra valor={c.abstencion} etiqueta="Abstención" />
            </dl>
          )}
          {c.votos != null && barras.length > 0 && (
            <ul className="flex flex-col gap-2">
              {barras.map((k) => {
                const p = c.votos ? (k.votos * 100) / c.votos : 0
                return (
                  <li key={k.nombre} className="grid grid-cols-[8rem_minmax(0,26rem)_auto] items-center gap-4">
                    <span className="truncate">{k.nombre}</span>
                    <span className="h-2.5 overflow-hidden rounded-full bg-muted" aria-hidden>
                      <span className={cn("block h-full rounded-full", k.blanco ? "bg-muted-foreground" : "bg-primary")} style={{ width: `${p}%` }} />
                    </span>
                    <span className="tabular-nums">{k.votos} ({pct(p)} %)</span>
                  </li>
                )
              })}
            </ul>
          )}
          {c.votos == null && c.candidaturas?.map((k) => <p key={k.nombre}>{k.nombre}: {k.votos}</p>)}
          {c.incidencias?.map((i) => (
            <div key={i} role="alert" className="flex gap-3 rounded-lg border border-orange-stroke bg-orange-22 px-5 py-4">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-orange font-bold text-white" aria-hidden>!</span>
              <div className="flex flex-col gap-2">
                <p className="text-base">Incidencia: {i.replace(/\.?$/, ".")}</p>
                <p>
                  Mecanismo publicado: {mecanismo}.
                  {admin && repetir && (
                    <Button variant="link" color="primary" className="ml-1 h-auto p-0" onClick={onVinculada}>Crear elección vinculada</Button>
                  )}
                </p>
              </div>
            </div>
          ))}
          {e.reclamacionHasta && !definitiva && <p className="text-muted-foreground">Plazo de reclamaciones hasta {fechaCorta(e.reclamacionHasta)}</p>}
        </div>
      </section>
      {c.motivacion && <p className="whitespace-pre-wrap">Motivación: {c.motivacion}</p>}
      <p>Elegidos: {c.elegidos?.length ? c.elegidos.map((x) => `${x.nombre} (${x.condicion === "SUPLENTE" ? "suplente" : "titular"})`).join(", ") : "—"}</p>
      <div>
        <h3 className="text-base font-semibold">Actas</h3>
        <ul className="flex flex-col gap-1">
          {q.data.map((a) => (
            <li key={a.id} className="flex items-center gap-2">
              Versión {a.version} · {a.tipo === "DEFINITIVA" ? "Definitiva" : "Provisional"} · {fechaCorta(a.creadoEn)}
              <Button size="sm" variant="link" onClick={() => generar(a.id)}>PDF</Button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

const pct = (n: number) => n.toLocaleString("es-CO", { maximumFractionDigits: 1 })

function Cifra({ valor, etiqueta }: { valor: number | string | undefined; etiqueta: string }) {
  return (
    <div className="flex flex-col-reverse px-4 first:pl-0">
      <dt className="text-sm text-muted-foreground">{etiqueta}</dt>
      <dd className="text-2xl font-semibold tabular-nums">{valor ?? "—"}</dd>
    </div>
  )
}

/**
 * Selección motivada o decisión documentada: entre candidaturas habilitadas y dentro de los cupos. La
 * selección (Informe 9.7) muestra «n de N cupos», exige motivación (hasta 500) y soporte, que va por
 * file-service (`useSeleccionMotivada`).
 */
function DialogoDecision({ e, tipo, onCerrar, onHecho }: { e: EleccionProceso; tipo: "seleccion" | "decision"; onCerrar: () => void; onHecho: (m: string) => void }) {
  const candidaturas = useCandidaturasQuery(e.id)
  const m = useAccionProceso()
  const seleccion = useSeleccionMotivada()
  const [condicion, setCondicion] = useState<Record<number, string>>({})
  const [motivacion, setMotivacion] = useState("")
  const [soporte, setSoporte] = useState<File | null>(null)
  const [intento, setIntento] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const esSeleccion = tipo === "seleccion"
  const personas = Object.entries(condicion).filter(([, c]) => c).map(([id, c]) => ({ POSTULACION: Number(id), CONDICION: c }))
  const cupos = e.titulares + e.suplentes
  const excede = personas.length > cupos
  const maxMotivacion = esSeleccion ? 500 : 2000
  const pendiente = m.isPending || seleccion.isPending
  const guardar = () => {
    setIntento(true)
    setError(null)
    if (!personas.length || excede || !motivacion.trim() || (esSeleccion && !soporte)) return
    const alTerminar = { onSuccess: () => onHecho("Decisión registrada; nueva versión del acta."), onError: (x: unknown) => setError(getErrorMessage(x)) }
    if (esSeleccion) seleccion.mutate({ eleccion: e.id, personas, motivacion: motivacion.trim(), soporte: soporte as File }, alTerminar)
    else m.mutate({ ruta: `/elecciones/${e.id}/decision`, cuerpo: { PERSONAS: personas, MOTIVACION: motivacion.trim() } }, alTerminar)
  }
  return (
    <Dialog open onOpenChange={(o) => !o && !pendiente && onCerrar()}>
      <DialogContent showCloseButton={false} className="max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{esSeleccion ? "Registrar selección" : "Decisión documentada"}</DialogTitle></DialogHeader>
        {error && <NoticeBanner onClose={() => setError(null)} variant="error" notice={{ id: 0, message: error }} />}
        <div className="flex items-center justify-between gap-2 text-sm">
          <span className="text-muted-foreground">Cupos: {e.titulares} titular(es) y {e.suplentes} suplente(s).</span>
          <span className={cn("font-medium tabular-nums", excede && "text-red")}>{personas.length} de {cupos} cupos</span>
        </div>
        {excede && <p role="alert" className="text-sm text-red">Seleccionó más personas que cupos. Deje {cupos}.</p>}
        {!candidaturas.isPending && !candidaturas.data?.length && <p className="text-sm text-muted-foreground">No hay candidaturas habilitadas.</p>}
        {(candidaturas.data ?? []).map((c) => (
          <Field variant="outlined" key={c.id}>
            <FieldLabel>{c.nombre}</FieldLabel>
            <SelectOpciones
              value={condicion[c.id] ?? ""}
              onValueChange={(x) => setCondicion((v) => ({ ...v, [c.id]: x }))}
              opciones={[
                { value: "", label: "No seleccionado" },
                { value: "TITULAR", label: "Titular" },
                { value: "SUPLENTE", label: "Suplente" },
              ]}
            />
          </Field>
        ))}
        {intento && !personas.length && <p className="text-xs text-red">Seleccione al menos una persona.</p>}
        <Field variant="outlined" data-invalid={(intento && !motivacion.trim()) || undefined}>
          <FieldLabel htmlFor="decision-motivacion">Motivación <span className="text-red">*</span></FieldLabel>
          <Textarea placeholder="Agregar"
            id="decision-motivacion"
            className={TEXTAREA_OUTLINED}
            value={motivacion}
            maxLength={maxMotivacion}
            aria-invalid={(intento && !motivacion.trim()) || undefined}
            onChange={(x) => setMotivacion(x.target.value)}
          />
          <CharacterCounter value={motivacion} max={maxMotivacion} />
        </Field>
        {esSeleccion && (
          <CampoArchivo
            id="decision-soporte"
            label="Soporte"
            required
            archivo={soporte}
            onChange={setSoporte}
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
            error={intento && !soporte ? "Adjunte el soporte de la selección." : undefined}
            disabled={pendiente}
          />
        )}
        <DialogFooter className="items-center">
          <p className="mr-auto text-xs text-muted-foreground">Los campos marcados con <span className="text-red">*</span> son obligatorios.</p>
          <Button variant="outline" color="neutral" disabled={pendiente} onClick={onCerrar}><XIcon data-icon="inline-start" />Cancelar</Button>
          <Button disabled={pendiente || excede} onClick={guardar}>Guardar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
