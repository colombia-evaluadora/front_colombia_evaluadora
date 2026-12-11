"use no memo"

import { AccionesFila, anchoAccionesFila } from "@/components/acciones-fila"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { BotonExportar } from "@/components/boton-exportar"
import { useState, type ReactNode } from "react"
import type { ColumnDef } from "@tanstack/react-table"
import { toast } from "sonner"
import { z } from "zod"

import { DataTable, DataTableViewOptions } from "@/components/data-table"
import { SearchQueryBar } from "@/components/search/search-query-bar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  ArrowLeftIcon,
  CaretDownIcon,
  CaretRightIcon,
  EyeIcon,
  NavigationArrowIcon,
  PaperPlaneTiltIcon,
  XIcon,
} from "@/components/ui/icons"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useDataTable } from "@/hooks/use-data-table"
import { downloadReport } from "@/lib/report-client"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem } from "@/components/ui/dropdown-menu"
import { Paginas, usePaginado } from "./paginado-territorial"
import { useBusquedaTerritorial } from "@/features/coverage/inscripcion-reservas/components/table/territorial-comunes"
import { getErrorMessage } from "@/lib/api-client"
import { useAppForm } from "@/lib/forms"
import { coberturaInscritosRoute } from "@/router"

import { useOrientar } from "@/features/coverage/inscripcion-reservas/api/mutations/territorial"
import {
  temaPorValor,
  useSeguimientoDetalleQuery,
  useSeguimientoQuery,
  useTemasOrientacionQuery,
  type TemaOrientacion,
} from "@/features/coverage/inscripcion-reservas/api/query/use-territorial-query"
import type {
  MotivoOrientacion,
  SeguimientoEstablecimiento,
  SeguimientoGrupo,
} from "@/features/coverage/inscripcion-reservas/api/types/territorial"
import { MatriculaSelectField } from "@/features/coverage/matricula/components/forms/form-create-matricula"

const num = "tabular-nums"

/** Conteo que pide atención (sin continuidad, traslados pendientes): punto naranja si es mayor que 0. */
function Alerta({ n }: { n: number }) {
  if (n === 0) return <span className={num}>0</span>
  return (
    <Badge
      variant="soft"
      color="warning"
      className="text-xs font-medium tracking-normal tabular-nums"
    >
      {n}
    </Badge>
  )
}

const SIN_CONTINUIDAD = "No hay estudiantes sin continuidad"
const SIN_TRASLADOS = "No hay traslados pendientes"

/** Botón de Orientar del detalle: inactivo, con el porqué, cuando no hay nada que orientar. */
function BotonOrientar({
  texto,
  icono,
  inactiva,
  onClick,
}: {
  texto: string
  icono: ReactNode
  inactiva?: string
  onClick: () => void
}) {
  const boton = (
    <Button
      variant="outline"
      color="neutral"
      size="sm"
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

/** Navega dentro de Seguimiento: Ver (terrEE) y Orientar (terrEE + terrOrientar). */
function useIrA() {
  const navigate = coberturaInscritosRoute.useNavigate()
  return (terrEE?: number, terrOrientar?: MotivoOrientacion) =>
    navigate({ search: (prev) => ({ ...prev, terrEE, terrOrientar }) })
}

/**
 * Exportar reservas y traslados (C.3.ET.SEG.1): las listas del alcance en Excel para el sistema nacional, cada una
 * en su archivo (reporting-service: territorial-seguimiento-reservas y -traslados).
 */
function ExportarSeguimiento() {
  const [pendiente, setPendiente] = useState(false)
  async function bajar(reporte: "territorial-seguimiento-reservas" | "territorial-seguimiento-traslados") {
    setPendiente(true)
    const r = await downloadReport(reporte, { format: "excel", filters: {} })
    setPendiente(false)
    if (r.status === "error") toast.error(r.message)
    else toast.success(r.message)
  }
  return (
    <DropdownMenu>
      <BotonExportar menu cargando={pendiente} etiqueta="Exportar reservas y traslados" />
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => void bajar("territorial-seguimiento-reservas")}>Reservas de cupo (Excel)</DropdownMenuItem>
        <DropdownMenuItem onClick={() => void bajar("territorial-seguimiento-traslados")}>Traslados (Excel)</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

// --- Lista ----------------------------------------------------------------------

/** Seguimiento (3.10): continuidad y traslados por establecimiento del alcance. */
export function SeguimientoSeccion() {
  const search = coberturaInscritosRoute.useSearch()
  const irA = useIrA()
  const { data = [], isPending, isError, error, refetch } = useSeguimientoQuery()
  const { texto, setTexto, q } = useBusquedaTerritorial({ reiniciarPagina: false })
  const [abierto, setAbierto] = useState(false)
  // Filtro: solo los que tienen algo que orientar (sin continuidad o traslados pendientes).
  const [pendientes, setPendientes] = useState("")
  const [borrador, setBorrador] = useState("")
  const [orientando, setOrientando] = useState<Orientando | null>(null)

  const filas = data.filter(
    (s) =>
      (!q || s.establecimiento.toLowerCase().includes(q)) &&
      (!pendientes || s.sinContinuidad + s.trasladosPendientes > 0),
  )
  const cifra = (
    id: keyof SeguimientoEstablecimiento,
    label: string,
    alerta = false,
  ): ColumnDef<SeguimientoEstablecimiento> => ({
    id,
    accessorFn: () => null,
    header: label,
    meta: { label, className: "text-center" },
    cell: ({ row }) => (
      <div className="text-center">
        {alerta ? (
          <Alerta n={row.original[id] as number} />
        ) : (
          <span className={num}>{row.original[id] ?? "—"}</span>
        )}
      </div>
    ),
  })

  const columns: ColumnDef<SeguimientoEstablecimiento>[] = [
    {
      id: "establecimiento",
      accessorFn: () => null,
      header: "Establecimiento",
      meta: { label: "Establecimiento" },
      cell: ({ row }) => <span className="whitespace-normal">{row.original.establecimiento}</span>,
    },
    cifra("cursando", "Cursando"),
    cifra("reservadas", "Reservadas"),
    cifra("sinContinuidad", "Sin continuidad", true),
    cifra("omitidos", "Omitidos"),
    cifra("trasladosPendientes", "Traslados pendientes", true),
    cifra("diasMasAntiguo", "Días del más antiguo"),
    {
      id: "actions",
      enableHiding: false,
      size: anchoAccionesFila(3),
      header: () => <span className="sr-only">Acciones</span>,
      cell: ({ row }) => {
        const s = row.original
        return (
          <AccionesFila
            etiqueta={`Acciones de ${s.establecimiento}`}
            acciones={[
              { id: "ver", label: "Ver detalle", icon: <EyeIcon />, onSelect: () => irA(s.establecimientoId) },
              {
                id: "continuidad",
                label: "Orientar por falta de continuidad",
                icon: <PaperPlaneTiltIcon />,
                disabled: s.sinContinuidad === 0,
                motivo: SIN_CONTINUIDAD,
                onSelect: () => setOrientando({ ee: s.establecimientoId, motivo: "continuidad" }),
              },
              {
                id: "traslados",
                label: "Orientar por traslados pendientes",
                icon: <NavigationArrowIcon />,
                disabled: s.trasladosPendientes === 0,
                motivo: SIN_TRASLADOS,
                onSelect: () => setOrientando({ ee: s.establecimientoId, motivo: "traslados" }),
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
    getRowId: (r) => String(r.establecimientoId),
    columnVisibilityStorageKey: "territorial-seguimiento-column-visibility",
  })

  return (
    <div className="grid min-w-0 grid-cols-1 gap-4">
      <div className="flex items-end gap-2">
        <div className="w-full max-w-md">
          <SearchQueryBar
            id="territorial-seguimiento-search"
            placeholder="Buscar por establecimiento"
            value={texto}
            onValueChange={setTexto}
            onClearAll={() => {
              setTexto("")
              setPendientes("")
              setAbierto(false)
            }}
            onClearFilters={() => setBorrador("")}
            activeFilterCount={(pendientes ? 1 : 0) + (search.terrQ ? 1 : 0)}
            badgeCount={pendientes ? 1 : 0}
            open={abierto}
            onOpenChange={(o) => {
              if (o) setBorrador(pendientes)
              setAbierto(o)
            }}
            onApply={() => {
              setPendientes(borrador)
              setAbierto(false)
            }}
          >
            <div className="px-4">
              <MatriculaSelectField
                id="filtro-seguimiento-pendientes"
                label="Establecimientos"
                placeholder="Todos"
                value={borrador}
                options={["CON_PENDIENTES"]}
                labelFor={() => "Con algo que orientar"}
                onChange={setBorrador}
              />
            </div>
          </SearchQueryBar>
        </div>
        <div className="ml-auto">
          <ExportarSeguimiento />
        </div>
      </div>
      <DataTable
        table={table}
        isPending={isPending}
        isError={isError}
        onRetry={refetch}
        emptyMessage={
          q || pendientes
            ? "Ningún establecimiento coincide con la búsqueda."
            : "No hay establecimientos en su alcance."
        }
        errorMessage={error ? getErrorMessage(error) : undefined}
      />
      <Paginas p={paginado} viewOptions={<DataTableViewOptions table={table} />} />
      {orientando && <OrientarDialog {...orientando} onClose={() => setOrientando(null)} />}
    </div>
  )
}

// --- Ver ------------------------------------------------------------------------

export function SeguimientoDetalleVista({ establecimientoId }: { establecimientoId: number }) {
  const irA = useIrA()
  const { data, isPending, isError, error, refetch } = useSeguimientoDetalleQuery(establecimientoId)
  const [vista, setVista] = useState<"grado" | "sede">("grado")
  const [orientando, setOrientando] = useState<Orientando | null>(null)
  // Mientras carga no se sabe si hay algo que orientar: las acciones quedan activas, como antes.
  const suma = (k: "trasladosPendientes" | "sinContinuidad") =>
    data ? (data.porGrado ?? []).reduce((n, g) => n + g[k], 0) : 1
  const totales = {
    trasladosPendientes: suma("trasladosPendientes"),
    sinContinuidad: suma("sinContinuidad"),
  }

  return (
    <div className="grid min-w-0 grid-cols-1 gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <Button variant="outline" color="neutral" size="sm" onClick={() => irA()}>
            <ArrowLeftIcon data-icon="inline-start" />
            Seguimiento
          </Button>
          {data && (
            <span className="text-sm font-medium">
              {data.establecimiento} · {data.periodo}
            </span>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <BotonOrientar
            texto="Orientar por traslados pendientes"
            icono={<NavigationArrowIcon data-icon="inline-start" />}
            inactiva={totales.trasladosPendientes > 0 ? undefined : SIN_TRASLADOS}
            onClick={() => setOrientando({ ee: establecimientoId, motivo: "traslados" })}
          />
          <BotonOrientar
            texto="Orientar por falta de continuidad"
            icono={<PaperPlaneTiltIcon data-icon="inline-start" />}
            inactiva={totales.sinContinuidad > 0 ? undefined : SIN_CONTINUIDAD}
            onClick={() => setOrientando({ ee: establecimientoId, motivo: "continuidad" })}
          />
        </div>
      </div>

      <Tabs value={vista} onValueChange={(v) => setVista(v as "grado" | "sede")}>
        <TabsList>
          <TabsTrigger value="grado">Por grado</TabsTrigger>
          <TabsTrigger value="sede">Por sede</TabsTrigger>
        </TabsList>
      </Tabs>

      {isPending ? (
        <Skeleton className="h-80 w-full" />
      ) : isError ? (
        <div className="grid justify-items-center gap-3 py-10 text-sm">
          <p className="text-red">{getErrorMessage(error)}</p>
          <Button variant="outline" color="neutral" onClick={() => refetch()}>
            Reintentar
          </Button>
        </div>
      ) : (
        <TablaAgrupada
          key={vista}
          titulo={vista === "grado" ? "Grado · Sede" : "Sede · Grado"}
          grupos={vista === "grado" ? data.porGrado : data.porSede}
        />
      )}
      {orientando && <OrientarDialog {...orientando} onClose={() => setOrientando(null)} />}
    </div>
  )
}

/** Filas que se abren para mostrar su desglose (sedes de un grado o grados de una sede). */
function TablaAgrupada({ titulo, grupos }: { titulo: string; grupos: SeguimientoGrupo[] }) {
  // La primera fila con algo que atender llega abierta, como en el prototipo.
  const [abiertos, setAbiertos] = useState<Set<string>>(() => {
    const g = grupos.find((x) => x.sinContinuidad + x.trasladosPendientes > 0)
    return new Set(g ? [g.nombre] : [])
  })
  const alternar = (n: string) =>
    setAbiertos((s) => {
      const r = new Set(s)
      if (r.has(n)) r.delete(n)
      else r.add(n)
      return r
    })

  const cifras = (f: SeguimientoGrupo | SeguimientoGrupo["hijos"][number]) => (
    <>
      <TableCell className="text-center tabular-nums">{f.cursando}</TableCell>
      <TableCell className="text-center tabular-nums">{f.reservadas}</TableCell>
      <TableCell className="text-center">
        <Alerta n={f.sinContinuidad} />
      </TableCell>
      <TableCell className="text-center tabular-nums">{f.omitidos}</TableCell>
      <TableCell className="text-center">
        <Alerta n={f.trasladosPendientes} />
      </TableCell>
    </>
  )

  return (
    <div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-10" />
            <TableHead>{titulo}</TableHead>
            <TableHead className="text-center">Cursando</TableHead>
            <TableHead className="text-center">Reservadas</TableHead>
            <TableHead className="text-center">Sin continuidad</TableHead>
            <TableHead className="text-center">Omitidos</TableHead>
            <TableHead className="text-center">Traslados pendientes</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {grupos.flatMap((g) => {
            const abierto = abiertos.has(g.nombre)
            return [
              <TableRow key={g.nombre}>
                <TableCell>
                  <Button
                    variant="ghost"
                    color="muted"
                    size="icon-xs"
                    aria-expanded={abierto}
                    aria-label={`${abierto ? "Ocultar" : "Mostrar"} el desglose de ${g.nombre}`}
                    onClick={() => alternar(g.nombre)}
                  >
                    {abierto ? <CaretDownIcon /> : <CaretRightIcon />}
                  </Button>
                </TableCell>
                <TableCell>{g.nombre}</TableCell>
                {cifras(g)}
              </TableRow>,
              ...(abierto
                ? g.hijos.map((h) => (
                    <TableRow key={`${g.nombre}/${h.nombre}`}>
                      <TableCell />
                      <TableCell className="pl-6">{h.nombre}</TableCell>
                      {cifras(h)}
                    </TableRow>
                  ))
                : []),
            ]
          })}
        </TableBody>
      </Table>
    </div>
  )
}

// --- Orientar -------------------------------------------------------------------

const TITULO_ORIENTAR: Record<MotivoOrientacion, string> = {
  continuidad: "Orientar por falta de continuidad",
  traslados: "Orientar por traslados pendientes",
}

/** Texto sugerido con las cifras del establecimiento; la persona lo ajusta antes de enviar. */
function textoSugerido(motivo: MotivoOrientacion, s: SeguimientoEstablecimiento | undefined) {
  if (!s) return ""
  if (motivo === "continuidad")
    return `Tiene ${s.sinContinuidad === 1 ? "1 estudiante" : `${s.sinContinuidad} estudiantes`} sin continuidad: no se les encontró cupo en el grado siguiente. Revise los grupos y cupos del período, en especial los grados con déficit en la proyección, o resuélvalos con Reservar cupo.`
  const dias = s.diasMasAntiguo ? `, el más antiguo de hace ${s.diasMasAntiguo === 1 ? "1 día" : `${s.diasMasAntiguo} días`}` : ""
  return `Tiene ${s.trasladosPendientes === 1 ? "1 traslado pendiente" : `${s.trasladosPendientes} traslados pendientes`}${dias}. ${s.trasladosPendientes === 1 ? "Revíselo" : "Revíselos"} y responda desde Inscripción y reservas.`
}

const FORM_ORIENTAR = "orientar-form"
const orientarSchema = z.object({
  establecimientoId: z.number().int().positive("El establecimiento es obligatorio."),
  temaId: z.number().int().positive("El tema es obligatorio."),
  orientacion: z
    .string()
    .trim()
    .min(10, "La orientación debe tener entre 10 y 1000 caracteres.")
    .max(1000, "La orientación debe tener entre 10 y 1000 caracteres."),
})

/** Orientar (3.10): pantalla propia, sin las subpestañas; Cancelar y Enviar vuelven a donde se abrió. */
interface Orientando {
  ee: number
  motivo: MotivoOrientacion
}

/** Orientar por falta de continuidad o por traslados pendientes (3.10), en modal sobre Seguimiento. */
function OrientarDialog({ ee, motivo, onClose }: Orientando & { onClose: () => void }) {
  const { data, isPending } = useSeguimientoQuery()
  // El tema Cobertura sale de la Lista de Valores: el formulario lee sus valores iniciales una vez.
  const temas = useTemasOrientacionQuery()
  const orientar = useOrientar()
  return (
    <Dialog open onOpenChange={(o) => !o && !orientar.isPending && onClose()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{TITULO_ORIENTAR[motivo]}</DialogTitle>
          <DialogDescription className="sr-only">Orientación al establecimiento.</DialogDescription>
        </DialogHeader>
        {isPending || temas.isPending ? (
          <Skeleton className="h-60 w-full" />
        ) : (
          <OrientarForm
            key={`${motivo}-${ee}`}
            motivo={motivo}
            establecimientoId={ee}
            lista={data ?? []}
            temas={temas.data ?? []}
            orientar={orientar}
            onClose={onClose}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
function OrientarForm({
  motivo,
  establecimientoId,
  lista,
  temas,
  orientar,
  onClose,
}: {
  motivo: MotivoOrientacion
  establecimientoId: number
  lista: SeguimientoEstablecimiento[]
  temas: TemaOrientacion[]
  orientar: ReturnType<typeof useOrientar>
  onClose: () => void
}) {
  const volver = onClose
  const form = useAppForm({
    defaultValues: {
      establecimientoId,
      // Las dos orientaciones de Seguimiento van con el tema Cobertura (3.10).
      temaId: temaPorValor(temas, "COBERTURA"),
      orientacion: textoSugerido(
        motivo,
        lista.find((s) => s.establecimientoId === establecimientoId),
      ),
    },
    validators: { onSubmit: orientarSchema },
    onSubmit: ({ value }) =>
      orientar.mutateAsync(
        { ...value, orientacion: value.orientacion.trim(), motivo },
        {
          onSuccess: () => {
            const ee = lista.find((s) => s.establecimientoId === value.establecimientoId)
            toast.success(
              `Se envió la orientación a ${ee?.establecimiento ?? "el establecimiento"}.`,
            )
            volver()
          },
        },
      ),
  })

  return (
    <>
      <form
        id={FORM_ORIENTAR}
        noValidate
        className="grid gap-5"
        onSubmit={(e) => {
          e.preventDefault()
          form.handleSubmit()
        }}
      >
        <div className="grid grid-cols-1 gap-x-4 gap-y-5 md:grid-cols-2">
          <form.AppField name="establecimientoId">
            {(f) => (
              <f.SelectField
                label="Establecimiento"
                required
                emptyValue={0}
                options={lista.map((s) => ({ value: s.establecimientoId, label: s.establecimiento }))}
              />
            )}
          </form.AppField>
          <form.AppField name="temaId">
            {(f) => (
              <f.SelectField
                label="Tema"
                required
                emptyValue={0}
                options={temas.map((t) => ({ value: t.value, label: t.label }))}
              />
            )}
          </form.AppField>
        </div>
        <form.AppField name="orientacion">
          {(f) => (
            <f.TextareaField
              kind="texto-largo"
              label="Orientación"
              required
              maxLength={1000}
              description="Sin datos sensibles de estudiantes. Entre 10 y 1000 caracteres."
            />
          )}
        </form.AppField>
      </form>
      <DialogFooter className="items-center">
        <p className="mr-auto text-xs text-muted-foreground">Los campos marcados con * son obligatorios</p>
        <Button variant="outline" color="neutral" disabled={orientar.isPending} onClick={volver}>
          <XIcon data-icon="inline-start" />
          Cancelar
        </Button>
        <Button type="submit" form={FORM_ORIENTAR} disabled={orientar.isPending}>
          {orientar.isPending ? <Spinner data-icon="inline-start" /> : <PaperPlaneTiltIcon data-icon="inline-start" />}
          Enviar
        </Button>
      </DialogFooter>
    </>
  )
}
