import { useState } from "react"
import type { ReactNode } from "react"
import { EstadoVacio } from "@/components/estado-vacio"

import { TableScreen, TableScreenBody, TableScreenHeader, TableScreenTitle } from "@/components/layout/table-screen"
import { NoticeBanner } from "@/components/notice/notice-banner"
import { NoticeOutlet, NoticeProvider, useNotify } from "@/components/notice/notice-context"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldLabel } from "@/components/ui/field"
import { ControlPointIcon, MagnifyingGlassIcon, DevicesIcon } from "@/components/ui/icons"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { getErrorMessage } from "@/lib/api-client"
import { toSelectItemsMap } from "@/lib/catalog-options"
import { cn } from "@/lib/utils"
import {
  useAbrirPuesto,
  useBuscarElector,
  useCancelarHabilitacion,
  useCerrarPuesto,
  useHabilitarEquipo,
  usePuestoJornadaQuery,
} from "@/features/comunicaciones/procesos/api/puesto-jornada"
import type { ElectorPuesto, EquipoPuesto, EstadoEquipo, PuestoJornada, TipoIncidencia } from "@/features/comunicaciones/procesos/api/puesto-jornada"
import type { EstadoPuesto } from "@/features/comunicaciones/procesos/api/procesos"
import { DialogoActivarEquipo } from "@/features/comunicaciones/procesos/components/puestos/dialogo-activar-equipo"
import { DialogoConfirmar, DialogoIncidencia, DialogoRetirarEquipo } from "@/features/comunicaciones/procesos/components/puestos/dialogos-jornada"
import { cursoCorto, documentoLegible, fechaHoraLocal, horarioPuesto } from "@/features/comunicaciones/procesos/lib/puestos"
import { puestoJornadaRoute } from "@/router"

const ESTADO_PUESTO: Record<EstadoPuesto, { label: string; color: "success" | "neutral" | "info" }> = {
  ABIERTO: { label: "Abierto", color: "success" },
  BORRADOR: { label: "Borrador", color: "neutral" },
  CERRADO: { label: "Cerrado", color: "info" },
}

const ESTADO_EQUIPO: Record<EstadoEquipo, { label: string; color: "success" | "info" | "neutral" | "warning" }> = {
  PENDIENTE: { label: "Por activar", color: "warning" },
  LIBRE: { label: "Libre", color: "success" },
  HABILITADO: { label: "Habilitado", color: "info" },
  EN_USO: { label: "En uso", color: "info" },
  RETIRADO: { label: "Retirado", color: "neutral" },
}

/**
 * M.4.PUE.3 Vista del jurado de votación: identificar al elector por su documento en el padrón de la
 * elección, habilitarle un equipo libre y atender los equipos del puesto. Se refresca sola: el equipo pasa
 * a Libre cuando el elector vota. Ningún dato de la elección del elector (Regla 3).
 */
export function PuestoJornadaPage() {
  return (
    <NoticeProvider>
      <Contenido />
    </NoticeProvider>
  )
}

function Contenido() {
  const { id } = puestoJornadaRoute.useParams()
  const puesto = Number(id)
  const q = usePuestoJornadaQuery(puesto)
  const { notify } = useNotify()
  const abrir = useAbrirPuesto(puesto)
  const cerrar = useCerrarPuesto(puesto)
  const [confirmarCierre, setConfirmarCierre] = useState(false)
  const p = q.data

  if (q.isPending) return <Spinner className="m-8" />
  if (q.isError || !p) {
    return <p className="m-8 text-sm text-red">{q.isError ? getErrorMessage(q.error) : "El puesto de votación no existe."}</p>
  }

  const e = ESTADO_PUESTO[p.estado]
  return (
    <TableScreen>
      <TableScreenHeader>
        <TableScreenTitle
          description={`${p.eleccionNombre} · Votación secreta · ${horarioPuesto(p)}`}
          action={
            <div className="flex flex-wrap gap-2">
              {p.puedeAbrir && (
                <Button
                  disabled={abrir.isPending}
                  onClick={() =>
                    abrir.mutate(undefined, {
                      onSuccess: () => notify("Puesto abierto."),
                      onError: (x) => notify(getErrorMessage(x), { variant: "error" }),
                    })
                  }
                >
                  Abrir puesto
                </Button>
              )}
              {p.puedeCerrar && <Button onClick={() => setConfirmarCierre(true)}>Cerrar puesto</Button>}
            </div>
          }
        >
          <span className="flex flex-wrap items-center gap-2">
            {p.nombre} · {p.lugar}
            <Badge variant="soft" color={e.color}>{e.label}</Badge>
          </span>
        </TableScreenTitle>
        <NoticeOutlet className="mx-(--screen-spacing) my-4" />
      </TableScreenHeader>
      <TableScreenBody contentClassName="flex flex-col gap-4">
        {p.estado === "BORRADOR" && !p.enHorario && (
          <p className="text-sm text-muted-foreground">El puesto se abre dentro de su horario ({horarioPuesto(p)}).</p>
        )}
        {p.estado === "ABIERTO" && !p.votacionAbierta && (
          <NoticeBanner notice={{ id: 1, message: "La votación de la elección no está abierta: no se pueden habilitar equipos." }} variant="warning" onClose={() => undefined} />
        )}
        <div className="grid gap-4 lg:grid-cols-2">
          <IdentificarElector jornada={p} />
          <EquiposDelPuesto jornada={p} />
        </div>
      </TableScreenBody>
      {confirmarCierre && (
        <ConfirmarCierre
          jornada={p}
          pendiente={cerrar.isPending}
          error={cerrar.isError ? cerrar.error : null}
          onCancelar={() => setConfirmarCierre(false)}
          onConfirmar={() =>
            cerrar.mutate(undefined, {
              onSuccess: () => {
                setConfirmarCierre(false)
                notify("Puesto cerrado. Todos los equipos quedaron retirados.")
              },
            })
          }
        />
      )}
    </TableScreen>
  )
}

/**
 * M.4.PUE.7: cerrar exige resolver antes toda habilitación sin usar (que vote o se cancele); el servidor
 * también lo rechaza.
 */
function ConfirmarCierre({
  jornada: p,
  pendiente,
  error,
  onCancelar,
  onConfirmar,
}: {
  jornada: PuestoJornada
  pendiente: boolean
  error: unknown
  onCancelar: () => void
  onConfirmar: () => void
}) {
  return (
    <DialogoConfirmar
      titulo={`¿Cerrar el ${p.nombre}?`}
      texto={`No se podrán habilitar más equipos en este puesto. Se registran ${p.votosPuesto} ${p.votosPuesto === 1 ? "voto recibido" : "votos recibidos"}. El equipo vuelve a la pantalla de espera.`}
      accion="Cerrar puesto"
      etiquetaCancelar="Cancelar"
      bloqueo={(() => {
        const x = p.equipos.find((q) => q.conElectorSinVotar)
        return x ? `Hay un elector habilitado en el Equipo ${x.numero}: espere a que vote o cancele su habilitación antes de cerrar.` : null
      })()}
      pendiente={pendiente}
      error={error}
      onCancelar={onCancelar}
      onConfirmar={onConfirmar}
    />
  )
}

// ── identificar al elector ──

function IdentificarElector({ jornada: p }: { jornada: PuestoJornada }) {
  const buscar = useBuscarElector(p.id)
  const [documento, setDocumento] = useState("")
  const [incidencia, setIncidencia] = useState<TipoIncidencia | null>(null)
  const { notify } = useNotify()
  const r = buscar.data

  return (
    <Card>
      <CardHeader>
        <CardTitle>Identificar al elector</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <form
          className="flex items-end gap-2"
          onSubmit={(ev) => {
            ev.preventDefault()
            if (documento.trim()) buscar.mutate(documento.trim())
          }}
        >
          <Field variant="outlined" className="flex-1">
            <FieldLabel htmlFor="elector-documento">Número de documento</FieldLabel>
            <Input
              id="elector-documento"
              inputMode="numeric"
              autoComplete="off"
              maxLength={20}
              placeholder="Buscar"
              value={documento}
              onChange={(ev) => {
                setDocumento(ev.target.value)
                buscar.reset()
              }}
            />
          </Field>
          <Button type="submit" disabled={!documento.trim() || buscar.isPending}>
            <MagnifyingGlassIcon data-icon="inline-start" />Buscar
          </Button>
        </form>
        <ErrorNoticeBanner error={buscar.isError ? buscar.error : null} />
        {r && <ResultadoElector jornada={p} elector={r} onIncidencia={setIncidencia} onHabilitado={() => {
          buscar.reset()
          setDocumento("")
        }} />}
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" color="neutral" size="sm" onClick={() => setIncidencia("SIN_DOCUMENTO")}>
            Sin documento o identidad dudosa
          </Button>
        </div>
      </CardContent>
      {incidencia && (
        <DialogoIncidencia
          puesto={p.id}
          tipo={incidencia}
          documento={incidencia === "NO_EN_PADRON" ? documento.trim() : ""}
          onCerrar={() => setIncidencia(null)}
          onHecho={(m) => {
            setIncidencia(null)
            notify(m)
          }}
        />
      )}
    </Card>
  )
}

function ResultadoElector({
  jornada: p,
  elector: r,
  onIncidencia,
  onHabilitado,
}: {
  jornada: PuestoJornada
  elector: ElectorPuesto
  onIncidencia: (t: TipoIncidencia) => void
  onHabilitado: () => void
}) {
  const habilitar = useHabilitarEquipo(p.id)
  const { notify } = useNotify()
  const libres = p.equipos.filter((x) => x.estado === "LIBRE")
  const [equipo, setEquipo] = useState<string>("")
  const opciones = libres.map((x) => ({ value: String(x.id), label: `Equipo ${x.numero}` }))
  const elegido = libres.some((x) => String(x.id) === equipo) ? equipo : ""

  if (r.estado === "NO_EN_PADRON") {
    return (
      <AvisoRojo titulo="No hay un elector con ese documento en el padrón de esta elección.">
        Compruebe el número. Si el elector cree que debería estar, la incidencia se registra y la tramita el Administrador del proceso.
        <div className="mt-3">
          <Button size="sm" variant="outline" color="neutral" onClick={() => onIncidencia("NO_EN_PADRON")}>Registrar incidencia</Button>
        </div>
      </AvisoRojo>
    )
  }
  if (r.estado === "YA_VOTO") {
    const { fecha, hora } = fechaHoraLocal(r.votoEn)
    return (
      <AvisoRojo titulo={`${r.nombre} ya votó.`}>
        Su participación consta desde el {fecha} a las {hora}, {r.canalVoto === "EN_PUESTO" ? "en puesto" : "en línea"}. No se le puede habilitar un equipo.
      </AvisoRojo>
    )
  }

  const bloqueado = p.estado !== "ABIERTO" || !p.votacionAbierta || !p.enHorario
  return (
    <div className="flex flex-col gap-3 rounded-lg border p-4">
      <div>
        <p className="font-semibold">{r.nombre}</p>
        <p className="text-sm text-muted-foreground">
          {[cursoCorto(r.curso), [r.tipoDocumento, documentoLegible(r.documento)].filter(Boolean).join(" ")].filter(Boolean).join(" · ")}
        </p>
      </div>
      <Badge variant="soft" color="success" className="self-start">Habilitada · aún no ha votado</Badge>
      {r.equipoHabilitado != null ? (
        <p className="text-sm">Ya tiene habilitado el Equipo {r.equipoHabilitado}.</p>
      ) : (
        <div className="flex flex-wrap items-end gap-2">
          <Field variant="outlined" className="min-w-40 flex-1">
            <FieldLabel htmlFor="habilitar-equipo">Equipo</FieldLabel>
            <Select items={toSelectItemsMap(opciones)} value={elegido} disabled={bloqueado || !libres.length} onValueChange={(v) => setEquipo(v ?? "")}>
              <SelectTrigger id="habilitar-equipo" variant="outlined" className="w-full">
                <SelectValue placeholder={libres.length ? "Seleccione" : "No hay equipos libres"} />
              </SelectTrigger>
              <SelectContent>
                {opciones.map((o) => (
                  <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Button
            disabled={bloqueado || !elegido || habilitar.isPending || r.id == null}
            onClick={() =>
              habilitar.mutate(
                { equipo: Number(elegido), elector: r.id as number },
                {
                  onSuccess: () => {
                    notify(`Equipo habilitado para ${r.nombre}.`)
                    onHabilitado()
                  },
                },
              )
            }
          >
            Habilitar equipo
          </Button>
        </div>
      )}
      <ErrorNoticeBanner error={habilitar.isError ? habilitar.error : null} />
    </div>
  )
}

function AvisoRojo({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div role="alert" className="rounded-lg border border-red-stroke bg-red-22 p-4 text-sm">
      <p className="font-semibold text-red">{titulo}</p>
      <div className="mt-1">{children}</div>
    </div>
  )
}

// ── equipos ──

function EquiposDelPuesto({ jornada: p }: { jornada: PuestoJornada }) {
  const { notify } = useNotify()
  const cancelar = useCancelarHabilitacion(p.id)
  const [activar, setActivar] = useState<{ equipo: number | null } | null>(null)
  const [retirar, setRetirar] = useState<EquipoPuesto | null>(null)
  const [cancelarEq, setCancelarEq] = useState<EquipoPuesto | null>(null)
  const cerrado = p.estado === "CERRADO"

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
        <CardTitle>Equipos del puesto</CardTitle>
        {!cerrado && (
          <Button size="sm" onClick={() => setActivar({ equipo: null })}>
            <ControlPointIcon data-icon="inline-start" />Activar equipo
          </Button>
        )}
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Equipo</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="text-right"><span className="sr-only">Acciones</span></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {p.equipos.length === 0 && (
              <TableRow>
                <TableCell colSpan={3}><EstadoVacio icono={<DevicesIcon />}>Aún no hay equipos activados.</EstadoVacio></TableCell>
              </TableRow>
            )}
            {p.equipos.map((x) => {
              const est = ESTADO_EQUIPO[x.estado]
              const habilitado = x.estado === "HABILITADO" || x.estado === "EN_USO"
              return (
                <TableRow key={x.id} className={cn(x.estado === "RETIRADO" && "opacity-50")}>
                  <TableCell className="font-medium">Equipo {x.numero}</TableCell>
                  <TableCell><Badge variant="soft" color={est.color}>{est.label}</Badge></TableCell>
                  <TableCell>
                    <div className="flex flex-wrap justify-end gap-2">
                      {habilitado && !cerrado && (
                        <Button size="sm" variant="outline" color="neutral" onClick={() => setCancelarEq(x)}>Cancelar habilitación</Button>
                      )}
                      {(x.estado === "RETIRADO" || x.estado === "PENDIENTE") && !cerrado && (
                        <Button size="sm" variant="outline" color="neutral" onClick={() => setActivar({ equipo: x.id })}>Activar</Button>
                      )}
                      {x.estado !== "RETIRADO" && !cerrado && (
                        <Button size="sm" variant="outline" color="destructive" onClick={() => setRetirar(x)}>Retirar equipo</Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
        <div className="grid grid-cols-2 gap-3">
          <Kpi valor={p.habilitadosEleccion} etiqueta="Habilitados en la elección" />
          <Kpi valor={p.votosPuesto} etiqueta="Votos recibidos en este puesto" />
        </div>
      </CardContent>
      {activar && <DialogoActivarEquipo puesto={p.id} equipo={activar.equipo} onCerrar={() => setActivar(null)} />}
      {retirar && (
        <DialogoRetirarEquipo
          puesto={p.id}
          equipo={retirar}
          onCerrar={() => setRetirar(null)}
          onHecho={(m) => {
            setRetirar(null)
            notify(m)
          }}
        />
      )}
      {cancelarEq && (
        <DialogoConfirmar
          titulo={`¿Cancelar la habilitación del Equipo ${cancelarEq.numero}?`}
          texto="El elector todavía no ha votado: podrá pasar a otro equipo. El equipo queda libre."
          accion="Cancelar habilitación"
          pendiente={cancelar.isPending}
          error={cancelar.isError ? cancelar.error : null}
          onCancelar={() => setCancelarEq(null)}
          onConfirmar={() =>
            cancelar.mutate(cancelarEq.id, {
              onSuccess: () => {
                notify(`Se canceló la habilitación del Equipo ${cancelarEq.numero}.`)
                setCancelarEq(null)
              },
            })
          }
        />
      )}
    </Card>
  )
}

function Kpi({ valor, etiqueta }: { valor: number; etiqueta: string }) {
  return (
    <div className="flex flex-col rounded-lg border p-3">
      <span className="text-2xl font-semibold tabular-nums">{valor}</span>
      <span className="text-xs text-muted-foreground">{etiqueta}</span>
    </div>
  )
}
