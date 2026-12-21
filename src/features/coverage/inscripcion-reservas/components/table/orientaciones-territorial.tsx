"use no memo"

import { useState } from "react"
import type { ColumnDef } from "@tanstack/react-table"
import { useStore } from "@tanstack/react-form"
import { toast } from "sonner"
import { z } from "zod"

import { DataTable, DataTableColumnHeader, DataTableViewOptions } from "@/components/data-table"
import { SearchQueryBar } from "@/components/search/search-query-bar"
import { optionTerm, type QuerySyntax } from "@/components/search/query-syntax"
import { useQuerySearch } from "@/components/search/use-query-search"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { AccionesFila, anchoAccionesFila } from "@/components/acciones-fila"
import { ConfirmDiscardDialog } from "@/components/confirm-discard-dialog"
import { FichaDatos } from "@/components/ficha-datos"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldLabel } from "@/components/ui/field"
import { ControlPointIcon, EyeIcon, InfoIcon, PaperPlaneTiltIcon, InboxIcon, XIcon } from "@/components/ui/icons"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { useDataTable } from "@/hooks/use-data-table"
import { useTablePagination } from "@/hooks/use-table-pagination"
import { Paginas, usePaginado } from "./paginado-territorial"
import { getErrorMessage } from "@/lib/api-client"
import { useAppForm } from "@/lib/forms"
import { coberturaInscritosRoute } from "@/router"

import { MatriculaSelectField } from "@/features/coverage/matricula/components/forms/form-create-matricula"
import { useOrientar } from "@/features/coverage/inscripcion-reservas/api/mutations/territorial"
import {
  useContextoTerritorialQuery,
  useOrientacionesQuery,
  useTemasOrientacionQuery,
} from "@/features/coverage/inscripcion-reservas/api/query/use-territorial-query"
import type {
  EstadoOrientacion,
  MotivoOrientacion,
  Orientacion,
} from "@/features/coverage/inscripcion-reservas/api/types/territorial"
import { fecha } from "@/features/coverage/inscripcion-reservas/components/table/territorial-comunes"

const wrap = "whitespace-normal [overflow-wrap:anywhere]"
type Filtros = { q: string; establecimiento: string; tema: string; estado: string }
const SIN_FILTROS: Filtros = { q: "", establecimiento: "", tema: "", estado: "" }
const ESTADO: Record<EstadoOrientacion, { label: string; color: "info" | "success" }> = {
  ENVIADA: { label: "Enviada", color: "info" },
  ATENDIDA: { label: "Atendida", color: "success" },
}
const ESTADOS = Object.entries(ESTADO).map(([value, e]) => ({ value, label: e.label }))
const ALERTA: Record<MotivoOrientacion, string> = {
  continuidad: "Falta de continuidad",
  traslados: "Traslados pendientes",
}
// En la lista va solo el nombre; el rol se ve en el detalle.
const sinRol = (enviadaPor: string) => enviadaPor.replace(/\s*\(.*\)$/, "")

function EstadoBadge({ estado }: { estado: EstadoOrientacion }) {
  return (
    <Badge variant="soft" color={ESTADO[estado].color} className="text-xs font-medium tracking-normal">
      {ESTADO[estado].label}
    </Badge>
  )
}

const ordenable = (label: string): Pick<ColumnDef<Orientacion>, "header" | "meta"> => ({
  header: ({ column }) => <DataTableColumnHeader column={column} title={label} />,
  meta: { label },
})

/** Orientaciones (C.3.ET.ORI.1): lo enviado a los establecimientos, su estado y la respuesta. */
export function OrientacionesSeccion() {
  const search = coberturaInscritosRoute.useSearch()
  const navigate = coberturaInscritosRoute.useNavigate()
  // Ver detalle (`?terrId=`) y Nueva orientación (`?nueva`) son modales sobre la lista.
  const ir = (cambios: { terrId?: number; nueva?: boolean }) =>
    navigate({ search: (prev) => ({ ...prev, terrId: undefined, nueva: undefined, ...cambios }) })
  const ver = (id: number) => ir({ terrId: id })
  const { data = [], isPending, isError, error, refetch } = useOrientacionesQuery()
  const { data: temas = [] } = useTemasOrientacionQuery()
  const [filtros, setFiltros] = useState(SIN_FILTROS)
  const [abierto, setAbierto] = useState(false)
  const [borrador, setBorrador] = useState(SIN_FILTROS)
  const { establecimiento, tema, estado } = filtros
  const nFiltros = [establecimiento, tema, estado].filter(Boolean).length
  // Establecimientos con orientaciones, sin repetir, por nombre.
  const establecimientos = [...new Map(data.map((o) => [String(o.establecimientoId), o.establecimiento])).entries()]
    .sort((a, b) => a[1].localeCompare(b[1]))
    .map(([value, label]) => ({ value, label }))
  const opcionesTema = temas.map((t) => ({ value: t.label, label: t.label }))

  const syntax: QuerySyntax<Filtros> = {
    empty: SIN_FILTROS,
    freeText: { key: "texto", field: "q" },
    terms: [
      optionTerm("establecimiento", "establecimiento", establecimientos),
      optionTerm("tema", "tema", opcionesTema),
      optionTerm("estado", "estado", ESTADOS),
    ],
  }
  const busqueda = useQuerySearch({ syntax, filters: filtros, applyFilters: setFiltros })
  const q = filtros.q.trim().toLowerCase()

  const filas = data.filter(
    (o) =>
      (!q || [o.establecimiento, o.tema, o.orientacion, o.enviadaPor].some((t) => t.toLowerCase().includes(q))) &&
      (!establecimiento || String(o.establecimientoId) === establecimiento) &&
      (!tema || o.tema === tema) &&
      (!estado || o.estado === estado),
  )

  const columns: ColumnDef<Orientacion>[] = [
    {
      id: "establecimiento",
      accessorFn: (o) => o.establecimiento,
      ...ordenable("Establecimiento"),
      cell: ({ row }) => <span className={wrap}>{row.original.establecimiento}</span>,
    },
    { id: "tema", accessorFn: (o) => o.tema, ...ordenable("Tema"), cell: ({ row }) => row.original.tema },
    {
      id: "orientacion",
      accessorFn: (o) => o.orientacion,
      ...ordenable("Orientación"),
      cell: ({ row }) => <span className={`block ${wrap}`}>{row.original.orientacion}</span>,
    },
    {
      id: "estado",
      accessorFn: (o) => ESTADO[o.estado].label,
      ...ordenable("Estado"),
      cell: ({ row }) => <EstadoBadge estado={row.original.estado} />,
    },
    {
      id: "enviadaPor",
      accessorFn: (o) => sinRol(o.enviadaPor),
      ...ordenable("Enviada por"),
      cell: ({ row }) => <span className={wrap}>{sinRol(row.original.enviadaPor)}</span>,
    },
    {
      id: "envio",
      accessorFn: (o) => o.fechaEnvio,
      ...ordenable("Envío"),
      cell: ({ row }) => <span className="tabular-nums">{fecha(row.original.fechaEnvio)}</span>,
    },
    {
      id: "atencion",
      accessorFn: (o) => o.fechaAtencion ?? "",
      ...ordenable("Atención"),
      cell: ({ row }) => <span className="tabular-nums">{fecha(row.original.fechaAtencion)}</span>,
    },
    {
      id: "actions",
      enableHiding: false,
      enableSorting: false,
      size: anchoAccionesFila(1),
      header: () => <span className="sr-only">Acciones</span>,
      cell: ({ row }) => (
        <AccionesFila
          etiqueta={`Acciones de la orientación a ${row.original.establecimiento}`}
          acciones={[{ id: "ver", label: "Ver detalle", icon: <EyeIcon />, onSelect: () => ver(row.original.id) }]}
        />
      ),
    },
  ]

  // La lista llega completa: el orden y la página se hacen aquí.
  const orden = useTablePagination().sorting[0]
  const columnaOrden = columns.find((c) => c.id === orden?.id) as
    | { accessorFn: (o: Orientacion) => string }
    | undefined
  const ordenadas = orden && columnaOrden?.accessorFn
    ? [...filas].sort(
        (a, b) => columnaOrden.accessorFn(a).localeCompare(columnaOrden.accessorFn(b)) * (orden.desc ? -1 : 1),
      )
    : filas
  const paginado = usePaginado(ordenadas)
  const { table } = useDataTable({
    ...paginado.pagination,
    columns,
    data: paginado.pagina,
    pageCount: paginado.pageCount,
    getRowId: (r) => String(r.id),
    columnVisibilityStorageKey: "territorial-orientaciones-column-visibility",
  })

  return (
    <div className="grid min-w-0 grid-cols-1 gap-4">
      <div className="flex flex-wrap items-end gap-2">
        <div className="w-full max-w-md">
          <SearchQueryBar
            id="territorial-orientaciones-search"
            placeholder="Buscar por texto"
            value={busqueda.search}
            onValueChange={busqueda.setSearch}
            onClearAll={() => {
              busqueda.setSearch("")
              setFiltros(SIN_FILTROS)
              setAbierto(false)
            }}
            onClearFilters={() => setBorrador(SIN_FILTROS)}
            activeFilterCount={nFiltros + (q ? 1 : 0)}
            badgeCount={nFiltros}
            open={abierto}
            onOpenChange={(o) => {
              if (o) setBorrador({ ...filtros, q: busqueda.freeText })
              setAbierto(o)
            }}
            onApply={() => {
              setFiltros(borrador)
              setAbierto(false)
            }}
          >
            <div className="grid grid-cols-1 gap-4 px-4 sm:grid-cols-2">
              <Field orientation="vertical" variant="outlined" className="sm:col-span-2">
                <FieldLabel htmlFor="filtro-orientaciones-contiene">Contiene las palabras</FieldLabel>
                <Input
                  id="filtro-orientaciones-contiene"
                  placeholder="Buscar"
                  value={borrador.q}
                  onChange={(e) => setBorrador((b) => ({ ...b, q: e.target.value }))}
                />
              </Field>
              <MatriculaSelectField
                id="filtro-orientaciones-establecimiento"
                label="Establecimiento"
                placeholder="Todos"
                value={borrador.establecimiento}
                options={establecimientos.map((e) => e.value)}
                labelFor={(v) => establecimientos.find((e) => e.value === v)?.label ?? v}
                onChange={(v) => setBorrador((b) => ({ ...b, establecimiento: v }))}
              />
              <MatriculaSelectField
                id="filtro-orientaciones-tema"
                label="Tema"
                placeholder="Todos"
                value={borrador.tema}
                options={opcionesTema.map((t) => t.value)}
                onChange={(v) => setBorrador((b) => ({ ...b, tema: v }))}
              />
              <MatriculaSelectField
                id="filtro-orientaciones-estado"
                label="Estado"
                placeholder="Todos"
                value={borrador.estado}
                options={ESTADOS.map((e) => e.value)}
                labelFor={(v) => ESTADO[v as EstadoOrientacion].label}
                onChange={(v) => setBorrador((b) => ({ ...b, estado: v }))}
              />
            </div>
          </SearchQueryBar>
        </div>
        <Button className="ml-auto" onClick={() => ir({ nueva: true })}>
          <ControlPointIcon data-icon="inline-start" />
          Nueva orientación
        </Button>
      </div>
      <DataTable
        table={table}
        isPending={isPending}
        isError={isError}
        onRetry={refetch}
        emptyMessage={q || nFiltros ? "Ninguna orientación coincide con la búsqueda." : "Aún no hay orientaciones."}
        errorMessage={error ? getErrorMessage(error) : undefined}
      />
      <Paginas p={paginado} viewOptions={<DataTableViewOptions table={table} />} />
      {search.nueva && <NuevaOrientacionDialog onCerrar={() => ir({})} />}
      {search.terrId != null && <OrientacionDialog id={search.terrId} onCerrar={() => ir({})} />}
    </div>
  )
}

const nuevaSchema = z.object({
  establecimientoId: z.number().int().positive("El establecimiento es obligatorio."),
  temaId: z.number().int().positive("El tema es obligatorio."),
  orientacion: z
    .string()
    .trim()
    .min(10, "La orientación debe tener entre 10 y 1000 caracteres.")
    .max(1000, "La orientación debe tener entre 10 y 1000 caracteres."),
})

const VACIA = { establecimientoId: 0, temaId: 0, orientacion: "" }
const FORM_NUEVA = "nueva-orientacion-form"

/** Nueva orientación (C.3.ET.ORI.3): modal sobre la lista (`?nueva`). */
function NuevaOrientacionDialog({ onCerrar }: { onCerrar: () => void }) {
  const { data: contexto } = useContextoTerritorialQuery()
  const orientar = useOrientar()
  const { data: temas = [] } = useTemasOrientacionQuery()
  const [descartando, setDescartando] = useState(false)
  const establecimientos = contexto?.establecimientos ?? []
  const form = useAppForm({
    defaultValues: VACIA,
    validators: { onSubmit: nuevaSchema },
    onSubmit: ({ value }) =>
      orientar.mutateAsync(
        { ...value, orientacion: value.orientacion.trim(), motivo: null },
        {
          onSuccess: () => {
            const ee = establecimientos.find((e) => e.id === value.establecimientoId)
            toast.success(`Se envió la orientación a ${ee?.nombre ?? "el establecimiento"}.`)
            onCerrar()
          },
        },
      ),
  })
  const valores = useStore(form.store, (s) => s.values)
  const sucio = JSON.stringify(valores) !== JSON.stringify(VACIA)
  const cerrar = () => {
    if (orientar.isPending) return
    if (sucio) setDescartando(true)
    else onCerrar()
  }

  return (
    // La X, Escape y el fondo pasan por `cerrar`: con cambios se confirma antes de perderlos.
    <Dialog open onOpenChange={(o) => !o && cerrar()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Nueva orientación</DialogTitle>
          <DialogDescription className="sr-only">Envía una orientación a un establecimiento.</DialogDescription>
        </DialogHeader>
        <form
          id={FORM_NUEVA}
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
                  options={establecimientos.map((e) => ({ value: e.id, label: e.nombre }))}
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
                placeholder="Escriba la orientación para el establecimiento"
              />
            )}
          </form.AppField>
          <Alert role="status">
            <InfoIcon aria-hidden />
            <AlertDescription>No incluya datos sensibles de estudiantes.</AlertDescription>
          </Alert>
        </form>
        <DialogFooter className="sm:items-center">
          <p className="text-xs text-muted-foreground sm:mr-auto">Los campos marcados con * son obligatorios</p>
          <Button
            type="button"
            variant="outline"
            color="neutral"
            disabled={orientar.isPending}
            onClick={sucio ? () => form.reset() : onCerrar}
          >
            <XIcon data-icon="inline-start" />
            {sucio ? "Cancelar" : "Cerrar"}
          </Button>
          <Button type="submit" form={FORM_NUEVA} disabled={!sucio || orientar.isPending}>
            {orientar.isPending ? (
              <Spinner data-icon="inline-start" />
            ) : (
              <PaperPlaneTiltIcon data-icon="inline-start" />
            )}
            Enviar
          </Button>
        </DialogFooter>
        <ConfirmDiscardDialog open={descartando} onOpenChange={setDescartando} onConfirm={onCerrar} />
      </DialogContent>
    </Dialog>
  )
}

/** Ver detalle de una orientación (C.3.ET.ORI.5a): modal sobre la lista (`?terrId=`). */
function OrientacionDialog({ id, onCerrar }: { id: number; onCerrar: () => void }) {
  const { data, isPending } = useOrientacionesQuery()
  const o = data?.find((x) => x.id === id)
  return (
    <Dialog open onOpenChange={(abierto) => !abierto && onCerrar()}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="flex flex-wrap items-center gap-2">
            {o ? `${o.establecimiento} · ${o.tema}` : "Orientación"}
            {o && <EstadoBadge estado={o.estado} />}
          </DialogTitle>
          <DialogDescription className="sr-only">Detalle de la orientación.</DialogDescription>
        </DialogHeader>
        {isPending ? (
          <Skeleton className="h-48 w-full" />
        ) : !o ? (
          <p className="py-10 text-center text-sm text-red">No se encontró la orientación.</p>
        ) : (
          <div className="grid gap-4">
            <FichaDatos
              datos={[
                { etiqueta: "Establecimiento", valor: o.establecimiento },
                { etiqueta: "Tema", valor: o.tema },
                { etiqueta: "Enviada por", valor: o.enviadaPor },
                { etiqueta: "Fecha de envío", valor: fecha(o.fechaEnvio) },
                { etiqueta: "Estado", valor: ESTADO[o.estado].label },
                { etiqueta: "Fecha de atención", valor: fecha(o.fechaAtencion) },
                { etiqueta: "Alerta vinculada", valor: o.alerta ? ALERTA[o.alerta] : "—", ancho: true },
              ]}
            />
            <section className="grid gap-2">
              <h3 className="text-base font-semibold">Orientación</h3>
              <p className="text-sm whitespace-pre-line [overflow-wrap:anywhere]">{o.orientacion}</p>
            </section>
            <section className="grid gap-2">
              <h3 className="text-base font-semibold">Respuesta del establecimiento</h3>
              {o.respuesta ? (
                <>
                  <p className="text-sm text-muted-foreground">
                    {[o.respondidaPor, o.fechaAtencion && fecha(o.fechaAtencion)].filter(Boolean).join(" · ")}
                  </p>
                  <p className="text-sm whitespace-pre-line [overflow-wrap:anywhere]">{o.respuesta}</p>
                </>
              ) : (
                <p className="flex items-center gap-2 text-sm text-muted-foreground">
                  <InboxIcon className="size-5 shrink-0" aria-hidden />
                  El establecimiento aún no ha respondido.
                </p>
              )}
            </section>
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" color="neutral" onClick={onCerrar}>
            <XIcon data-icon="inline-start" />
            Cerrar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
