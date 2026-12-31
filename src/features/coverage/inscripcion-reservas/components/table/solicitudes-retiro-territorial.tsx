"use no memo"

import { useState } from "react"
import type { ColumnDef } from "@tanstack/react-table"
import { toast } from "sonner"
import { z } from "zod"

import { AccionesFila, anchoAccionesFila } from "@/components/acciones-fila"
import { DataTable, DataTableViewOptions } from "@/components/data-table"
import { FichaDatos } from "@/components/ficha-datos"
import { SearchQueryBar } from "@/components/search/search-query-bar"
import { Badge } from "@/components/ui/badge"
import { PieDialogoGuardar } from "@/components/pie-dialogo-guardar"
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
  EyeIcon,
  PersonRemoveIcon,
  ProhibitIcon,
  RemoveCircleOutlineIcon,
  XIcon,
  CheckCircleIcon,
} from "@/components/ui/icons"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useDataTable } from "@/hooks/use-data-table"
import { Paginas, usePaginado } from "./paginado-territorial"
import { getErrorMessage } from "@/lib/api-client"
import { useAppForm } from "@/lib/forms"
import { coberturaInscritosRoute } from "@/router"

import { EvidenciaSolicitud } from "@/features/coverage/matricula/components/evidencia-solicitud"
import { MatriculaSelectField } from "@/features/coverage/matricula/components/forms/form-create-matricula"
import {
  useCerrarSinRetiro,
  useAnularMatriculaDestino,
  useRegistrarRetiro,
} from "@/features/coverage/inscripcion-reservas/api/mutations/territorial"
import {
  useContextoTerritorialQuery,
  useSolicitudesRetiroQuery,
} from "@/features/coverage/inscripcion-reservas/api/query/use-territorial-query"
import type {
  EstadoSolicitudRetiro,
  SolicitudRetiro,
} from "@/features/coverage/inscripcion-reservas/api/types/territorial"
import { Aviso } from "@/features/coverage/inscripcion-reservas/components/reserva-ui"
import { fecha } from "@/features/coverage/inscripcion-reservas/components/table/territorial-comunes"

const num = "tabular-nums"

const ESTADO: Record<
  EstadoSolicitudRetiro,
  {
    label: string
    color: "warning" | "destructive" | "info" | "success" | "neutral"
    punto: boolean
  }
> = {
  PENDIENTE: { label: "Pendiente", color: "warning", punto: true },
  VENCIDA: { label: "Vencida", color: "destructive", punto: true },
  OBJETADA: { label: "Objetada", color: "info", punto: true },
  POR_ANULAR_DESTINO: { label: "Por anular en el destino", color: "warning", punto: true },
  ATENDIDA: { label: "Atendida", color: "success", punto: true },
  CERRADA_SIN_RETIRO: { label: "Cerrada sin retiro", color: "neutral", punto: false },
}

/** El rol territorial decide cuando el origen no respondió a tiempo o la objetó. */
const decidible = (s: SolicitudRetiro) => s.estado === "VENCIDA" || s.estado === "OBJETADA"

function EstadoBadge({ estado }: { estado: EstadoSolicitudRetiro }) {
  const e = ESTADO[estado]
  return (
    <Badge variant="soft" color={e.color} className="text-xs font-medium tracking-normal">
      {e.label}
    </Badge>
  )
}

/** Solo el Administrador territorial registra el retiro o cierra sin retiro (3.10). */
function usePuedeDecidir() {
  return useContextoTerritorialQuery().data?.puedeGestionarCalendario ?? false
}

/** Por qué Registrar retiro y Cerrar sin retiro están inactivas; undefined si se pueden usar. */
function motivoSinDecidir(s: SolicitudRetiro, puedeDecidir: boolean) {
  if (!puedeDecidir) return "Solo el Administrador territorial decide"
  if (decidible(s)) return undefined
  if (s.estado === "PENDIENTE") return "Aún corre el plazo del origen"
  return "La solicitud ya fue decidida"
}

/** Por qué Anular matrícula del destino está inactiva (C.3.ET.SOL.1c/1d); undefined si se puede usar. */
function motivoSinAnular(s: SolicitudRetiro, puedeDecidir: boolean) {
  if (!puedeDecidir) return "Solo el Administrador territorial decide"
  if (s.estado !== "POR_ANULAR_DESTINO") return "Solo con la solicitud Por anular en el destino"
  const hoy = new Date().toISOString().slice(0, 10)
  if (!s.anularDestinoVenceEl || s.anularDestinoVenceEl.slice(0, 10) >= hoy)
    return "El destino todavía está dentro del plazo para anular"
  return undefined
}

// --- Lista ------------------------------------------------------------------------

type Filtros = { origen: string; solicitante: string; estado: string }
const SIN_FILTROS: Filtros = { origen: "", solicitante: "", estado: "" }

/** Solicitudes de retiro (3.10): el destino pide retirar del origen a un estudiante que ya matriculó. */
export function SolicitudesRetiroSeccion() {
  const navigate = coberturaInscritosRoute.useNavigate()
  const { data = [], isPending, isError, error, refetch } = useSolicitudesRetiroQuery()
  const [texto, setTexto] = useState("")
  const [abierto, setAbierto] = useState(false)
  const [filtros, setFiltros] = useState<Filtros>(SIN_FILTROS)
  const [borrador, setBorrador] = useState<Filtros>(SIN_FILTROS)
  const { terrId } = coberturaInscritosRoute.useSearch()
  // Ver detalle: modal sobre la lista, abierto por `?terrId=`.
  const ver = (id?: number) => navigate({ search: (prev) => ({ ...prev, terrId: id }) })
  const puedeDecidir = usePuedeDecidir()
  const [registrar, setRegistrar] = useState<SolicitudRetiro | null>(null)
  const [anular, setAnular] = useState<SolicitudRetiro | null>(null)
  const [cerrar, setCerrar] = useState<SolicitudRetiro | null>(null)

  const q = texto.trim().toLowerCase()
  const filas = data.filter(
    (s) =>
      (!q || [s.estudiante, s.origen, s.solicitante].some((v) => v?.toLowerCase().includes(q))) &&
      (!filtros.origen || s.origen === filtros.origen) &&
      (!filtros.solicitante || s.solicitante === filtros.solicitante) &&
      (!filtros.estado || s.estado === filtros.estado),
  )
  const activos = Object.values(filtros).filter(Boolean).length

  const columns: ColumnDef<SolicitudRetiro>[] = [
    {
      id: "estudiante",
      accessorFn: () => null,
      header: "Estudiante",
      meta: { label: "Estudiante" },
      cell: ({ row }) => row.original.estudiante,
    },
    {
      id: "origen",
      accessorFn: () => null,
      header: "Origen",
      meta: { label: "Origen" },
      cell: ({ row }) => row.original.origen,
    },
    {
      id: "solicitante",
      accessorFn: () => null,
      header: "Solicitante",
      meta: { label: "Solicitante" },
      cell: ({ row }) => row.original.solicitante,
    },
    {
      id: "fecha",
      accessorFn: () => null,
      header: "Fecha de la solicitud",
      meta: { label: "Fecha de la solicitud" },
      cell: ({ row }) => <span className={num}>{fecha(row.original.fechaSolicitud)}</span>,
    },
    {
      id: "dias",
      accessorFn: () => null,
      header: "Días sin respuesta",
      meta: { label: "Días sin respuesta", className: "text-center" },
      cell: ({ row }) => <div className="text-center tabular-nums">{row.original.diasSinRespuesta ?? "—"}</div>,
    },
    {
      id: "estado",
      accessorFn: () => null,
      header: "Estado",
      meta: { label: "Estado" },
      cell: ({ row }) => <EstadoBadge estado={row.original.estado} />,
    },
    {
      id: "resolucion",
      accessorFn: () => null,
      header: "Resolución",
      meta: { label: "Resolución" },
      cell: ({ row }) => <span className={num}>{fecha(row.original.fechaResolucion)}</span>,
    },
    {
      id: "actions",
      enableHiding: false,
      size: anchoAccionesFila(4),
      header: () => <span className="sr-only">Acciones</span>,
      cell: ({ row }) => {
        const s = row.original
        const sinDecidir = motivoSinDecidir(s, puedeDecidir)
        const sinAnular = motivoSinAnular(s, puedeDecidir)
        return (
          <AccionesFila
            etiqueta={`Acciones de la solicitud de ${s.estudiante}`}
            acciones={[
              { id: "ver", label: "Ver detalle", icon: <EyeIcon />, onSelect: () => ver(s.id) },
              {
                id: "registrar",
                label: "Registrar retiro",
                icon: <PersonRemoveIcon />,
                disabled: Boolean(sinDecidir),
                motivo: sinDecidir,
                onSelect: () => setRegistrar(s),
              },
              {
                id: "cerrar",
                label: "Cerrar sin retiro",
                icon: <RemoveCircleOutlineIcon />,
                disabled: Boolean(sinDecidir),
                motivo: sinDecidir,
                onSelect: () => setCerrar(s),
              },
              {
                id: "anular",
                label: "Anular matrícula del destino",
                icon: <ProhibitIcon />,
                disabled: Boolean(sinAnular),
                motivo: sinAnular,
                onSelect: () => setAnular(s),
              },
            ]}
          />
        )
      },
    },
  ]

  const paginado = usePaginado(filas)
  const { table } = useDataTable({
    ...paginado.pagination,
    columns,
    data: paginado.pagina,
    pageCount: paginado.pageCount,
    getRowId: (r) => String(r.id),
    columnVisibilityStorageKey: "territorial-solicitudes-retiro-column-visibility",
  })

  const lista = (k: "origen" | "solicitante") => [...new Set(data.map((s) => s[k]))].sort()

  return (
    <div className="grid min-w-0 grid-cols-1 gap-4">
      <div className="flex items-end gap-2">
        <div className="w-full max-w-xl">
          <SearchQueryBar
            id="territorial-retiro-search"
            placeholder="Buscar por estudiante o establecimiento"
            value={texto}
            onValueChange={setTexto}
            onClearAll={() => {
              setTexto("")
              setFiltros(SIN_FILTROS)
              setAbierto(false)
            }}
            onClearFilters={() => setBorrador(SIN_FILTROS)}
            activeFilterCount={activos + (q ? 1 : 0)}
            badgeCount={activos}
            open={abierto}
            onOpenChange={(o) => {
              if (o) setBorrador(filtros)
              setAbierto(o)
            }}
            onApply={() => {
              setFiltros(borrador)
              setAbierto(false)
            }}
          >
            <div className="grid min-w-0 grid-cols-1 gap-4 px-4">
              <MatriculaSelectField
                id="filtro-retiro-origen"
                label="Origen"
                placeholder="Todos"
                value={borrador.origen}
                options={lista("origen")}
                onChange={(v) => setBorrador((b) => ({ ...b, origen: v }))}
              />
              <MatriculaSelectField
                id="filtro-retiro-solicitante"
                label="Solicitante"
                placeholder="Todos"
                value={borrador.solicitante}
                options={lista("solicitante")}
                onChange={(v) => setBorrador((b) => ({ ...b, solicitante: v }))}
              />
              <MatriculaSelectField
                id="filtro-retiro-estado"
                label="Estado"
                placeholder="Todos"
                value={borrador.estado}
                options={Object.keys(ESTADO)}
                labelFor={(v) => ESTADO[v as EstadoSolicitudRetiro].label}
                onChange={(v) => setBorrador((b) => ({ ...b, estado: v }))}
              />
            </div>
          </SearchQueryBar>
        </div>
      </div>
      <DataTable
        table={table}
        isPending={isPending}
        isError={isError}
        onRetry={refetch}
        emptyMessage={
          q || activos
            ? "Ninguna solicitud coincide con la búsqueda."
            : "No hay solicitudes de retiro en su alcance."
        }
        errorMessage={error ? getErrorMessage(error) : undefined}
      />
      <Paginas p={paginado} viewOptions={<DataTableViewOptions table={table} />} />
      <RegistrarRetiroDialog solicitud={registrar} onOpenChange={(o) => !o && setRegistrar(null)} />
      <CerrarSinRetiroDialog solicitud={cerrar} onOpenChange={(o) => !o && setCerrar(null)} />
      <AnularDestinoDialog solicitud={anular} onOpenChange={(o) => !o && setAnular(null)} />
      {terrId != null && <SolicitudRetiroDialog id={terrId} onCerrar={() => ver(undefined)} />}
    </div>
  )
}

// --- Ver --------------------------------------------------------------------------

function BotonDecidir({
  texto,
  icono,
  inactiva,
  onClick,
}: {
  texto: string
  icono: React.ReactNode
  inactiva?: string
  onClick: () => void
}) {
  const boton = (
    <Button
      variant="outline"
      color="neutral"
      aria-disabled={inactiva ? true : undefined}
      className={inactiva ? "cursor-not-allowed opacity-50" : undefined}
      onClick={inactiva ? undefined : onClick}
    >
      {icono}
      {texto}
    </Button>
  )
  if (!inactiva) return boton
  return (
    <Tooltip>
      <TooltipTrigger render={boton} />
      <TooltipContent>{inactiva}</TooltipContent>
    </Tooltip>
  )
}

/** Ver detalle de una solicitud: modal sobre la lista, con sus decisiones en el pie. */
function SolicitudRetiroDialog({ id, onCerrar }: { id: number; onCerrar: () => void }) {
  const { data, isPending } = useSolicitudesRetiroQuery()
  const puedeDecidir = usePuedeDecidir()
  const [registrar, setRegistrar] = useState(false)
  const [cerrar, setCerrar] = useState(false)
  const [anular, setAnular] = useState(false)
  const s = data?.find((x) => x.id === id)

  return (
    <Dialog open onOpenChange={(o) => !o && onCerrar()}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="flex flex-wrap items-center gap-2">
            {s?.estudiante ?? "Solicitud de retiro"}
            {s && <EstadoBadge estado={s.estado} />}
          </DialogTitle>
          <DialogDescription>Solicitud de retiro</DialogDescription>
        </DialogHeader>
        {isPending ? (
          <Skeleton className="h-80 w-full" />
        ) : !s ? (
          <p className="py-10 text-center text-sm text-red">No se encontró la solicitud de retiro.</p>
        ) : (
          <FichaDatos
            datos={[
              { etiqueta: "Estudiante", valor: s.estudiante },
              { etiqueta: "Estado", valor: ESTADO[s.estado].label },
              { etiqueta: "Origen", valor: s.origenDetalle },
              { etiqueta: "Solicitante (destino)", valor: s.solicitanteDetalle },
              { etiqueta: "Fecha de la solicitud", valor: fecha(s.fechaSolicitud) },
              {
                etiqueta: "Plazo de atención",
                valor: `${s.plazoDiasHabiles} días hábiles · vence ${fecha(s.venceEl)}`,
              },
              {
                etiqueta: "Evidencia de la matrícula en el destino",
                valor: <EvidenciaSolicitud nombre={s.evidencia} archivoId={s.evidenciaArchivoId} />,
                ancho: true,
              },
              {
                etiqueta: "Objeción del origen",
                valor: s.objecion ? (
                  <div className="grid gap-1">
                    <span>{`${s.objecion.autor} · ${fecha(s.objecion.fecha)} — ${s.objecion.texto}`}</span>
                    {s.objecion.archivoId != null && (
                      <EvidenciaSolicitud nombre={s.objecion.archivo} archivoId={s.objecion.archivoId} />
                    )}
                  </div>
                ) : (
                  "El origen no ha objetado."
                ),
                ancho: true,
              },
              {
                etiqueta: "Historial de avisos",
                ancho: true,
                valor: s.avisos.length ? (
                  <div className="grid gap-2">
                    {s.avisos.map((a, i) => (
                      <div key={i} className="grid gap-0.5">
                        <span className="text-xs text-muted-foreground">
                          {fecha(a.fecha)} · {a.autor}
                        </span>
                        <span>{a.texto}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  "Sin avisos."
                ),
              },
            ]}
          />
        )}
        <DialogFooter className="sm:flex-wrap">
          <Button variant="outline" color="neutral" onClick={onCerrar}>
            <XIcon data-icon="inline-start" />
            Cerrar
          </Button>
          {s && (
            <>
              <BotonDecidir
                texto="Registrar retiro"
                icono={<PersonRemoveIcon data-icon="inline-start" />}
                inactiva={motivoSinDecidir(s, puedeDecidir)}
                onClick={() => setRegistrar(true)}
              />
              <BotonDecidir
                texto="Cerrar sin retiro"
                icono={<RemoveCircleOutlineIcon data-icon="inline-start" />}
                inactiva={motivoSinDecidir(s, puedeDecidir)}
                onClick={() => setCerrar(true)}
              />
              <BotonDecidir
                texto="Anular matrícula del destino"
                icono={<ProhibitIcon data-icon="inline-start" />}
                inactiva={motivoSinAnular(s, puedeDecidir)}
                onClick={() => setAnular(true)}
              />
            </>
          )}
        </DialogFooter>
        <RegistrarRetiroDialog solicitud={registrar ? (s ?? null) : null} onOpenChange={setRegistrar} />
        <CerrarSinRetiroDialog solicitud={cerrar ? (s ?? null) : null} onOpenChange={setCerrar} />
        <AnularDestinoDialog solicitud={anular ? (s ?? null) : null} onOpenChange={setAnular} />
      </DialogContent>
    </Dialog>
  )
}

/** Anular matrícula del destino (C.3.ET.SOL.1d): confirmación con el motivo Matrícula duplicada por solicitud de retiro. */
function AnularDestinoDialog({
  solicitud,
  onOpenChange,
}: {
  solicitud: SolicitudRetiro | null
  onOpenChange: (open: boolean) => void
}) {
  const anular = useAnularMatriculaDestino()
  return (
    <Dialog open={solicitud != null} onOpenChange={(o) => !anular.isPending && onOpenChange(o)}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Anular matrícula — {solicitud?.estudiante}</DialogTitle>
          <DialogDescription className="sr-only">Anula la matrícula duplicada del destino.</DialogDescription>
        </DialogHeader>
        {solicitud && (
          <>
            <FichaDatos
              datos={[
                { etiqueta: "Destino", valor: solicitud.solicitanteDetalle },
                { etiqueta: "Origen", valor: solicitud.origenDetalle },
                { etiqueta: "Motivo de anulación", valor: "Matrícula duplicada por solicitud de retiro" },
              ]}
            />
            <p className="text-sm">
              El destino no anuló su matrícula dentro del plazo. La matrícula en {solicitud.solicitante} quedará
              Anulada con sus registros, y la solicitud, Cerrada sin retiro. Ambos establecimientos serán avisados.
            </p>
          </>
        )}
        {anular.isError ? <p className="text-sm text-red">{getErrorMessage(anular.error)}</p> : null}
        <DialogFooter>
          <Button variant="outline" color="neutral" disabled={anular.isPending} onClick={() => onOpenChange(false)}>
            <XIcon data-icon="inline-start" />
            Cancelar
          </Button>
          <Button
            color="destructive"
            disabled={anular.isPending || !solicitud}
            onClick={() =>
              anular.mutate(solicitud?.id ?? 0, {
                onSuccess: () => {
                  toast.success(`Se anuló la matrícula de ${solicitud!.estudiante} en ${solicitud!.solicitante}.`)
                  onOpenChange(false)
                },
              })
            }
          >
            <ProhibitIcon data-icon="inline-start" />
            Anular
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function RegistrarRetiroDialog({
  solicitud,
  onOpenChange,
}: {
  solicitud: SolicitudRetiro | null
  onOpenChange: (open: boolean) => void
}) {
  const registrar = useRegistrarRetiro()
  return (
    <Dialog open={solicitud != null} onOpenChange={(o) => !registrar.isPending && onOpenChange(o)}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Registrar retiro — {solicitud?.estudiante}</DialogTitle>
          <DialogDescription className="sr-only">
            Confirma el retiro de la matrícula en el origen.
          </DialogDescription>
        </DialogHeader>
        {solicitud && (
          <>
            <FichaDatos
              datos={[
                { etiqueta: "Origen", valor: solicitud.origenDetalle },
                { etiqueta: "Solicitante", valor: solicitud.solicitante },
                { etiqueta: "Evidencia", valor: (
                    <EvidenciaSolicitud nombre={solicitud.evidencia} archivoId={solicitud.evidenciaArchivoId} />
                  ),
                },
                { etiqueta: "Motivo de la novedad", valor: solicitud.motivoNovedad },
              ]}
            />
            <p className="text-sm">
              La matrícula en {solicitud.origen} pasará a Retirado. Ambos establecimientos serán
              avisados.
            </p>
          </>
        )}
        <DialogFooter>
          <Button variant="outline" color="neutral"
            disabled={registrar.isPending}
            onClick={() => onOpenChange(false)}
          >
            <XIcon data-icon="inline-start" />
            Cancelar
          </Button>
          <Button
            color="destructive"
            disabled={registrar.isPending || !solicitud}
            onClick={() =>
              registrar.mutate(solicitud?.id ?? 0, {
                onSuccess: () => {
                  toast.success(
                    `Se registró el retiro de ${solicitud!.estudiante} en ${solicitud!.origen}.`,
                  )
                  onOpenChange(false)
                },
              })
            }
          >
            {registrar.isPending ? (
              <Spinner data-icon="inline-start" />
            ) : (
              <PersonRemoveIcon data-icon="inline-start" />
            )}
            Registrar retiro
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

const cerrarSchema = z.object({
  motivo: z
    .string()
    .trim()
    .min(10, "El motivo debe tener entre 10 y 500 caracteres.")
    .max(500, "El motivo debe tener entre 10 y 500 caracteres."),
})

function CerrarSinRetiroDialog({
  solicitud,
  onOpenChange,
}: {
  solicitud: SolicitudRetiro | null
  onOpenChange: (open: boolean) => void
}) {
  const cerrar = useCerrarSinRetiro()
  const form = useAppForm({
    defaultValues: { motivo: "" },
    validators: { onSubmit: cerrarSchema },
    onSubmit: ({ value }) =>
      cerrar.mutateAsync(
        { id: solicitud?.id ?? 0, motivo: value.motivo.trim() },
        {
          onSuccess: () => {
            toast.success(`Se cerró sin retiro la solicitud de ${solicitud?.estudiante}.`)
            form.reset()
            onOpenChange(false)
          },
        },
      ),
  })
  return (
    <Dialog
      open={solicitud != null}
      onOpenChange={(o) => {
        if (cerrar.isPending) return
        form.reset()
        onOpenChange(o)
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Cerrar sin retiro — {solicitud?.estudiante}</DialogTitle>
          <DialogDescription>
            {solicitud?.objecion
              ? `El establecimiento ${solicitud.origen} objetó: "${solicitud.objecion.texto}"`
              : `El establecimiento ${solicitud?.origen} no respondió en el plazo.`}
          </DialogDescription>
        </DialogHeader>
        <form
          id="cerrar-sin-retiro-form"
          noValidate
          className="grid min-w-0 grid-cols-1 gap-4"
          onSubmit={(e) => {
            e.preventDefault()
            form.handleSubmit()
          }}
        >
          <form.AppField name="motivo">
            {(f) => (
              <f.TextareaField kind="texto-largo"
                label="Motivo del cierre"
                required
                maxLength={500}
                rows={3}
                placeholder="Explique la decisión"
                description="De 10 a 500 caracteres."
              />
            )}
          </form.AppField>
          <Aviso tono="warning">
            Se avisará a {solicitud?.solicitante} (destino) para que anule la matrícula de{" "}
            {solicitud?.estudiante}; hasta entonces tendrá alerta diaria y acciones administrativas
            bloqueadas.
          </Aviso>
        </form>
        <form.Subscribe selector={(s) => s.values.motivo.trim() !== ""}>
          {(cambios) => (
            <PieDialogoGuardar
              cambios={cambios}
              onCerrar={() => onOpenChange(false)}
              accion="Cerrar sin retiro"
              icono={<CheckCircleIcon data-icon="inline-start" />}
              formId="cerrar-sin-retiro-form"
              pendiente={cerrar.isPending}
            />
          )}
        </form.Subscribe>
      </DialogContent>
    </Dialog>
  )
}
