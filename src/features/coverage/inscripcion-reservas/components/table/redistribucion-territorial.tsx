"use no memo"

import { SITUACION_EDAD_UI } from "@/features/coverage/inscripcion-reservas/api/ui-mappings-inscripcion"
import type { SituacionEdad } from "@/features/coverage/inscripcion-reservas/api/types/inscripcion"

import { DetalleRedistribucion } from "@/features/coverage/inscripcion-reservas/components/table/detalle-redistribucion"
import { useState } from "react"
import type { ColumnDef, Table as TanstackTable } from "@tanstack/react-table"
import { toast } from "sonner"

import { DataTable, DataTableViewOptions } from "@/components/data-table"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { ArrowLeftIcon, EyeIcon, MapPinIcon } from "@/components/ui/icons"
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
  AccionFila as Accion,
  BotonExportar,
  Buscador,
  Cargando,
  exportarCsv,
  FIJA,
  Ficha,
  km,
  nombre,
  num,
  siNo,
  useBusquedaTerritorial,
  wrap,
} from "@/features/coverage/inscripcion-reservas/components/table/territorial-comunes"
import {
  UbicadoDetalle,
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

// --- Sección ----------------------------------------------------------------------

/** Redistribución (3.10): aspirantes sin cupo en sus opciones y los ya ubicados que aún no tienen grupo. */
export function RedistribucionSeccion() {
  const { terrRed, terrId } = coberturaInscritosRoute.useSearch()
  const navigate = coberturaInscritosRoute.useNavigate()
  const ir = (search: { terrRed?: "ubicados"; terrId?: number }) =>
    navigate({
      search: (prev) => ({
        ...prev,
        terrRed: search.terrRed,
        terrId: search.terrId,
        terrQ: undefined,
        page: 0,
      }),
    })

  if (terrId)
    return terrRed === "ubicados" ? (
      <UbicadoDetalle id={terrId} volver={() => ir({ terrRed })} />
    ) : (
      <RedistribucionDetalle id={terrId} volver={() => ir({})} />
    )

  return (
    <div className="grid min-w-0 grid-cols-1 gap-4">
      <Tabs
        className="px-(--screen-spacing)"
        value={terrRed ?? "redistribucion"}
        onValueChange={(v) => ir({ terrRed: v === "ubicados" ? "ubicados" : undefined })}
      >
        <TabsList>
          <TabsTrigger value="redistribucion">En redistribución</TabsTrigger>
          <TabsTrigger value="ubicados">Ubicados sin grupo</TabsTrigger>
        </TabsList>
      </Tabs>
      {terrRed === "ubicados" ? (
        <UbicadosLista ver={(id) => ir({ terrRed: "ubicados", terrId: id })} />
      ) : (
        <EnRedistribucionLista ver={(id) => ir({ terrId: id })} />
      )}
    </div>
  )
}

// --- En redistribución ------------------------------------------------------------

function EnRedistribucionLista({ ver }: { ver: (id: number) => void }) {
  const { texto, setTexto, q } = useBusquedaTerritorial()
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
  // Filtros del informe (3.5): grado y modalidad, jornada pedida, situación de edad y establecimiento de origen.
  const filtros = {
    q,
    area: filtro("area"),
    codigoGrado: filtro("grado"),
    modalidadId: pk("modalidad"),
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
      meta: { label: "Distancia (km)" },
      cell: ({ row }) => <span className={num}>{km(row.original.distanciaKm)}</span>,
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
      header: () => <span className={wrap}>Dentro del área de influencia</span>,
      meta: { label: "Dentro del área de influencia" },
      cell: ({ row }) => siNo(row.original.dentroAreaInfluencia),
    },
    {
      id: "establecimiento",
      accessorFn: () => null,
      header: () => (
        <TituloConAyuda
          titulo="Establecimiento de la sede cercana"
          ayuda="Destino probable: el establecimiento de la sede cercana con cupo, donde se ubicaría al aspirante."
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
      header: () => <span className={wrap}>Días en redistribución</span>,
      meta: { label: "Días en redistribución" },
      cell: ({ row }) => <span className={num}>{row.original.diasEnRedistribucion}</span>,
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
      size: 2 * 32 + 4 + 16,
      header: () => <span className="sr-only">Acciones</span>,
      cell: ({ row }) => (
        <>
          <Accion
            etiqueta={`Ver — ${row.original.aspirante}`}
            icono={<EyeIcon />}
            onClick={() => ver(row.original.id)}
          />
          <Accion
            etiqueta={`Ubicar estudiante — ${row.original.aspirante}`}
            icono={<MapPinIcon />}
            onClick={() => setVarios([row.original])}
          />
        </>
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
    // RED.1: por defecto solo aspirante, grado y modalidad, sede cercana y área de influencia.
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

  return (
    <>
      <div className="flex flex-wrap items-start gap-2 px-(--screen-spacing)">
        <div className="w-full max-w-md">
          <Buscador
            id="territorial-redistribucion-search"
            texto={texto}
            onTexto={setTexto}
            valores={valores}
            onValores={(x) => {
              setValores(x)
              paginado.pagination.goToPage(0)
            }}
            filtros={[
              { clave: "grado", etiqueta: "Grado", opciones: grados },
              { clave: "modalidad", etiqueta: "Modalidad", opciones: modalidades },
              { clave: "jornada", etiqueta: "Jornada pedida", opciones: jornadas },
              { clave: "edad", etiqueta: "Situación de edad", opciones: edades },
              {
                clave: "establecimiento",
                etiqueta: "Establecimiento de origen",
                opciones: (contexto?.establecimientos ?? []).map((e): [string, string] => [String(e.id), e.nombre]),
              },
              {
                clave: "area",
                etiqueta: "Dentro del área de influencia",
                opciones: [
                  ["S", "Sí"],
                  ["N", "No"],
                ],
              },
            ]}
          />
        </div>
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

function RedistribucionDetalle({ id, volver }: { id: number; volver: () => void }) {
  const { data, isPending } = useRedistribucionQuery({ id })
  const [ubicar, setUbicar] = useState<EnRedistribucion | null>(null)
  const r = data?.filas.find((x) => x.id === id)
  if (isPending) return <Cargando volver={volver} />
  if (!r)
    return (
      <Cargando
        volver={volver}
        error="La inscripción ya no está en redistribución: quizá ya se ubicó."
      />
    )
  return (
    <div className="grid min-w-0 grid-cols-1 gap-4 px-(--screen-spacing)">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <Button variant="outline" color="neutral" onClick={volver}>
            <ArrowLeftIcon data-icon="inline-start" />
            Volver
          </Button>
          <span className="text-sm font-medium">Inscripción {nombre(r)}</span>
        </div>
        <Button onClick={() => setUbicar(r)}>
          <MapPinIcon data-icon="inline-start" />
          Ubicar estudiante
        </Button>
      </div>
      <Ficha
        datos={[
          ["Número de inscripción", r.numero],
          ["Aspirante", r.aspirante],
          ["Grado y modalidad", `${r.grado} · ${r.modalidad}`],
          ["Jornada pedida", r.jornada],
          [
            "Situación de edad",
            (SITUACION_EDAD_UI[r.situacionEdad as SituacionEdad] ?? SITUACION_EDAD_UI.SIN_CALCULAR)
              .label,
          ],
          ["Establecimiento de origen", r.establecimientoOrigen],
          ["Dentro del área de influencia", siNo(r.dentroAreaInfluencia)],
          ["Distancia (km)", km(r.distanciaKm)],
          ["Sede más cercana con cupo", r.sedeCercana ?? "—"],
          ["Días en redistribución", r.diasEnRedistribucion],
          ["Estado", "En redistribución"],
        ]}
      />
      <DetalleRedistribucion inscripcionId={r.id} />
      <UbicarDialog
        inscripciones={ubicar ? [ubicar] : []}
        onOpenChange={(o) => !o && setUbicar(null)}
        onUbicado={volver}
      />
    </div>
  )
}
