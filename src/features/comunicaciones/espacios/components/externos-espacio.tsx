import { useState } from "react"
import { format } from "date-fns"
import { z } from "zod"

import { AccionesFila, type AccionFila } from "@/components/acciones-fila"
import { MarcoOpciones } from "@/components/marco-opciones"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { useNotify } from "@/components/notice/notice-context"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import {
  ArrowCounterClockwiseIcon,
  ArrowSquareOutIcon,
  CalendarIcon,
  ChalkboardTeacherIcon,
  ControlPointIcon,
  CheckCircleIcon,
  FileTextIcon,
  InboxIcon,
  InfoIcon,
  PencilIcon,
  ProhibitIcon,
  RemoveCircleOutlineIcon,
  WarningCircleIcon,
  WarningIcon,
  XIcon,
} from "@/components/ui/icons"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useAppForm } from "@/lib/forms"
import { maxLength, required } from "@/lib/forms/messages"
import { useEquiposQuery } from "@/features/comunicaciones/espacios/api/query/use-foro-equipos-query"
import {
  errorEnlace,
  useAccesosExternosQuery,
  useCancelarSesion,
  useCrearExterno,
  useExternosQuery,
  useMarcarRevisado,
  useModificarExterno,
  useProveedoresExternosQuery,
  useQuitarExterno,
  useReprogramarSesion,
  type AccesoExterno,
  type ProveedorExterno,
  type RecursoExterno,
  type TipoExterno,
} from "@/features/comunicaciones/espacios/api/query/use-externos-espacio"
import type { EspacioDetalle } from "@/features/comunicaciones/espacios/api/types"

const TIPOS: TipoExterno[] = ["DOCUMENTOS", "SESIONES", "PIZARRA"]
/** Insignia del tipo bajo el nombre del recurso (M.3.HER.16). */
const TIPO_INSIGNIA: Record<TipoExterno, string> = { DOCUMENTOS: "Documento", SESIONES: "Sesión", PIZARRA: "Pizarra" }
const TODO_EL_ESPACIO = "0"

/** Nombre de la herramienta en los avisos de Regla 57 («Su establecimiento no ha habilitado …»). */
const NOMBRE: Record<TipoExterno, string> = {
  DOCUMENTOS: "documentos colaborativos",
  SESIONES: "sesiones de audio y video",
  PIZARRA: "pizarra",
}
const ACCION: Record<TipoExterno, string> = {
  DOCUMENTOS: "Asociar documento",
  SESIONES: "Programar sesión",
  PIZARRA: "Asociar pizarra",
}
const ICONO: Record<TipoExterno, typeof FileTextIcon> = {
  DOCUMENTOS: FileTextIcon,
  SESIONES: CalendarIcon,
  PIZARRA: ChalkboardTeacherIcon,
}

const diaMes = (iso: string | null) => (iso ? format(new Date(iso), "dd/MM") : "")
const hora = (iso: string | null) => (iso ? format(new Date(iso), "HH:mm") : "")
/** ISO → valor del DateField `datetime` (`yyyy-MM-dd'T'HH:mm`, hora local). */
const aCampo = (iso: string | null) => (iso ? format(new Date(iso), "yyyy-MM-dd'T'HH:mm") : "")
const aIso = (v: string) => new Date(v).toISOString()

/** Rango de la actividad: el día de inicio desde las 00:00 y el de cierre hasta las 23:59. */
function rangoActividad(detalle: EspacioDetalle) {
  const { fechaInicio, fechaCierre } = detalle.espacio
  return {
    min: fechaInicio ? new Date(`${fechaInicio.slice(0, 10)}T00:00`) : undefined,
    max: fechaCierre ? new Date(`${fechaCierre.slice(0, 10)}T23:59`) : undefined,
    texto:
      fechaInicio && fechaCierre
        ? `${fechaInicio.slice(8, 10)}/${fechaInicio.slice(5, 7)} – ${fechaCierre.slice(8, 10)}/${fechaCierre.slice(5, 7)}`
        : "",
  }
}

function errorHorario(detalle: EspacioDetalle, inicio: string, fin: string) {
  const { min, max, texto } = rangoActividad(detalle)
  const errores: { inicio?: string; fin?: string } = {}
  if (!inicio) errores.inicio = required("El inicio")
  if (!fin) errores.fin = required("El fin")
  if (inicio && fin && new Date(fin) <= new Date(inicio)) errores.fin = "El fin debe ser posterior al inicio."
  const fuera = (v: string) => v && ((min && new Date(v) < min) || (max && new Date(v) > max))
  const msg = `La sesión debe estar dentro de las fechas de la actividad (${texto}).`
  if (fuera(inicio)) errores.inicio = msg
  if (fuera(fin) && !errores.fin) errores.fin = msg
  return errores
}


/** Columna Dirigido a: el estudiante ve «Mi equipo» (Sección 5.6). */
function dirigidoA(r: RecursoExterno, esDocente: boolean) {
  return r.equipoId == null ? "Todo el espacio" : esDocente ? (r.equipo ?? "Equipo") : "Mi equipo"
}

/** Columna Detalle: horario de la sesión, propósito del documento o permiso de la pizarra. */
function detalleColumna(r: RecursoExterno, esDocente: boolean) {
  if (r.tipo === "SESIONES") {
    const antes = r.estado === "REPROGRAMADA" && r.inicioAnterior ? ` (antes ${diaMes(r.inicioAnterior)})` : ""
    return `${diaMes(r.inicio)} ${hora(r.inicio)}–${hora(r.fin)}${antes}`
  }
  if (r.tipo === "PIZARRA") {
    return esDocente ? `Estudiantes: ${r.estudiantesEditan ? "editan" : "solo consultan"}` : r.estudiantesEditan ? "Puede editar" : "Solo consulta"
  }
  return r.proposito ? `Propósito: ${r.proposito}` : "—"
}

/** Estados de la Sección 5.6: Activo (documento), Programada/Reprogramada/Cancelada (sesión), Activa (pizarra). */
function BadgeEstadoRecurso({ recurso: r }: { recurso: RecursoExterno }) {
  if (r.tipo === "DOCUMENTOS") return <Badge variant="soft" color="success">Activo</Badge>
  if (r.tipo === "PIZARRA") return <Badge variant="soft" color="success">Activa</Badge>
  if (r.estado === "REPROGRAMADA") return <Badge variant="soft" color="warning">Reprogramada</Badge>
  if (r.estado === "CANCELADA") return <Badge variant="soft" color="neutral">Cancelada</Badge>
  return <Badge variant="soft" color="neutral">Programada</Badge>
}

/**
 * Documentos · Sesiones · Pizarra del espacio (Comunicaciones 5.6, M.3.HER.4). Enlaces al proveedor que
 * configuró el establecimiento (Regla 57); el docente asocia, programa, modifica y quita; el estudiante ve
 * lo de todo el espacio y lo de su equipo. Aviso permanente de accesos externos (Regla 18).
 */
export function ExternosEspacio({ detalle }: { detalle: EspacioDetalle }) {
  const id = detalle.espacio.id
  const esDocente = detalle.espacio.rol === "PROPIETARIO"
  const abierto = detalle.espacio.estado === "ABIERTO"
  const recursos = useExternosQuery(id)
  const proveedores = useProveedoresExternosQuery(id).data ?? []
  const [dialogo, setDialogo] = useState<
    | { tipo: "nuevo"; herramienta: TipoExterno }
    | { tipo: "modificar" | "reprogramar" | "cancelar" | "quitar"; recurso: RecursoExterno }
    | { tipo: "accesos" }
    | null
  >(null)
  const proveedorDe = (t: TipoExterno) => proveedores.find((p) => p.herramienta === t)
  const sinProveedor = TIPOS.filter((t) => !proveedorDe(t))
  const lista = recursos.data ?? []

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold">Documentos · Sesiones · Pizarra</h2>
        {esDocente && abierto && proveedores.length > 0 && (
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button>
                  <ControlPointIcon data-icon="inline-start" />
                  Agregar
                </Button>
              }
            />
            <DropdownMenuContent align="end" className="min-w-64">
              {proveedores.map((p) => (
                <DropdownMenuItem key={p.herramienta} onClick={() => setDialogo({ tipo: "nuevo", herramienta: p.herramienta })}>
                  {(() => {
                    const Icono = ICONO[p.herramienta]
                    return <Icono />
                  })()}
                  {`${ACCION[p.herramienta]} en ${p.proveedor}`}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      {esDocente && proveedores.length === 0 && !recursos.isPending && (
        <p className="flex items-start gap-2 rounded-md border border-blue-stroke bg-blue-22 px-3 py-2 text-sm">
          <InfoIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-blue" />
          {/* M.3.HER.17 sin recursos; M.3.HER.17a con recursos ya asociados. */}
          {lista.length > 0
            ? "Su establecimiento no ha habilitado herramientas externas. Lo ya asociado se abre, pero no se puede modificar; solo se pueden quitar los recursos y cancelar las sesiones."
            : "Su establecimiento no ha habilitado herramientas externas. Pida al administrador de su establecimiento que las configure."}
        </p>
      )}
      {esDocente && proveedores.length > 0 && sinProveedor.length > 0 && (
        <p className="flex items-start gap-2 rounded-md border border-blue-stroke bg-blue-22 px-3 py-2 text-sm">
          <InfoIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-blue" />
          {/* M.3.HER.9a: un solo aviso que junta los tipos sin proveedor («documentos colaborativos ni pizarra»). */}
          Su establecimiento no ha habilitado {sinProveedor.map((t) => NOMBRE[t]).join(", ").replace(/, ([^,]*)$/, " ni $1")}.
        </p>
      )}

      {/* Regla 18: aviso permanente sobre la tabla mientras haya recursos (M.3.HER.4). */}
      {esDocente && lista.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-md border border-yellow-stroke bg-yellow-22 px-3 py-2 text-sm">
          <WarningCircleIcon aria-hidden className="size-4 shrink-0 text-orange" />
          <span className="flex-1">Los accesos externos no se cierran solos al terminar el espacio.</span>
          <Button variant="outline" color="neutral" size="sm" onClick={() => setDialogo({ tipo: "accesos" })}>
            Revisar accesos externos
          </Button>
        </div>
      )}

      {recursos.isPending ? (
        <Skeleton className="h-32 w-full" />
      ) : recursos.isError ? (
        <p className="text-sm text-red">No se pudieron cargar los documentos, sesiones y pizarras.</p>
      ) : lista.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-10 text-sm text-muted-foreground">
          <InboxIcon aria-hidden className="size-10 text-muted-foreground/50" />
          {esDocente ? "No hay documentos, sesiones ni pizarras en este espacio." : "No hay documentos, sesiones ni pizarras para usted."}
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Recurso</TableHead>
              <TableHead>Dirigido a</TableHead>
              <TableHead>Detalle</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead>
                <span className="sr-only">Enlace</span>
              </TableHead>
              {esDocente && abierto && (
                <TableHead>
                  <span className="sr-only">Acciones</span>
                </TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {lista.map((r) => {
              const cancelada = r.estado === "CANCELADA"
              return (
                <TableRow key={r.id} className={cancelada ? "text-muted-foreground" : undefined}>
                  <TableCell>
                    <span className="block font-medium">{r.titulo}</span>
                    <Badge variant="soft" color="neutral" className="mt-1">
                      {TIPO_INSIGNIA[r.tipo]}
                    </Badge>
                  </TableCell>
                  <TableCell>{dirigidoA(r, esDocente)}</TableCell>
                  <TableCell className="whitespace-normal">{detalleColumna(r, esDocente)}</TableCell>
                  <TableCell>
                    <BadgeEstadoRecurso recurso={r} />
                  </TableCell>
                  <TableCell>
                    {cancelada ? (
                      <Button variant="outline" color="neutral" size="sm" disabled>
                        <ArrowSquareOutIcon data-icon="inline-start" />
                        Abrir
                      </Button>
                    ) : (
                      <Button
                        variant="outline"
                        color="neutral"
                        size="sm"
                        nativeButton={false}
                        render={<a href={r.enlace} target="_blank" rel="noopener noreferrer" />}
                      >
                        <ArrowSquareOutIcon data-icon="inline-start" />
                        Abrir
                      </Button>
                    )}
                  </TableCell>
                  {esDocente && abierto && (
                    <TableCell className="text-right">
                      <AccionesRecurso recurso={r} onAccion={(tipo) => setDialogo({ tipo, recurso: r })} />
                    </TableCell>
                  )}
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      )}

      {dialogo?.tipo === "nuevo" && (
        <RecursoDialog
          detalle={detalle}
          tipo={dialogo.herramienta}
          proveedor={proveedorDe(dialogo.herramienta)}
          onClose={() => setDialogo(null)}
        />
      )}
      {dialogo?.tipo === "modificar" && (
        <RecursoDialog
          detalle={detalle}
          tipo={dialogo.recurso.tipo}
          proveedor={proveedorDe(dialogo.recurso.tipo)}
          recurso={dialogo.recurso}
          onClose={() => setDialogo(null)}
        />
      )}
      {dialogo?.tipo === "reprogramar" && (
        <ReprogramarDialog detalle={detalle} recurso={dialogo.recurso} onClose={() => setDialogo(null)} />
      )}
      {dialogo?.tipo === "cancelar" && (
        <CancelarSesionDialog espacioId={id} recurso={dialogo.recurso} onClose={() => setDialogo(null)} />
      )}
      {dialogo?.tipo === "quitar" && (
        <QuitarDialog espacioId={id} recurso={dialogo.recurso} onClose={() => setDialogo(null)} />
      )}
      {dialogo?.tipo === "accesos" && <AccesosDialog espacioId={id} onClose={() => setDialogo(null)} />}
    </div>
  )
}

const SIN_PROVEEDOR = "Su establecimiento no ha habilitado este proveedor"
const CANCELADA = "La sesión está cancelada"

/** Sesión → Reprogramar / Cancelar; documento y pizarra → Modificar / Quitar. Sin proveedor (Regla 57, M.3.HER.17a) solo queda quitar o cancelar. */
function AccionesRecurso({
  recurso: r,
  onAccion,
}: {
  recurso: RecursoExterno
  onAccion: (tipo: "modificar" | "reprogramar" | "cancelar" | "quitar") => void
}) {
  const cancelada = r.estado === "CANCELADA"
  const acciones: AccionFila[] =
    r.tipo === "SESIONES"
      ? [
          {
            id: "reprogramar",
            label: "Reprogramar sesión",
            icon: <ArrowCounterClockwiseIcon />,
            onSelect: () => onAccion("reprogramar"),
            disabled: cancelada || !r.conProveedor,
            motivo: cancelada ? CANCELADA : SIN_PROVEEDOR,
          },
          {
            id: "cancelar",
            label: "Cancelar sesión",
            icon: <XIcon />,
            onSelect: () => onAccion("cancelar"),
            disabled: cancelada,
            motivo: CANCELADA,
            destructiva: true,
          },
        ]
      : [
          {
            id: "modificar",
            label: "Modificar",
            icon: <PencilIcon />,
            onSelect: () => onAccion("modificar"),
            disabled: cancelada || !r.conProveedor,
            motivo: cancelada ? CANCELADA : SIN_PROVEEDOR,
          },
          {
            id: "quitar",
            label: "Quitar",
            icon: <RemoveCircleOutlineIcon />,
            onSelect: () => onAccion("quitar"),
            disabled: cancelada,
            motivo: CANCELADA,
          },
        ]
  return <AccionesFila etiqueta={`Acciones de ${r.titulo}`} acciones={acciones} />
}

const FORM_ID = "recurso-externo"

/**
 * Asociar documento / Programar sesión / Asociar pizarra (y Modificar documento o pizarra). El enlace
 * solo admite https y los dominios del proveedor; la sesión, fechas dentro de la actividad.
 */
function RecursoDialog({
  detalle,
  tipo,
  proveedor,
  recurso,
  onClose,
}: {
  detalle: EspacioDetalle
  tipo: TipoExterno
  proveedor: ProveedorExterno | undefined
  recurso?: RecursoExterno
  onClose: () => void
}) {
  const { notify } = useNotify()
  const id = detalle.espacio.id
  const crear = useCrearExterno(id)
  const modificar = useModificarExterno(id)
  const guardar = recurso ? modificar : crear
  const equipos = useEquiposQuery(id).data ?? []
  const rango = rangoActividad(detalle)
  const nombreProveedor = proveedor?.proveedor ?? ""

  const schema = z
    .object({
      titulo: z.string().trim().min(1, required("El título")).max(120, maxLength(120, "El título")),
      proposito: z.string().trim().max(200, maxLength(200, "El propósito")),
      enlace: z.string(),
      dirigida: z.string(),
      inicio: z.string(),
      fin: z.string(),
      editan: z.enum(["SI", "NO"]),
    })
    .superRefine((v, ctx) => {
      if (tipo === "DOCUMENTOS" && !v.proposito.trim()) {
        ctx.addIssue({ code: "custom", path: ["proposito"], message: required("El propósito") })
      }
      const e = errorEnlace(v.enlace, proveedor)
      if (e) ctx.addIssue({ code: "custom", path: ["enlace"], message: e })
      if (tipo === "SESIONES") {
        const h = errorHorario(detalle, v.inicio, v.fin)
        if (h.inicio) ctx.addIssue({ code: "custom", path: ["inicio"], message: h.inicio })
        if (h.fin) ctx.addIssue({ code: "custom", path: ["fin"], message: h.fin })
      }
    })

  const form = useAppForm({
    defaultValues: {
      titulo: recurso?.titulo ?? "",
      proposito: recurso?.proposito ?? "",
      enlace: recurso?.enlace ?? "",
      dirigida: recurso?.equipoId ? String(recurso.equipoId) : TODO_EL_ESPACIO,
      inicio: aCampo(recurso?.inicio ?? null),
      fin: aCampo(recurso?.fin ?? null),
      editan: (recurso?.estudiantesEditan ? "SI" : "NO") as "SI" | "NO",
    },
    validators: { onSubmit: schema },
    onSubmit: async ({ value }) => {
      const datos = {
        tipo,
        titulo: value.titulo.trim(),
        proposito: tipo === "DOCUMENTOS" ? value.proposito.trim() : undefined,
        enlace: value.enlace.trim(),
        equipo: value.dirigida === TODO_EL_ESPACIO ? null : Number(value.dirigida),
        inicio: tipo === "SESIONES" ? aIso(value.inicio) : undefined,
        fin: tipo === "SESIONES" ? aIso(value.fin) : undefined,
        estudiantesEditan: tipo === "PIZARRA" ? value.editan === "SI" : undefined,
      }
      const ok = recurso
        ? await modificar.mutateAsync({ recurso: recurso.id, form: datos }).then(() => true).catch(() => false)
        : await crear.mutateAsync(datos).then(() => true).catch(() => false)
      if (!ok) return
      notify(
        recurso
          ? "Cambios guardados."
          : tipo === "SESIONES"
            ? "Sesión programada."
            : tipo === "DOCUMENTOS"
              ? "Documento asociado."
              : "Pizarra asociada.",
      )
      onClose()
    },
  })

  const titulo = recurso
    ? tipo === "DOCUMENTOS"
      ? "Modificar documento"
      : "Modificar pizarra"
    : `${ACCION[tipo]} en ${nombreProveedor}`
  const boton = recurso ? "Guardar cambios" : ACCION[tipo]

  return (
    <Dialog open onOpenChange={(o) => !o && !guardar.isPending && onClose()}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{titulo}</DialogTitle>
          <DialogDescription className="sr-only">
            El recurso se abre en {nombreProveedor}; la plataforma solo guarda el enlace.
          </DialogDescription>
        </DialogHeader>
        <ErrorNoticeBanner error={guardar.isError ? guardar.error : null} />
        <form
          id={FORM_ID}
          noValidate
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault()
            void form.handleSubmit()
          }}
        >
          <form.AppField name="titulo">
            {(f) => <f.TextField label="Título" required maxLength={120} showCounter />}
          </form.AppField>
          {tipo === "DOCUMENTOS" && (
            <form.AppField name="proposito">
              {(f) => <f.TextField label="Propósito" required maxLength={200} showCounter />}
            </form.AppField>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <form.AppField name="dirigida">
              {(f) => (
                <f.SelectField
                  label={tipo === "DOCUMENTOS" ? "Dirigido a" : "Dirigida a"}
                  options={[
                    { value: TODO_EL_ESPACIO, label: "Todo el espacio" },
                    ...equipos.map((q) => ({ value: String(q.id), label: q.nombre })),
                  ]}
                />
              )}
            </form.AppField>
            {tipo === "PIZARRA" && (
              <form.Field name="editan">
                {(f) => (
                  <MarcoOpciones id="estudiantes-editan" label="Los estudiantes" required>
                    <RadioGroup
                      value={f.state.value}
                      onValueChange={(v) => f.handleChange(v as "SI" | "NO")}
                      className="flex gap-6"
                    >
                      <label className="flex items-center gap-2 text-sm">
                        <RadioGroupItem value="SI" />
                        Editan
                      </label>
                      <label className="flex items-center gap-2 text-sm">
                        <RadioGroupItem value="NO" />
                        Solo consultan
                      </label>
                    </RadioGroup>
                  </MarcoOpciones>
                )}
              </form.Field>
            )}
          </div>
          {tipo === "SESIONES" && (
            <div className="grid gap-4 sm:grid-cols-2">
              <form.AppField name="inicio">
                {(f) => (
                  <f.DateField
                    label="Inicio"
                    required
                    mode="datetime"
                    minDate={rango.min}
                    maxDate={rango.max}
                    description={rango.texto ? `Entre el ${rango.texto.replace(" – ", " y el ")}` : undefined}
                  />
                )}
              </form.AppField>
              <form.AppField name="fin">
                {(f) => <f.DateField label="Fin" required mode="datetime" minDate={rango.min} maxDate={rango.max} />}
              </form.AppField>
            </div>
          )}
          <div className="space-y-1">
            <form.AppField name="enlace">
              {(f) => (
                <f.TextField
                  label="Enlace"
                  required
                  type="url"
                  placeholder="https://"
                  description={proveedor ? `Solo enlaces de ${nombreProveedor} (${proveedor.dominios.join(", ")}).` : undefined}
                />
              )}
            </form.AppField>
            {proveedor?.urlCrear && (
              <a
                href={proveedor.urlCrear}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-sm text-primary underline-offset-2 hover:underline"
              >
                <ArrowSquareOutIcon aria-hidden className="size-3.5" />
                Crear en {nombreProveedor}
              </a>
            )}
          </div>
          {tipo === "DOCUMENTOS" && (
            <p className="flex items-start gap-2 rounded-md border border-blue-stroke bg-blue-22 px-3 py-2 text-sm">
              <InfoIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-blue" />
              Compartir el enlace no garantiza el acceso: compruebe los permisos.
            </p>
          )}
        </form>
        <DialogFooter className="items-center">
          <p className="mr-auto text-xs text-muted-foreground">Los campos marcados con * son obligatorios</p>
          <Button variant="outline" color="neutral" type="button" onClick={onClose} disabled={guardar.isPending}>
            <XIcon data-icon="inline-start" />
            Cancelar
          </Button>
          <Button type="submit" form={FORM_ID} disabled={guardar.isPending} aria-busy={guardar.isPending}>
            {boton}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

const FORM_REPROGRAMAR = "reprogramar-sesion"

/** Reprogramar sesión: nuevo inicio y fin dentro de la actividad; avisa a los invitados en la campana. */
function ReprogramarDialog({
  detalle,
  recurso: r,
  onClose,
}: {
  detalle: EspacioDetalle
  recurso: RecursoExterno
  onClose: () => void
}) {
  const { notify } = useNotify()
  const reprogramar = useReprogramarSesion(detalle.espacio.id)
  const rango = rangoActividad(detalle)
  const schema = z.object({ inicio: z.string(), fin: z.string() }).superRefine((v, ctx) => {
    const h = errorHorario(detalle, v.inicio, v.fin)
    if (h.inicio) ctx.addIssue({ code: "custom", path: ["inicio"], message: h.inicio })
    if (h.fin) ctx.addIssue({ code: "custom", path: ["fin"], message: h.fin })
  })
  const form = useAppForm({
    defaultValues: { inicio: aCampo(r.inicio), fin: aCampo(r.fin) },
    validators: { onSubmit: schema },
    onSubmit: async ({ value }) => {
      const ok = await reprogramar
        .mutateAsync({ recurso: r.id, inicio: aIso(value.inicio), fin: aIso(value.fin) })
        .then(() => true)
        .catch(() => false)
      if (!ok) return
      notify("Sesión reprogramada.")
      onClose()
    },
  })
  return (
    <Dialog open onOpenChange={(o) => !o && !reprogramar.isPending && onClose()}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Reprogramar sesión · {r.titulo}</DialogTitle>
          <DialogDescription>{r.titulo}</DialogDescription>
        </DialogHeader>
        <ErrorNoticeBanner error={reprogramar.isError ? reprogramar.error : null} />
        <form
          id={FORM_REPROGRAMAR}
          noValidate
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault()
            void form.handleSubmit()
          }}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <form.AppField name="inicio">
              {(f) => (
                <f.DateField
                  label="Nuevo inicio"
                  required
                  mode="datetime"
                  minDate={rango.min}
                  maxDate={rango.max}
                  description={rango.texto ? `Entre el ${rango.texto.replace(" – ", " y el ")}` : undefined}
                />
              )}
            </form.AppField>
            <form.AppField name="fin">
              {(f) => <f.DateField label="Nuevo fin" required mode="datetime" minDate={rango.min} maxDate={rango.max} />}
            </form.AppField>
          </div>
          <p className="text-sm text-muted-foreground">
            Se avisará en la campana a los {r.invitados} invitados ({r.equipoId == null ? "todo el espacio" : "el equipo"}).
          </p>
        </form>
        <DialogFooter className="items-center">
          <p className="mr-auto text-xs text-muted-foreground">Los campos marcados con * son obligatorios</p>
          <Button variant="outline" color="neutral" type="button" onClick={onClose} disabled={reprogramar.isPending}>
            <XIcon data-icon="inline-start" />
            Cancelar
          </Button>
          <Button type="submit" form={FORM_REPROGRAMAR} disabled={reprogramar.isPending} aria-busy={reprogramar.isPending}>
            Reprogramar sesión
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** Cancelar sesión: no se reactiva; avisa a los invitados en la campana. */
function CancelarSesionDialog({
  espacioId,
  recurso: r,
  onClose,
}: {
  espacioId: number
  recurso: RecursoExterno
  onClose: () => void
}) {
  const { notify } = useNotify()
  const cancelar = useCancelarSesion(espacioId)
  return (
    <AlertDialog open onOpenChange={(o) => !o && !cancelar.isPending && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <WarningIcon aria-hidden className="size-5 text-orange" />
            Cancelar sesión
          </AlertDialogTitle>
          <AlertDialogDescription>
            Se cancelará <strong>{r.titulo}</strong> del {diaMes(r.inicio)}, de {hora(r.inicio)} a {hora(r.fin)}. Se
            avisará en la campana a los {r.invitados} invitados. Una sesión cancelada no se reactiva.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <ErrorNoticeBanner error={cancelar.isError ? cancelar.error : null} />
        <AlertDialogFooter>
          <AlertDialogCancel variant="outline" color="neutral" disabled={cancelar.isPending}>
            <XIcon data-icon="inline-start" />
            Cerrar
          </AlertDialogCancel>
          <AlertDialogAction
            color="destructive"
            disabled={cancelar.isPending}
            aria-busy={cancelar.isPending}
            onClick={() =>
              cancelar.mutate(r.id, {
                onSuccess: () => {
                  notify("Sesión cancelada.")
                  onClose()
                },
              })
            }
          >
            <ProhibitIcon data-icon="inline-start" />
            Cancelar sesión
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

/** Quitar documento o pizarra: solo deja de listarse; lo alojado en el proveedor sigue allá (Regla 18). */
function QuitarDialog({ espacioId, recurso: r, onClose }: { espacioId: number; recurso: RecursoExterno; onClose: () => void }) {
  const { notify } = useNotify()
  const quitar = useQuitarExterno(espacioId)
  const que = r.tipo === "DOCUMENTOS" ? "documento" : "pizarra"
  return (
    <AlertDialog open onOpenChange={(o) => !o && !quitar.isPending && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <WarningIcon aria-hidden className="size-5 text-orange" />
            {r.tipo === "DOCUMENTOS" ? "Quitar documento" : "Quitar pizarra"}
          </AlertDialogTitle>
          <AlertDialogDescription>
            Se quitará <strong>{r.titulo}</strong> del espacio. El {que} sigue en el proveedor: revise allí quién conserva
            el acceso.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <ErrorNoticeBanner error={quitar.isError ? quitar.error : null} />
        <AlertDialogFooter>
          <AlertDialogCancel variant="outline" color="neutral" disabled={quitar.isPending}>
            <XIcon data-icon="inline-start" />
            Cancelar
          </AlertDialogCancel>
          <AlertDialogAction
            color="primary"
            disabled={quitar.isPending}
            aria-busy={quitar.isPending}
            onClick={() =>
              quitar.mutate(r.id, {
                onSuccess: () => {
                  notify(r.tipo === "DOCUMENTOS" ? "Documento quitado." : "Pizarra quitada.")
                  onClose()
                },
              })
            }
          >
            Quitar
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

function motivo(a: AccesoExterno) {
  const fecha = diaMes(a.fecha)
  if (a.motivo === "CIERRE") return `Cierre del espacio · ${fecha}`
  if (a.motivo === "SALIDA") return `Salida de ${a.detalle ?? "un estudiante"} · ${fecha}`
  return `Cambio de propietario · ${fecha}`
}

/**
 * Revisar accesos externos (Regla 18): lo que puede seguir abierto en el proveedor tras el cierre del
 * espacio o la salida de un estudiante. La plataforma no cambia permisos allá: el docente lo abre, lo
 * comprueba y lo marca revisado (queda en la Bitácora).
 */
function AccesosDialog({ espacioId, onClose }: { espacioId: number; onClose: () => void }) {
  const accesos = useAccesosExternosQuery(espacioId, true)
  const marcar = useMarcarRevisado(espacioId)
  const lista = accesos.data ?? []
  const pendientes = lista.filter((a) => !a.revisado)
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Revisar accesos externos</DialogTitle>
          <DialogDescription>
            Colombia Evaluadora no cambia permisos en el proveedor: ábralo, compruebe quién conserva el acceso y márquelo
            revisado.
          </DialogDescription>
        </DialogHeader>
        <ErrorNoticeBanner error={accesos.isError ? accesos.error : marcar.isError ? marcar.error : null} />
        {accesos.isPending ? (
          <Skeleton className="h-32 w-full" />
        ) : pendientes.length === 0 ? (
          <p className="flex flex-col items-center justify-center gap-3 py-6 text-sm text-muted-foreground">
            <CheckCircleIcon aria-hidden className="size-8 text-green" />
            No hay accesos externos por revisar
          </p>
        ) : null}
        {/* M.3.HER.16a: con todo revisado la ventana solo muestra el estado vacío. */}
        {pendientes.length > 0 && (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Recurso</TableHead>
                <TableHead>Motivo de la revisión</TableHead>
                <TableHead>Proveedor</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {lista.map((a) => (
                <TableRow key={`${a.recursoId}-${a.clave}`}>
                  <TableCell>
                    <span className="block font-medium">{a.recurso}</span>
                    <Badge variant="soft" color="neutral" className="mt-1">
                      {TIPO_INSIGNIA[a.tipo]}
                    </Badge>
                  </TableCell>
                  <TableCell>{motivo(a)}</TableCell>
                  <TableCell>{a.dominio ?? "—"}</TableCell>
                  <TableCell>
                    <Badge variant="soft" color={a.revisado ? "success" : "warning"}>
                      {a.revisado ? "Revisado" : "Por revisar"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="outline"
                        color="neutral"
                        size="sm"
                        nativeButton={false}
                        render={<a href={a.enlace} target="_blank" rel="noopener noreferrer" />}
                      >
                        <ArrowSquareOutIcon data-icon="inline-start" />
                        Abrir en el proveedor
                      </Button>
                      <Button
                        variant="outline"
                        color="neutral"
                        size="sm"
                        disabled={a.revisado || marcar.isPending}
                        onClick={() => marcar.mutate({ recurso: a.recursoId, clave: a.clave })}
                      >
                        Marcar revisado
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
        <DialogFooter>
          <Button onClick={onClose}><XIcon data-icon="inline-start" /> Cerrar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
