import { useState } from "react"
import { isAxiosError } from "axios"
import { toast } from "sonner"

import { NoticeBanner } from "@/components/notice/notice-banner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  CheckIcon,
  PencilIcon,
  PlusIcon,
  ProhibitIcon,
  UserIcon,
  WarningIcon,
  XIcon,
} from "@/components/ui/icons"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

import { DialogAutorizarDatos } from "@/features/autorizacion-datos/components/dialog-autorizar-datos"
import { AvisoAutorizacionPendiente } from "@/features/autorizacion-datos/components/aviso-autorizacion-pendiente"
import { listarNombres, nombresAutorizados, pendientesDe } from "@/features/autorizacion-datos/lib/autorizaciones"
import {
  acusarUbicacion,
  ampliarInscripcionPublica,
  anularInscripcionPublica,
  autorizarConsultaPublica,
  conUbicacion,
  editarOpcionesPublica,
  elegirOpcionPublica,
  responderUbicacion,
  type CredencialesConsulta,
} from "@/features/publico/consultar/api/consulta-publica"
import { ESTADO_OPCION_UI } from "@/features/coverage/inscripcion-reservas/api/ui-mappings-inscripcion"
import { MatriculaSelectField } from "@/features/coverage/matricula/components/forms/form-create-matricula"
import {
  type EstadoInscripcionPublica,
  type InscripcionConsulta,
  type OpcionConsulta,
} from "@/features/publico/consultar/datos-demo"
import { ESTADO_INSCRIPCION, TEXTO_AUTORIZACION_PENDIENTE } from "@/features/publico/consultar/ui-mappings"
import { lugarDe } from "@/features/publico/consultar/utils"
import { avisoDe } from "@/features/publico/consultar/components/aviso-inscripcion"
import { DialogAmpliarInscripcion } from "@/features/publico/consultar/components/dialog-ampliar-inscripcion"
import { DialogEditarOpciones } from "@/features/publico/consultar/components/dialog-editar-opciones"

function EstadoOpcionBadge({ opcion }: { opcion: OpcionConsulta }) {
  const ui = ESTADO_OPCION_UI[opcion.estado]
  const detalle = opcion.elegida ? " · Elegida" : opcion.reservada ? " · Reservada" : ""
  return (
    <Badge variant="soft" color={ui.color}>
      {ui.label}
      {opcion.estado === "ADMITIDA" ? detalle : ""}
    </Badge>
  )
}

/**
 * U.3 Consultar inscripción: el aspirante, el aviso de lo que hay que hacer y la tabla de opciones. Cada acción
 * reusa el código de la consulta (sso eval-col-inscripcion-publica-*, eval-col-ubicacion-publica-*).
 */
export function ResultadoInscripcion({
  inicial,
  credenciales,
  onEstadoChange,
}: {
  inicial: InscripcionConsulta
  /** Número, documento y código con los que se consultó: las acciones los reusan. */
  credenciales: CredencialesConsulta | null
  onEstadoChange: (estado: EstadoInscripcionPublica) => void
}) {
  const [insc, setInsc] = useState(inicial)
  const [elegir, setElegir] = useState<OpcionConsulta | null>(null)
  const [rechazar, setRechazar] = useState(false)
  const [anular, setAnular] = useState(false)
  const [ampliar, setAmpliar] = useState(false)
  const [editar, setEditar] = useState(false)
  const [motivo, setMotivo] = useState("")
  const [motivoIntentado, setMotivoIntentado] = useState(false)
  const [autorizando, setAutorizando] = useState(false)
  const [trabajando, setTrabajando] = useState(false)
  const [autorizados, setAutorizados] = useState<{ id: number; message: string } | null>(null)
  const pendientes = pendientesDe(insc.autorizaciones)

  // U.3.EST.1c-d: autoriza con el mismo código; el aviso desaparece y queda la confirmación.
  async function autorizar(ids: number[]) {
    if (!credenciales) throw new Error("Vuelva a consultar la inscripción para autorizar.")
    const despues = await autorizarConsultaPublica(credenciales, ids)
    const nombres = nombresAutorizados(insc.autorizaciones, despues, ids)
    setAutorizados({
      id: Date.now(),
      message: `Autorización registrada: ${listarNombres(nombres)} ${nombres.length > 1 ? "pueden" : "puede"} consultar los datos del aspirante.`,
    })
    setInsc({ ...insc, autorizaciones: despues.length ? despues : insc.autorizaciones })
    setAutorizando(false)
  }

  function actualizar(nueva: InscripcionConsulta) {
    setInsc(nueva)
    onEstadoChange(nueva.estado)
  }

  // Un error de axios ya lo muestra el toast global; el de código vencido lo lanzamos nosotros.
  async function ejecutar(accion: (c: CredencialesConsulta) => Promise<InscripcionConsulta>) {
    if (!credenciales) {
      toast.error("Vuelva a consultar la inscripción.")
      return false
    }
    setTrabajando(true)
    try {
      actualizar(await accion(credenciales))
      return true
    } catch (error) {
      if (!isAxiosError(error)) toast.error(error instanceof Error ? error.message : String(error))
      return false
    } finally {
      setTrabajando(false)
    }
  }

  async function quedarmeCon(opcion: OpcionConsulta) {
    if (opcion.id == null) return
    // Regla 38: las demás opciones quedan Descartadas y liberan su cupo.
    if (await ejecutar((c) => elegirOpcionPublica(c, opcion.id!))) setElegir(null)
  }

  async function responderPropuesta(acepta: boolean) {
    const ok = await ejecutar(async (c) => {
      const r = await responderUbicacion(c, acepta)
      return conUbicacion(r.inscripcion, r.ubicacion)
    })
    if (ok) setRechazar(false)
  }

  // U.3.UBI.3: el acuse es informativo; la reserva ya estaba hecha.
  function acusar() {
    void ejecutar(async (c) => conUbicacion(insc, await acusarUbicacion(c)))
  }

  async function confirmarAnulacion() {
    setMotivoIntentado(true)
    if (!motivo) return
    if (await ejecutar((c) => anularInscripcionPublica(c, Number(motivo)))) setAnular(false)
  }

  const estado = ESTADO_INSCRIPCION[insc.estado]
  const aviso = avisoDe(insc, trabajando, acusar)
  const accionesFila = insc.estado === "POR_ELEGIR" || insc.estado === "UBICACION_PROPUESTA"
  // U.3.UBI.3 (ubicación directa): la tabla no lleva Sorteo ni Posición.
  const conSorteo = insc.estado !== "UBICADO"
  const admitidas = insc.opciones.filter((o) => o.estado === "ADMITIDA")
  const propuesta = insc.opciones.find((o) => o.numero == null)
  const abierta = insc.estado !== "ANULADA"
  const etiquetaAutorizacion = (e: { establecimientoId: number; establecimiento: string }) => {
    const o = insc.opciones.find((x) => x.establecimientoId === e.establecimientoId)
    return o ? lugarDe(o) : e.establecimiento
  }

  return (
    <div className="flex flex-col gap-5">
      {abierta && (
        <div className="-mx-6 -mt-6 flex flex-wrap items-center justify-end gap-2 border-b px-6 py-3">
          {insc.puedeAmpliar && (
            <Button variant="outline" color="neutral" onClick={() => setAmpliar(true)}>
              <PlusIcon data-icon="inline-start" />
              Ampliar inscripción
            </Button>
          )}
          {insc.puedeEditar && (
            <Button variant="outline" color="neutral" onClick={() => setEditar(true)}>
              <PencilIcon data-icon="inline-start" />
              Editar
            </Button>
          )}
          <Button variant="outline" color="destructive" onClick={() => setAnular(true)}>
            <ProhibitIcon data-icon="inline-start" />
            Anular inscripción
          </Button>
        </div>
      )}

      <div className="bg-card flex items-center gap-4 rounded-lg border px-4 py-3">
        <span className="bg-primary-22 text-primary flex size-10 shrink-0 items-center justify-center rounded-full">
          <UserIcon className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{insc.aspirante}</p>
          <p className="text-muted-foreground text-sm">
            {[`Inscripción ${insc.numero}`, insc.grado, insc.grupoAdmision].filter(Boolean).join(" · ")}
          </p>
        </div>
        <Badge variant="soft" color={estado.color}>
          {estado.label}
        </Badge>
      </div>

      {pendientes.length > 0 && (
        <AvisoAutorizacionPendiente onAutorizar={() => setAutorizando(true)}>
          {TEXTO_AUTORIZACION_PENDIENTE}
        </AvisoAutorizacionPendiente>
      )}
      <NoticeBanner notice={autorizados} onClose={() => setAutorizados(null)} variant="success" />

      {aviso}

      {/* La tabla ya trae su borde y radio: sin caja extra (era un borde doble). */}
      <Table className="[&_td]:px-3 [&_th]:px-3">
        <TableHeader>
          <TableRow>
            <TableHead>Opción</TableHead>
            <TableHead>Establecimiento</TableHead>
            <TableHead>Sede · Jornada</TableHead>
            {conSorteo && <TableHead className="text-center">Sorteo</TableHead>}
            {conSorteo && <TableHead className="text-center">Posición</TableHead>}
            <TableHead>Estado</TableHead>
            {accionesFila && (
              <TableHead>
                <span className="sr-only">Acciones</span>
              </TableHead>
            )}
          </TableRow>
        </TableHeader>
        <TableBody>
          {insc.opciones.map((o) => (
            <TableRow key={o.id ?? `${o.establecimiento}-${o.sede}-${o.jornada}`}>
              <TableCell>
                {o.numero ?? (
                  <Badge variant="soft" color="info">
                    Redistribución
                  </Badge>
                )}
              </TableCell>
              <TableCell className="font-semibold">{o.establecimiento}</TableCell>
              {/* Puede partirse en dos líneas para que las acciones quepan sin scroll. */}
              <TableCell className="whitespace-normal">
                {o.sede} · {o.jornada}
              </TableCell>
              {conSorteo && <TableCell className="text-center tabular-nums">{o.sorteo ?? "—"}</TableCell>}
              {conSorteo && <TableCell className="text-center tabular-nums">{o.posicion ?? "—"}</TableCell>}
              <TableCell>
                <EstadoOpcionBadge opcion={o} />
              </TableCell>
              {accionesFila && (
                <TableCell className="text-right">
                  {insc.estado === "POR_ELEGIR" && o.estado === "ADMITIDA" && (
                    // La de mayor preferencia va resaltada: es la que queda si no elige.
                    <Button
                      size="sm"
                      variant={o === admitidas[0] ? "fill" : "outline"}
                      color={o === admitidas[0] ? "primary" : "neutral"}
                      onClick={() => setElegir(o)}
                    >
                      <CheckIcon data-icon="inline-start" />
                      Quedarme con esta
                    </Button>
                  )}
                  {insc.estado === "UBICACION_PROPUESTA" && o.numero == null && (
                    <div className="flex justify-end gap-2">
                      <Button size="sm" disabled={trabajando} onClick={() => void responderPropuesta(true)}>
                        <CheckIcon data-icon="inline-start" />
                        Confirmar
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        color="destructive"
                        disabled={trabajando}
                        onClick={() => setRechazar(true)}
                      >
                        <XIcon data-icon="inline-start" />
                        Rechazar
                      </Button>
                    </div>
                  )}
                </TableCell>
              )}
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <DialogAutorizarDatos
        establecimientos={autorizando ? insc.autorizaciones : null}
        onOpenChange={(open) => !open && setAutorizando(false)}
        onAutorizar={autorizar}
        descripcion={`Elija los establecimientos que podrán consultar los datos del aspirante ${insc.aspirante} y de su acudiente para tramitar la inscripción ${insc.numero}.`}
        etiquetaDe={etiquetaAutorizacion}
        aviso="Es opcional. Sin su autorización, el establecimiento solo ve el número, el grado y las opciones de la inscripción."
      />

      {ampliar && (
        <DialogAmpliarInscripcion
          insc={insc}
          open
          trabajando={trabajando}
          onClose={() => setAmpliar(false)}
          onAgregar={async (periodoId, gradoId) => {
            if (await ejecutar((c) => ampliarInscripcionPublica(c, periodoId, gradoId))) setAmpliar(false)
          }}
        />
      )}

      {editar && (
        <DialogEditarOpciones
          insc={insc}
          trabajando={trabajando}
          onClose={() => setEditar(false)}
          onGuardar={async (opciones) => {
            if (await ejecutar((c) => editarOpcionesPublica(c, opciones))) setEditar(false)
          }}
        />
      )}

      <Dialog open={elegir != null} onOpenChange={(open) => !open && setElegir(null)}>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <WarningIcon className="text-orange size-5 shrink-0" aria-hidden />
              Elegir {elegir && lugarDe(elegir)}
            </DialogTitle>
            <DialogDescription>Las demás opciones quedarán Descartadas y sus cupos se liberarán.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" color="neutral" onClick={() => setElegir(null)}>
              <XIcon data-icon="inline-start" />
              Cancelar
            </Button>
            <Button disabled={trabajando} onClick={() => elegir && quedarmeCon(elegir)}>
              <CheckIcon data-icon="inline-start" />
              Quedarme con esta opción
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* U.3.UBI.4: rechazar pide confirmación; la opción queda Descartada y vuelve a En redistribución. */}
      <Dialog open={rechazar} onOpenChange={(open) => !open && !trabajando && setRechazar(false)}>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <WarningIcon className="text-red size-5 shrink-0" aria-hidden />
              Rechazar la ubicación propuesta
            </DialogTitle>
            <DialogDescription>
              La opción {propuesta ? lugarDe(propuesta) : "propuesta"} quedará Descartada y la inscripción de{" "}
              {insc.aspirante} volverá a En redistribución.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" color="neutral" disabled={trabajando} onClick={() => setRechazar(false)}>
              <XIcon data-icon="inline-start" />
              Cancelar
            </Button>
            <Button color="destructive" disabled={trabajando} onClick={() => void responderPropuesta(false)}>
              <XIcon data-icon="inline-start" />
              Rechazar la ubicación
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={anular}
        onOpenChange={(open) => {
          setAnular(open)
          if (!open) {
            setMotivo("")
            setMotivoIntentado(false)
          }
        }}
      >
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <WarningIcon className="text-orange size-5 shrink-0" aria-hidden />
              Anular inscripción {insc.numero}
            </DialogTitle>
            <DialogDescription>Todas sus opciones quedarán Descartadas y sus reservas se liberarán.</DialogDescription>
          </DialogHeader>
          <MatriculaSelectField
            id="motivo-anulacion"
            label="Motivo de anulación"
            required
            value={motivo}
            options={(insc.motivosAnulacion ?? []).map((m) => String(m.id))}
            labelFor={(id) => insc.motivosAnulacion?.find((m) => String(m.id) === id)?.nombre ?? id}
            onChange={setMotivo}
            invalid={motivoIntentado && !motivo}
          />
          <DialogFooter className="items-center sm:justify-between">
            <p className="text-muted-foreground text-xs">Los campos marcados con * son obligatorios</p>
            <div className="flex gap-2">
              <Button variant="outline" color="neutral" onClick={() => setAnular(false)}>
                <XIcon data-icon="inline-start" />
                Cancelar
              </Button>
              <Button color="destructive" disabled={trabajando} onClick={confirmarAnulacion}>
                <ProhibitIcon data-icon="inline-start" />
                Anular inscripción
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
