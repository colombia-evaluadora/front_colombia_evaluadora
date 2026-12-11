"use no memo"

import { useState, type ReactNode } from "react"
import type { ColumnDef } from "@tanstack/react-table"
import { toast } from "sonner"

import { AccionesFila, anchoAccionesFila, type AccionFila as AccionFilaComun } from "@/components/acciones-fila"
import { DataTable, DataTableViewOptions } from "@/components/data-table"
import { Pagination } from "@/components/pagination"
import { TableScreen, TableScreenBody, TableScreenHeader } from "@/components/layout/table-screen"
import { SearchQueryBar } from "@/components/search/search-query-bar"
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
  ArrowUUpLeftIcon,
  CalendarPlusIcon,
  ClockCountdownIcon,
  ControlPointIcon,
  PlayCircleIcon,
  CheckCircleIcon,
  EyeIcon,
  PaperPlaneTiltIcon,
  PencilIcon,
  XIcon,
} from "@/components/ui/icons"
import { Spinner } from "@/components/ui/spinner"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useDataTable } from "@/hooks/use-data-table"
import { useTablePagination } from "@/hooks/use-table-pagination"
import { Paginas, usePaginado } from "./paginado-territorial"
import { fecha, useBusquedaTerritorial } from "@/features/coverage/inscripcion-reservas/components/table/territorial-comunes"
import { getErrorMessage } from "@/lib/api-client"
import { coberturaInscritosRoute } from "@/router"

import { MatriculaSelectField } from "@/features/coverage/matricula/components/forms/form-create-matricula"
import {
  usePublicarCalendario,
} from "@/features/coverage/inscripcion-reservas/api/mutations/territorial"
import {
  useCalendariosQuery,
  useContextoTerritorialQuery,
  useProyeccionQuery,
  useRedistribucionQuery,
  useSolicitudesRetiroQuery,
} from "@/features/coverage/inscripcion-reservas/api/query/use-territorial-query"
import type { SeccionTerritorial } from "@/features/coverage/inscripcion-reservas/api/schema"
import type {
  CalendarioCobertura,
  EstadoProyeccion,
  ProyeccionEstablecimiento,
} from "@/features/coverage/inscripcion-reservas/api/types/territorial"
import {
  AmpliarLimiteDialog,
  InscripcionEnLineaDialog,
  CalendarioDialog,
  PlazoSolicitudRetiroDialog,
  ESTADO_CALENDARIO_UI,
  nombreCalendario,
} from "@/features/coverage/inscripcion-reservas/components/dialogs/dialog-territorial"
import {
  AprobarProyeccionDialog,
  DevolverProyeccionDialog,
  ESTADO_PROYECCION_UI,
  ProyeccionDetalleVista,
} from "@/features/coverage/inscripcion-reservas/components/table/proyeccion-territorial"
import { Marca } from "@/features/coverage/inscripcion-reservas/components/table/columns-inscripciones"
import { SolicitudesRetiroSeccion } from "@/features/coverage/inscripcion-reservas/components/table/solicitudes-retiro-territorial"
import { OrientacionesSeccion } from "@/features/coverage/inscripcion-reservas/components/table/orientaciones-territorial"
import { CuposContratadosSeccion } from "@/features/coverage/inscripcion-reservas/components/table/cupos-contratados-territorial"
import { RedistribucionSeccion } from "@/features/coverage/inscripcion-reservas/components/table/redistribucion-territorial"
import {
  SeguimientoDetalleVista,
  SeguimientoSeccion,
} from "@/features/coverage/inscripcion-reservas/components/table/seguimiento-territorial"

const SECCIONES: { value: SeccionTerritorial; label: string }[] = [
  { value: "proyeccion", label: "Proyección" },
  { value: "calendario", label: "Calendario" },
  { value: "seguimiento", label: "Seguimiento" },
  { value: "redistribucion", label: "Redistribución" },
  { value: "cupos-contratados", label: "Cupos contratados" },
  { value: "orientaciones", label: "Orientaciones" },
  { value: "solicitudes-retiro", label: "Solicitudes de retiro" },
]

const wrap = "whitespace-normal"

/**
 * Pestaña Entidad territorial (Sección 3.10): solo la reciben el Supervisor territorial y el
 * Administrador territorial. `encabezado` recibe la acción del título (Nuevo calendario).
 */
export function TerritorialTab({ encabezado }: { encabezado: (accion?: ReactNode) => ReactNode }) {
  const { terr = "proyeccion", terrEE, terrId } = coberturaInscritosRoute.useSearch()
  const navigate = coberturaInscritosRoute.useNavigate()
  const { data: contexto } = useContextoTerritorialQuery()
  // La subpestaña muestra cuántos esperan redistribución.
  const { data: enRedistribucion } = useRedistribucionQuery({ pageIndex: 0, pageSize: 1 })
  const { data: solicitudes } = useSolicitudesRetiroQuery()
  // Las que esperan la decisión territorial (o aún la respuesta del origen).
  const porDecidir = solicitudes?.filter((s) =>
    ["PENDIENTE", "VENCIDA", "OBJETADA"].includes(s.estado),
  ).length

  // Orientar es una pantalla propia (3.10): sin encabezado de pestañas.

  return (
    <TableScreen>
      <TableScreenHeader>
        {encabezado()}
        <div className="grid min-w-0 grid-cols-1 gap-4 px-(--screen-spacing) pt-4">
          <Tabs
            value={terr}
            onValueChange={(value) =>
              navigate({
                search: (prev) => ({
                  ...prev,
                  terr: value === "proyeccion" ? undefined : (value as SeccionTerritorial),
                  terrEE: undefined,
                  terrOrientar: undefined,
                  terrRed: undefined,
                  terrId: undefined,
                  terrQ: undefined,
                  nueva: undefined,
                  page: 0,
                }),
              })
            }
          >
            <TabsList className="flex-wrap">
              {SECCIONES.map((s) => (
                <TabsTrigger key={s.value} value={s.value}>
                  {s.value === "redistribucion" && enRedistribucion
                    ? `${s.label} (${enRedistribucion.total})`
                    : s.value === "solicitudes-retiro" && porDecidir
                      ? `${s.label} (${porDecidir})`
                      : s.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>
      </TableScreenHeader>
      <TableScreenBody>
        {terr === "proyeccion" ? (
          terrId ? (
            <ProyeccionDetalleVista id={terrId} />
          ) : (
            <ProyeccionSeccion />
          )
        ) : terr === "seguimiento" ? (
          terrEE ? (
            <SeguimientoDetalleVista establecimientoId={terrEE} />
          ) : (
            <SeguimientoSeccion />
          )
        ) : terr === "solicitudes-retiro" ? (
          <SolicitudesRetiroSeccion />
        ) : terr === "orientaciones" ? (
          <OrientacionesSeccion />
        ) : terr === "cupos-contratados" ? (
          <CuposContratadosSeccion />
        ) : terr === "redistribucion" ? (
          <RedistribucionSeccion />
        ) : terr === "calendario" ? (
          <CalendarioSeccion puedeGestionar={contexto?.puedeGestionarCalendario ?? false} />
        ) : (
          <p className="py-16 text-center text-sm text-muted-foreground">
            {SECCIONES.find((s) => s.value === terr)?.label}: esta sección llega en una entrega
            siguiente.
          </p>
        )}
      </TableScreenBody>
    </TableScreen>
  )
}

// --- Proyección -----------------------------------------------------------------

function ProyeccionSeccion() {
  const search = coberturaInscritosRoute.useSearch()
  const navigate = coberturaInscritosRoute.useNavigate()
  const { data = [], isPending, isError, error, refetch } = useProyeccionQuery()
  const { texto, setTexto, q } = useBusquedaTerritorial({ reiniciarPagina: false })
  const [abierto, setAbierto] = useState(false)
  const [estado, setEstado] = useState<EstadoProyeccion | "">("")
  const [borrador, setBorrador] = useState<EstadoProyeccion | "">("")
  const [porAprobar, setPorAprobar] = useState<ProyeccionEstablecimiento | null>(null)
  const [porDevolver, setPorDevolver] = useState<ProyeccionEstablecimiento | null>(null)

  const filas = data.filter(
    (p) => (!q || p.establecimiento.toLowerCase().includes(q)) && (!estado || p.estado === estado),
  )

  const columns: ColumnDef<ProyeccionEstablecimiento>[] = [
    {
      id: "establecimiento",
      accessorFn: () => null,
      header: "Establecimiento",
      meta: { label: "Establecimiento" },
      cell: ({ row }) => <span className={wrap}>{row.original.establecimiento}</span>,
    },
    {
      id: "grados",
      accessorFn: () => null,
      header: "Grados",
      meta: { label: "Grados", className: "text-center" },
      cell: ({ row }) => <div className="text-center tabular-nums">{row.original.grados}</div>,
    },
    {
      id: "grupos",
      accessorFn: () => null,
      header: "Grupos",
      meta: { label: "Grupos", className: "text-center" },
      cell: ({ row }) => <div className="text-center tabular-nums">{row.original.grupos}</div>,
    },
    {
      id: "cupo",
      accessorFn: () => null,
      header: "Cupo total",
      meta: { label: "Cupo total", className: "text-center" },
      cell: ({ row }) => <div className="text-center tabular-nums">{row.original.cupoTotal}</div>,
    },
    {
      id: "deficit",
      accessorFn: () => null,
      header: "Grados con déficit",
      meta: { label: "Grados con déficit", className: "text-center" },
      cell: ({ row }) =>
        <div className="text-center">{row.original.gradosConDeficit > 0 ? (
          <Badge
            variant="soft"
            color="destructive"
            className="text-xs font-medium tracking-normal tabular-nums"
          >
            {row.original.gradosConDeficit}
          </Badge>
        ) : (
          <span className="tabular-nums">0</span>
        )}</div>,
    },
    {
      id: "metodologias",
      accessorFn: () => null,
      header: "Metodologías",
      meta: { label: "Metodologías" },
      cell: ({ row }) =>
        row.original.metodologiaDistinta ? (
          <Marca
            label={`Metodología distinta: ${row.original.metodologiaDistinta}`}
            color="orange"
            punto
          />
        ) : (
          <Marca label="Tradicional" color="neutral" punto={false} />
        ),
    },
    {
      id: "estado",
      accessorFn: () => null,
      header: "Estado",
      meta: { label: "Estado" },
      cell: ({ row }) => <Marca {...ESTADO_PROYECCION_UI[row.original.estado]} />,
    },
    {
      id: "observacion",
      accessorFn: () => null,
      header: "Observación",
      meta: { label: "Observación" },
      cell: ({ row }) => <span className={wrap}>{row.original.observacion ?? "—"}</span>,
    },
    {
      id: "actions",
      enableHiding: false,
      size: anchoAccionesFila(3),
      header: () => <span className="sr-only">Acciones</span>,
      cell: ({ row }) => {
        const p = row.original
        return (
          <AccionesFila
            etiqueta={`Acciones de ${p.establecimiento}`}
            acciones={[
              { id: "ver", label: "Ver detalle", icon: <EyeIcon />, onSelect: () => navigate({ search: (prev) => ({ ...prev, terrId: p.id }) }) },
              {
                id: "aprobar",
                label: "Aprobar",
                icon: <CheckCircleIcon />,
                disabled: p.estado !== "PROYECTADA",
                motivo: "Solo se aprueba una proyección en estado Proyectada.",
                onSelect: () => setPorAprobar(p),
              },
              { id: "devolver", label: "Devolver con observaciones", icon: <ArrowUUpLeftIcon />, onSelect: () => setPorDevolver(p) },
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
    columnVisibilityStorageKey: "territorial-proyeccion-column-visibility",
  })

  return (
    <div className="grid min-w-0 grid-cols-1 gap-4">
      <div className="flex items-end gap-2">
        <div className="w-full max-w-md">
          <SearchQueryBar
            id="territorial-proyeccion-search"
            placeholder="Buscar por establecimiento"
            value={texto}
            onValueChange={setTexto}
            onClearAll={() => {
              setTexto("")
              setEstado("")
              setAbierto(false)
            }}
            onClearFilters={() => setBorrador("")}
            activeFilterCount={(estado ? 1 : 0) + (search.terrQ ? 1 : 0)}
            badgeCount={estado ? 1 : 0}
            open={abierto}
            onOpenChange={(o) => {
              if (o) setBorrador(estado)
              setAbierto(o)
            }}
            onApply={() => {
              setEstado(borrador)
              setAbierto(false)
            }}
          >
            <div className="px-4">
              <MatriculaSelectField
                id="filtro-proyeccion-estado"
                label="Estado"
                placeholder="Todos"
                value={borrador}
                options={["PROYECTADA", "APROBADA"]}
                labelFor={(v) => ESTADO_PROYECCION_UI[v as EstadoProyeccion].label}
                onChange={(v) => setBorrador(v as EstadoProyeccion | "")}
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
          q || estado
            ? "Ningún establecimiento coincide con la búsqueda."
            : "Aún no hay proyecciones de cupos para revisar."
        }
        errorMessage={error ? getErrorMessage(error) : undefined}
      />
      <Paginas p={paginado} viewOptions={<DataTableViewOptions table={table} />} />
      <AprobarProyeccionDialog
        proyeccion={porAprobar}
        onOpenChange={(o) => !o && setPorAprobar(null)}
      />
      <DevolverProyeccionDialog
        proyeccion={porDevolver}
        onOpenChange={(o) => !o && setPorDevolver(null)}
      />
    </div>
  )
}

// --- Calendario -----------------------------------------------------------------

function CalendarioSeccion({ puedeGestionar }: { puedeGestionar: boolean }) {
  const { data = [], isPending, isError, error, refetch } = useCalendariosQuery()
  const { data: contexto } = useContextoTerritorialQuery()
  const publicar = usePublicarCalendario()
  const [nuevo, setNuevo] = useState(false)
  const [plazo, setPlazo] = useState(false)
  const [editar, setEditar] = useState<CalendarioCobertura | null>(null)
  const [ver, setVer] = useState<CalendarioCobertura | null>(null)
  const [ampliar, setAmpliar] = useState<CalendarioCobertura | null>(null)
  const [enLinea, setEnLinea] = useState<CalendarioCobertura | null>(null)
  const [porPublicar, setPorPublicar] = useState<CalendarioCobertura | null>(null)

  const centrada = "text-center tabular-nums"
  const columns: ColumnDef<CalendarioCobertura>[] = [
    {
      id: "anio",
      accessorFn: (c) => c.anio,
      header: "Año",
      meta: { label: "Año", className: "text-center" },
      cell: ({ row }) => <div className={centrada}>{row.original.anio}</div>,
    },
    { id: "modalidad", accessorFn: (c) => c.modalidad, header: "Modalidad", meta: { label: "Modalidad" } },
    {
      id: "ciclo",
      accessorFn: (c) => c.ciclo,
      header: "Ciclo",
      meta: { label: "Ciclo", className: "text-center" },
      cell: ({ row }) => <div className={centrada}>{row.original.ciclo}</div>,
    },
    {
      id: "desde",
      accessorFn: (c) => c.inicioInscripcion,
      header: "Inscripción desde",
      meta: { label: "Inscripción desde" },
      cell: ({ row }) => <span className="tabular-nums">{fecha(row.original.inicioInscripcion)}</span>,
    },
    {
      id: "cierre",
      accessorFn: (c) => c.fechaCierreInscripcion,
      header: "Cierre",
      meta: { label: "Cierre" },
      cell: ({ row }) => <span className="tabular-nums">{fecha(row.original.fechaCierreInscripcion)}</span>,
    },
    {
      id: "limite",
      accessorFn: (c) => c.fechaLimiteMatricula,
      header: "Límite de matrícula",
      meta: { label: "Límite de matrícula" },
      cell: ({ row }) => <span className="tabular-nums">{fecha(row.original.fechaLimiteMatricula)}</span>,
    },
    {
      id: "estado",
      accessorFn: (c) => ESTADO_CALENDARIO_UI[c.estado].label,
      header: "Estado",
      meta: { label: "Estado" },
      cell: ({ row }) => <Marca {...ESTADO_CALENDARIO_UI[row.original.estado]} />,
    },
    {
      id: "actions",
      enableHiding: false,
      enableSorting: false,
      size: anchoAccionesFila(puedeGestionar ? 5 : 1),
      header: () => <span className="sr-only">Acciones</span>,
      cell: ({ row }) => {
        const c = row.original
        const finalizado = c.estado === "FINALIZADO"
        const publicado = c.estado === "PUBLICADO"
        const acciones: AccionFilaComun[] = [{ id: "ver", label: "Ver detalle", icon: <EyeIcon />, onSelect: () => setVer(c) }]
        // 3.10: Borrador → Modificar y Publicar; Publicado → Modificar, Ampliar fecha y Habilitar o suspender la
        // inscripción en línea; Finalizado → solo Ver detalle. Las que no aplican quedan deshabilitadas.
        if (puedeGestionar) {
          acciones.push(
            {
              id: "modificar",
              label: "Modificar",
              icon: <PencilIcon />,
              disabled: finalizado,
              motivo: "Un calendario finalizado no se modifica.",
              onSelect: () => setEditar(c),
            },
            {
              id: "publicar",
              label: "Publicar",
              icon: <PaperPlaneTiltIcon />,
              disabled: c.estado !== "BORRADOR",
              motivo: "Solo se publica un calendario en borrador.",
              onSelect: () => setPorPublicar(c),
            },
            {
              id: "ampliar",
              label: "Ampliar fecha",
              icon: <CalendarPlusIcon />,
              disabled: !publicado,
              motivo: "Las fechas se amplían en un calendario publicado.",
              onSelect: () => setAmpliar(c),
            },
            {
              id: "en-linea",
              label: "Habilitar o suspender la inscripción en línea",
              icon: <PlayCircleIcon />,
              disabled: !publicado,
              motivo: "La inscripción en línea se habilita o suspende en un calendario publicado.",
              onSelect: () => setEnLinea(c),
            },
          )
        }
        return <AccionesFila etiqueta={`Acciones del calendario ${nombreCalendario(c)}`} acciones={acciones} />
      },
    },
  ]

  const pagination = useTablePagination()
  // Son pocos calendarios: el orden y la página se hacen aquí.
  const orden = pagination.sorting[0]
  const columnaOrden = columns.find((c) => c.id === orden?.id) as { accessorFn: (c: CalendarioCobertura) => string | number } | undefined
  const ordenados = orden && columnaOrden?.accessorFn
    ? [...data].sort((a, b) => {
        const x = columnaOrden.accessorFn(a) ?? ""
        const y = columnaOrden.accessorFn(b) ?? ""
        return (x < y ? -1 : x > y ? 1 : 0) * (orden.desc ? -1 : 1)
      })
    : data
  const pageCount = Math.max(1, Math.ceil(ordenados.length / pagination.pageSize))
  const pagina = ordenados.slice(pagination.pageIndex * pagination.pageSize, (pagination.pageIndex + 1) * pagination.pageSize)
  const { table } = useDataTable({
    ...pagination,
    columns,
    data: pagina,
    pageCount,
    getRowId: (r) => String(r.id),
    columnVisibilityStorageKey: "cobertura-calendarios-column-visibility",
  })

  return (
    <>
      {/* CAL.1d: el plazo es un parámetro de la sección; el Supervisor lo consulta. */}
      <div className="flex flex-wrap items-end justify-end gap-2 pb-4">
        <Button variant="outline" color="neutral" onClick={() => setPlazo(true)}>
          <ClockCountdownIcon data-icon="inline-start" />
          Plazo de atención de la solicitud de retiro
        </Button>
        {puedeGestionar && (
          <Button onClick={() => setNuevo(true)}>
            <ControlPointIcon data-icon="inline-start" />
            Nuevo calendario
          </Button>
        )}
      </div>
      <DataTable
        table={table}
        isPending={isPending}
        isError={isError}
        onRetry={refetch}
        emptyMessage="Aún no hay calendarios de cobertura. Con Nuevo calendario se fijan las fechas que toman los establecimientos."
        errorMessage={error ? getErrorMessage(error) : undefined}
      />
      <Pagination
        pageIndex={pagination.pageIndex}
        pageCount={pageCount}
        canPrev={pagination.pageIndex > 0}
        canNext={pagination.pageIndex < pageCount - 1}
        onPageChange={pagination.goToPage}
        totalCount={ordenados.length}
        pageSize={pagination.pageSize}
        onPageSizeChange={pagination.setPageSize}
        viewOptions={<DataTableViewOptions table={table} />}
      />
      <CalendarioDialog abierto={nuevo} calendario={null} onOpenChange={setNuevo} />
      <PlazoSolicitudRetiroDialog open={plazo} puedeModificar={puedeGestionar} onOpenChange={setPlazo} />
      <CalendarioDialog
        abierto={editar != null}
        calendario={editar}
        onOpenChange={(o) => !o && setEditar(null)}
      />
      <CalendarioDialog
        abierto={ver != null}
        calendario={ver}
        soloLectura
        onOpenChange={(o) => !o && setVer(null)}
      />
      <AmpliarLimiteDialog
        calendario={ampliar}
        contexto={contexto ?? undefined}
        onOpenChange={(o) => !o && setAmpliar(null)}
      />
      <InscripcionEnLineaDialog
        calendario={enLinea}
        contexto={contexto ?? undefined}
        onOpenChange={(o) => !o && setEnLinea(null)}
      />
      <Confirmar
        abierto={porPublicar != null}
        titulo={`Publicar el calendario ${porPublicar ? nombreCalendario(porPublicar) : ""}`}
        pendiente={publicar.isPending}
        boton="Publicar"
        icono={<PaperPlaneTiltIcon data-icon="inline-start" />}
        onOpenChange={(o) => !o && setPorPublicar(null)}
        onConfirm={() =>
          publicar.mutate(porPublicar?.id ?? 0, {
            onSuccess: () => {
              toast.success(
                `Se publicó el calendario ${porPublicar ? nombreCalendario(porPublicar) : ""}.`,
              )
              setPorPublicar(null)
            },
          })
        }
      >
        Los grupos de admisión y los períodos que aún no tienen esas fechas las toman; los que ya
        las definieron no cambian. La página pública Inscribir mostrará las fechas de inscripción.
      </Confirmar>
    </>
  )
}

function Confirmar({
  abierto,
  titulo,
  children,
  boton,
  icono,
  pendiente,
  onOpenChange,
  onConfirm,
}: {
  abierto: boolean
  titulo: string
  children: ReactNode
  boton: string
  icono: ReactNode
  pendiente: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: () => void
}) {
  return (
    <Dialog open={abierto} onOpenChange={(o) => !pendiente && onOpenChange(o)}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{titulo}</DialogTitle>
          <DialogDescription render={<div />}>{children}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" color="neutral"
            disabled={pendiente}
            onClick={() => onOpenChange(false)}
          >
            <XIcon data-icon="inline-start" />
            Cancelar
          </Button>
          <Button disabled={pendiente} onClick={onConfirm}>
            {pendiente ? <Spinner data-icon="inline-start" /> : icono}
            {boton}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
