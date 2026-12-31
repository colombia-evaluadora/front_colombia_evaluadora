"use no memo"

import { SITUACION_EDAD_UI } from "@/features/coverage/inscripcion-reservas/api/ui-mappings-inscripcion"
import type { SituacionEdad } from "@/features/coverage/inscripcion-reservas/api/types/inscripcion"

import { DetalleRedistribucion } from "@/features/coverage/inscripcion-reservas/components/table/detalle-redistribucion"
import { useState } from "react"
import type { ColumnDef, Table as TanstackTable } from "@tanstack/react-table"
import { toast } from "sonner"

import { AccionesFila, anchoAccionesFila } from "@/components/acciones-fila"
import { DataTable, DataTableViewOptions } from "@/components/data-table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { EyeIcon, MapPinIcon, XIcon } from "@/components/ui/icons"
import { Skeleton } from "@/components/ui/skeleton"
import { Buscador, type FiltroBuscador } from "@/features/coverage/matricula-complementaria/components/buscador"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useDataTable } from "@/hooks/use-data-table"
import { Paginas, usePaginadoServidor } from "./paginado-territorial"
import { getErrorMessage } from "@/lib/api-client"
import { cn } from "@/lib/utils"
import { TituloConAyuda } from "@/components/titulo-con-ayuda"
import { coberturaInscritosRoute } from "@/router"

import {
  fetchRedistribucion,
  useContextoTerritorialQuery,
  useListaFiltroQuery,
  useRedistribucionQuery,
} from "@/features/coverage/inscripcion-reservas/api/query/use-territorial-query"
import type { EnRedistribucion } from "@/features/coverage/inscripcion-reservas/api/types/territorial"
import { UbicarDialog } from "@/features/coverage/inscripcion-reservas/components/dialogs/dialog-ubicar"
import {
  BotonExportar,
  exportarCsv,
  FIJA,
  km,
  nombre,
  siNo,
  wrap,
} from "@/features/coverage/inscripcion-reservas/components/table/territorial-comunes"
import {
  UbicadoDialog,
  UbicadosLista,
} from "@/features/coverage/inscripcion-reservas/components/table/ubicados-territorial"

/**
 * Casillas de selección. Con `compatible`, al marcar la primera fila se bloquean
 * las que no lo son (Ubicar por lote: mismo grado y modalidad), y "toda la
 * página" marca solo las compatibles con la primera.
 */
function seleccionColumna<T extends { numero: string; aspirante: string }>(
  compatible?: (a: T, b: T) => boolean,
  // El primer marcado de TODAS las páginas: getSelectedRowModel solo ve la actual.
  primerMarcado?: () => T | undefined,
): ColumnDef<T> {
  const ancla = (table: TanstackTable<T>) =>
    primerMarcado ? primerMarcado() : table.getSelectedRowModel().rows[0]?.original
  const permitida = (table: TanstackTable<T>, fila: T) => {
    const a = ancla(table)
    return !compatible || !a || compatible(a, fila)
  }
  return {
    id: "select",
    header: ({ table }) => {
      const filas = table.getRowModel().rows
      const a = ancla(table) ?? filas[0]?.original
      const marcables = filas.filter((r) => !compatible || !a || compatible(a, r.original))
      const todas = marcables.length > 0 && marcables.every((r) => r.getIsSelected())
      return (
        <Checkbox
          aria-label="Seleccionar página"
          checked={todas}
          indeterminate={!todas && marcables.some((r) => r.getIsSelected())}
          onCheckedChange={(v) => marcables.forEach((r) => r.toggleSelected(!!v))}
        />
      )
    },
    cell: ({ row, table }) => {
      const ok = row.getIsSelected() || permitida(table, row.original)
      return (
        <Checkbox
          aria-label={`Seleccionar ${row.original.aspirante}`}
          checked={row.getIsSelected()}
          disabled={!ok}
          title={ok ? undefined : "Solo estudiantes del mismo grado y modalidad"}
          onCheckedChange={(v) => row.toggleSelected(!!v)}
        />
      )
    },
    enableSorting: false,
    enableHiding: false,
    size: 40,
    meta: { className: cn(FIJA, "left-0 w-10 min-w-10") },
  }
}

/** Ubicar por lote: todos del mismo grado y modalidad. */
const mismoGrado = (a: EnRedistribucion, b: EnRedistribucion) =>
  a.grado === b.grado && a.modalidad === b.modalidad

const SEP = "|"
const centrada = "text-center tabular-nums"

// --- Sección ----------------------------------------------------------------------

/** Redistribución (3.10): aspirantes sin cupo en sus opciones y los ya ubicados que aún no tienen grupo. */
export function RedistribucionSeccion() {
  const { terrRed, terrId } = coberturaInscritosRoute.useSearch()
  const navigate = coberturaInscritosRoute.useNavigate()
  const cambiarPestana = (pestana: "ubicados" | undefined) =>
    navigate({
      search: (prev) => ({ ...prev, terrRed: pestana, terrId: undefined, terrQ: undefined, page: 0 }),
    })
  // Ver detalle: modal sobre la lista, abierto por `?terrId=`.
  const ver = (id?: number) => navigate({ search: (prev) => ({ ...prev, terrId: id }) })
  const cerrar = () => ver(undefined)

  return (
    <div className="grid min-w-0 grid-cols-1 gap-4">
      <Tabs
        value={terrRed ?? "redistribucion"}
        onValueChange={(v) => cambiarPestana(v === "ubicados" ? "ubicados" : undefined)}
      >
        <TabsList>
          <TabsTrigger value="redistribucion">En redistribución</TabsTrigger>
          <TabsTrigger value="ubicados">Ubicados sin grupo</TabsTrigger>
        </TabsList>
      </Tabs>
      {terrRed === "ubicados" ? <UbicadosLista ver={ver} /> : <EnRedistribucionLista ver={ver} />}
      {terrId != null &&
        (terrRed === "ubicados" ? (
          <UbicadoDialog id={terrId} onCerrar={cerrar} />
        ) : (
          <RedistribucionDialog id={terrId} onCerrar={cerrar} />
        ))}
    </div>
  )
}

// --- En redistribución ------------------------------------------------------------

function EnRedistribucionLista({ ver }: { ver: (id: number) => void }) {
  const { terrQ } = coberturaInscritosRoute.useSearch()
  const navigate = coberturaInscritosRoute.useNavigate()
  const texto = terrQ ?? ""
  const q = texto.trim().toLowerCase()
  const [valores, setValores] = useState<Record<string, string>>({})
  const filtro = (k: string) => valores[k] || undefined
  const pk = (k: string) => (valores[k] ? Number(valores[k]) : undefined)
  const { data: contexto } = useContextoTerritorialQuery()
  const { data: grados = [] } = useListaFiltroQuery("GRADOS", "codigo")
  const { data: modalidades = [] } = useListaFiltroQuery("MODALIDAD_MATRICULA", "pk")
  const { data: jornadas = [] } = useListaFiltroQuery("JORNADA", "pk")
  const { data: edades = [] } = useListaFiltroQuery("SITUACION_EDAD", "codigo")
  const [varios, setVarios] = useState<EnRedistribucion[]>([])
  // La búsqueda, el filtro y la página van al back: solo llega la página.
  const paginado = usePaginadoServidor(0)
  // «Grado · modalidad» es un solo filtro (RED.1b): su valor junta código de grado y pk de modalidad.
  const [codigoGrado, modalidadPk] = (valores.gradoModalidad ?? "").split(SEP)
  const filtros = {
    q,
    area: filtro("area"),
    codigoGrado: codigoGrado || undefined,
    modalidadId: modalidadPk ? Number(modalidadPk) : undefined,
    jornadaId: pk("jornada"),
    establecimientoId: pk("establecimiento"),
    situacionEdad: filtro("edad"),
  }
  const { data, isPending, isError, error, refetch } = useRedistribucionQuery({
    ...filtros,
    pageIndex: paginado.pagination.pageIndex,
    pageSize: paginado.pagination.pageSize,
  })
  const filas = data?.filas ?? []
  const total = data?.total ?? 0

  // `sedeCercana` llega como "Establecimiento · Sede" (o null si ninguna tiene cupo).
  const cercana = (r: EnRedistribucion) => {
    const [establecimiento, ...sede] = (r.sedeCercana ?? "").split(" · ")
    return { establecimiento: establecimiento || "—", sede: sede.join(" · ") || "—" }
  }

  // Columnas que se exportan, por id de columna de la tabla: el aspirante sale en dos (número y nombre).
  const EXPORTABLES: Record<string, [string, (r: EnRedistribucion) => string | number][]> = {
    aspirante: [
      ["Inscripción", (r) => r.numero],
      ["Aspirante", (r) => r.aspirante],
    ],
    grado: [["Grado y modalidad", (r) => `${r.grado} · ${r.modalidad}`]],
    jornada: [["Jornada pedida", (r) => r.jornada]],
    distancia: [["Distancia (km)", (r) => km(r.distanciaKm)]],
    cercana: [["Sede cercana con cupo", (r) => cercana(r).sede]],
    area: [["Dentro del área de influencia", (r) => siNo(r.dentroAreaInfluencia)]],
    establecimiento: [["Establecimiento de la sede cercana", (r) => cercana(r).establecimiento]],
    origen: [["Establecimiento de origen", (r) => r.establecimientoOrigen]],
    dias: [["Días en redistribución", (r) => r.diasEnRedistribucion]],
    situacion: [
      [
        "Situación de edad",
        (r) => (SITUACION_EDAD_UI[r.situacionEdad as SituacionEdad] ?? SITUACION_EDAD_UI.SIN_CALCULAR).label,
      ],
    ],
  }

  const columns: ColumnDef<EnRedistribucion>[] = [
    seleccionColumna<EnRedistribucion>(mismoGrado, () => marcados[0]),
    {
      id: "aspirante",
      accessorFn: () => null,
      header: "Inscripción y aspirante",
      meta: { label: "Inscripción y aspirante", className: cn(FIJA, "left-10") },
      cell: ({ row }) => (
        <div>
          <div className={cn(wrap, "font-medium")}>{row.original.aspirante}</div>
          <div className="text-xs text-muted-foreground">Insc. {row.original.numero}</div>
        </div>
      ),
    },
    {
      id: "grado",
      accessorFn: () => null,
      header: "Grado y modalidad",
      meta: { label: "Grado y modalidad" },
      cell: ({ row }) => `${row.original.grado} · ${row.original.modalidad}`,
    },
    {
      id: "jornada",
      accessorFn: () => null,
      header: "Jornada pedida",
      meta: { label: "Jornada pedida" },
      cell: ({ row }) => row.original.jornada,
    },
    {
      id: "distancia",
      accessorFn: () => null,
      header: "Distancia (km)",
      meta: { label: "Distancia (km)", className: "text-center" },
      cell: ({ row }) => <div className={centrada}>{km(row.original.distanciaKm)}</div>,
    },
    {
      id: "cercana",
      accessorFn: () => null,
      header: () => (
        <TituloConAyuda
          titulo="Sede cercana con cupo"
          ayuda="Destino probable: la sede con cupo en el grado y la modalidad más cercana a la residencia del aspirante (Regla 51)."
        />
      ),
      meta: { label: "Sede cercana con cupo" },
      cell: ({ row }) => <span className={wrap}>{cercana(row.original).sede}</span>,
    },
    {
      id: "area",
      accessorFn: () => null,
      header: "Dentro del área de influencia",
      meta: { label: "Dentro del área de influencia" },
      cell: ({ row }) => siNo(row.original.dentroAreaInfluencia),
    },
    {
      id: "establecimiento",
      accessorFn: () => null,
      header: () => (
        <TituloConAyuda
          titulo="Establecimiento de la sede cercana"
          ayuda="Destino probable: el establecimiento de la sede más cercana con cupo, donde se ubicaría al aspirante."
        />
      ),
      meta: { label: "Establecimiento de la sede cercana" },
      cell: ({ row }) => <span className={wrap}>{cercana(row.original).establecimiento}</span>,
    },
    {
      id: "origen",
      accessorFn: () => null,
      header: () => (
        <TituloConAyuda
          titulo="Establecimiento de origen"
          ayuda="Origen: el establecimiento donde el aspirante no obtuvo cupo. No es el destino."
        />
      ),
      meta: { label: "Establecimiento de origen" },
      cell: ({ row }) => <span className={wrap}>{row.original.establecimientoOrigen}</span>,
    },
    {
      id: "dias",
      accessorFn: () => null,
      header: "Días en redistribución",
      meta: { label: "Días en redistribución", className: "text-center" },
      cell: ({ row }) => <div className={centrada}>{row.original.diasEnRedistribucion}</div>,
    },
    {
      id: "situacion",
      accessorFn: () => null,
      header: "Situación de edad",
      meta: { label: "Situación de edad" },
      cell: ({ row }) =>
        (SITUACION_EDAD_UI[row.original.situacionEdad as SituacionEdad] ?? SITUACION_EDAD_UI.SIN_CALCULAR).label,
    },
    {
      id: "actions",
      enableHiding: false,
      enableSorting: false,
      size: anchoAccionesFila(2),
      header: () => <span className="sr-only">Acciones</span>,
      cell: ({ row }) => (
        <AccionesFila
          etiqueta={`Acciones de la inscripción ${nombre(row.original)}`}
          acciones={[
            { id: "ver", label: "Ver detalle", icon: <EyeIcon />, onSelect: () => ver(row.original.id) },
            {
              id: "ubicar",
              label: "Ubicar estudiante",
              icon: <MapPinIcon />,
              onSelect: () => setVarios([row.original]),
            },
          ]}
        />
      ),
    },
  ]

  const pageCount = Math.max(1, Math.ceil(total / paginado.pagination.pageSize))
  const { table, selectedRows: marcados } = useDataTable({
    ...paginado.pagination,
    columns,
    data: filas,
    pageCount,
    getRowId: (r) => String(r.id),
    columnVisibilityStorageKey: "territorial-redistribucion-column-visibility",
    // RED.1: las demás quedan en «Columnas visibles».
    initialColumnVisibility: {
      jornada: false,
      distancia: false,
      establecimiento: false,
      origen: false,
      dias: false,
      situacion: false,
    },
  })
  // Los marcados en cualquier página, no solo en la que se ve.
  const elegidos = marcados

  const items = (xs: [string, string][]) => [
    { value: "", label: "Todos" },
    ...xs.map(([value, label]) => ({ value, label })),
  ]
  const filtrosPanel: FiltroBuscador[] = [
    {
      key: "establecimiento",
      label: "Establecimiento",
      items: items((contexto?.establecimientos ?? []).map((e): [string, string] => [String(e.id), e.nombre])),
      value: valores.establecimiento ?? "",
    },
    {
      key: "gradoModalidad",
      label: "Grado · modalidad",
      termino: "grado",
      items: items(
        grados.flatMap(([codigo, grado]) =>
          modalidades.map(([pkModalidad, modalidad]): [string, string] => [
            `${codigo}${SEP}${pkModalidad}`,
            `${grado} · ${modalidad}`,
          ]),
        ),
      ),
      value: valores.gradoModalidad ?? "",
    },
    { key: "jornada", label: "Jornada pedida", termino: "jornada", items: items(jornadas), value: valores.jornada ?? "" },
    { key: "edad", label: "Situación de edad", termino: "edad", items: items(edades), value: valores.edad ?? "" },
    {
      key: "area",
      label: "Dentro del área de influencia",
      termino: "area",
      items: items([
        ["S", "Sí"],
        ["N", "No"],
      ]),
      value: valores.area ?? "",
    },
  ]

  return (
    <>
      <div className="flex flex-wrap items-end gap-2">
        <Buscador
          id="territorial-redistribucion-search"
          placeholder="Número de inscripción o nombre"
          texto={texto}
          filtros={filtrosPanel}
          onBuscar={(nuevos, nuevoTexto) => {
            setValores(nuevos)
            navigate({
              search: (prev) => ({ ...prev, terrQ: nuevoTexto.trim() || undefined, page: 0 }),
              replace: true,
            })
          }}
          onLimpiar={() => {
            setValores({})
            navigate({ search: (prev) => ({ ...prev, terrQ: undefined, page: 0 }), replace: true })
          }}
        />
        <div className="ml-auto flex gap-2">
          <BotonExportar
            disabled={!filas.length}
            onClick={async () => {
              // Exporta todo lo que cumple los filtros, no solo la página, con las columnas visibles y en su orden.
              const todas = (await fetchRedistribucion(filtros)).filas
              const visibles = table
                .getVisibleLeafColumns()
                .flatMap((c) => EXPORTABLES[c.id as keyof typeof EXPORTABLES] ?? [])
              exportarCsv(
                "redistribucion.csv",
                visibles.map(([titulo]) => titulo),
                todas.map((r) => visibles.map(([, valor]) => valor(r))),
              )
            }}
          />
          <Button
            disabled={!elegidos.length}
            onClick={() => {
              // Juntos solo si comparten grado y modalidad: van a la misma opción.
              const [p] = elegidos
              if (elegidos.some((r) => r.grado !== p.grado || r.modalidad !== p.modalidad))
                return toast.error(
                  "Seleccione estudiantes del mismo grado y modalidad para ubicarlos juntos.",
                )
              setVarios(elegidos)
            }}
          >
            <MapPinIcon data-icon="inline-start" />
            Ubicar estudiante(s)
          </Button>
        </div>
      </div>
      {elegidos.length > 0 && (
        <div>
          <div className="flex flex-wrap items-center gap-2 rounded-md bg-primary-22 p-3">
            <span className="mr-2 text-sm font-medium tabular-nums">
              {elegidos.length === 1 ? "1 seleccionado" : `${elegidos.length} seleccionados`} ·{" "}
              {elegidos[0].grado} · {elegidos[0].modalidad}
            </span>
            <Button type="button" variant="ghost" color="primary" size="sm" onClick={() => table.resetRowSelection()}>
              <XIcon data-icon="inline-start" />
              Quitar selección
            </Button>
          </div>
        </div>
      )}
      <DataTable
        table={table}
        // Con alguien marcado, se atenúa quien no se puede sumar al lote.
        isRowMuted={(row) => {
          const ancla = marcados[0]
          return !!ancla && !row.getIsSelected() && !mismoGrado(ancla, row.original)
        }}
        isPending={isPending}
        isError={isError}
        onRetry={refetch}
        emptyMessage={
          q || Object.values(valores).some(Boolean)
            ? "Ninguna inscripción coincide con la búsqueda."
            : "No hay estudiantes en redistribución en los grados y modalidades con cupo de sus establecimientos."
        }
        errorMessage={error ? getErrorMessage(error) : undefined}
      />
      <Paginas
        p={{ ...paginado, pageCount, total }}
        viewOptions={<DataTableViewOptions table={table} />}
      />
      <UbicarDialog
        inscripciones={varios}
        onOpenChange={(o) => !o && setVarios([])}
        onUbicado={() => table.resetRowSelection()}
      />
    </>
  )
}

/** Ver detalle de un aspirante en redistribución: modal sobre la lista (`?terrId=`). */
function RedistribucionDialog({ id, onCerrar }: { id: number; onCerrar: () => void }) {
  const { data, isPending } = useRedistribucionQuery({ id })
  const [ubicar, setUbicar] = useState<EnRedistribucion | null>(null)
  const r = data?.filas.find((x) => x.id === id)
  return (
    <Dialog open onOpenChange={(o) => !o && onCerrar()}>
      <DialogContent className="sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>{r?.aspirante ?? "Aspirante en redistribución"}</DialogTitle>
          <DialogDescription>{r ? `Inscripción ${r.numero}` : "Detalle de la redistribución."}</DialogDescription>
        </DialogHeader>
        {isPending ? (
          <Skeleton className="h-80 w-full" />
        ) : !r ? (
          <p className="py-10 text-center text-sm text-red">
            La inscripción ya no está en redistribución: quizá ya se ubicó.
          </p>
        ) : (
          <DetalleRedistribucion
            inscripcionId={r.id}
            datos={[
              { etiqueta: "Número de inscripción", valor: r.numero },
              { etiqueta: "Aspirante", valor: r.aspirante },
              { etiqueta: "Grado y modalidad", valor: `${r.grado} · ${r.modalidad}` },
              { etiqueta: "Jornada pedida", valor: r.jornada },
              {
                etiqueta: "Situación de edad",
                valor: (SITUACION_EDAD_UI[r.situacionEdad as SituacionEdad] ?? SITUACION_EDAD_UI.SIN_CALCULAR).label,
              },
              { etiqueta: "Establecimiento de origen", valor: r.establecimientoOrigen },
              { etiqueta: "Dentro del área de influencia", valor: siNo(r.dentroAreaInfluencia) },
              { etiqueta: "Distancia (km)", valor: km(r.distanciaKm) },
              { etiqueta: "Sede cercana con cupo", valor: r.sedeCercana },
              { etiqueta: "Días en redistribución", valor: r.diasEnRedistribucion },
              {
                etiqueta: "Estado",
                valor: (
                  <Badge variant="soft" color="warning">
                    En redistribución
                  </Badge>
                ),
              },
            ]}
          />
        )}
        <DialogFooter>
          <Button variant="outline" color="neutral" onClick={onCerrar}>
            <XIcon data-icon="inline-start" />
            Cerrar
          </Button>
          <Button disabled={!r} onClick={() => setUbicar(r ?? null)}>
            <MapPinIcon data-icon="inline-start" />
            Ubicar estudiante
          </Button>
        </DialogFooter>
        <UbicarDialog
          inscripciones={ubicar ? [ubicar] : []}
          onOpenChange={(o) => !o && setUbicar(null)}
          onUbicado={onCerrar}
        />
      </DialogContent>
    </Dialog>
  )
}
