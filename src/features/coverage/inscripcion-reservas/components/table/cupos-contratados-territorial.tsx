"use no memo"

import { useState } from "react"
import { useStore } from "@tanstack/react-form"
import type { ColumnDef } from "@tanstack/react-table"
import { toast } from "sonner"
import { z } from "zod"

import { DataTable, DataTableViewOptions } from "@/components/data-table"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { optionTerm, type QuerySyntax } from "@/components/search/query-syntax"
import { SearchQueryBar } from "@/components/search/search-query-bar"
import { useQuerySearch } from "@/components/search/use-query-search"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { FloppyDiskIcon, PencilIcon, XIcon } from "@/components/ui/icons"
import { Spinner } from "@/components/ui/spinner"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useDataTable } from "@/hooks/use-data-table"
import { Paginas, usePaginadoServidor } from "./paginado-territorial"
import { getErrorMessage } from "@/lib/api-client"
import { useAppForm } from "@/lib/forms"
import { coberturaInscritosRoute } from "@/router"

import { MatriculaSelectField } from "@/features/coverage/matricula/components/forms/form-create-matricula"
import { useGuardarCupoContratado } from "@/features/coverage/inscripcion-reservas/api/mutations/territorial"
import {
  useContextoTerritorialQuery,
  useCuposContratadosQuery,
  useListaFiltroQuery,
} from "@/features/coverage/inscripcion-reservas/api/query/use-territorial-query"
import type { CupoContratadoGrupo } from "@/features/coverage/inscripcion-reservas/api/types/territorial"

const num = "tabular-nums text-center block"
const wrap = "whitespace-normal"
const SIN_FILTROS = { establecimiento: "", sede: "", jornada: "", grado: "" }
type FiltrosCupos = typeof SIN_FILTROS & { texto: string }

type Cifra = "cupo" | "cupoContratado" | "ocupadosContratados" | "retenidos" | "libresContratados"

/** Cupos contratados (3.10): por grupo, cuánto del cupo paga la entidad territorial y cuánto queda libre. */
export function CuposContratadosSeccion() {
  const search = coberturaInscritosRoute.useSearch()
  const navigate = coberturaInscritosRoute.useNavigate()
  const { data: contexto } = useContextoTerritorialQuery()
  // Solo el Administrador territorial modifica el cupo contratado; el Supervisor lo consulta (3.10).
  const puedeModificar = contexto?.puedeGestionarCalendario ?? false
  const oferentes = (contexto?.establecimientos ?? []).filter((e) => e.oferente)
  const [abierto, setAbierto] = useState(false)
  const [filtros, setFiltros] = useState(SIN_FILTROS)
  const [borrador, setBorrador] = useState(SIN_FILTROS)
  const { establecimiento, sede, jornada, grado } = filtros
  const nFiltros = Object.values(filtros).filter(Boolean).length
  const { data: grados = [] } = useListaFiltroQuery("GRADOS", "codigo")
  const { data: jornadas = [] } = useListaFiltroQuery("JORNADA", "pk")
  const [editar, setEditar] = useState<CupoContratadoGrupo | null>(null)
  const texto = search.terrQ ?? ""
  const q = texto.trim().toLowerCase()

  // La búsqueda, el filtro y la página van al back: solo llega la página.
  const paginado = usePaginadoServidor(0)
  const { data, isPending, isError, error, refetch } = useCuposContratadosQuery({
    q,
    establecimientoId: establecimiento ? Number(establecimiento) : undefined,
    sedeId: sede ? Number(sede) : undefined,
    jornadaId: jornada ? Number(jornada) : undefined,
    codigoGrado: grado || undefined,
    pageIndex: paginado.pagination.pageIndex,
    pageSize: paginado.pagination.pageSize,
  })
  const filas = data?.filas ?? []
  const total = data?.total ?? 0
  const sedes = data?.sedes ?? []

  const opcionesEstablecimiento = oferentes.map((e) => ({ value: String(e.id), label: e.nombre }))
  const opcionesSede = sedes.map((s) => ({ value: String(s.id), label: s.nombre }))
  const opcionesJornada = jornadas.map(([value, label]) => ({ value, label }))
  const opcionesGrado = grados.map(([value, label]) => ({ value, label }))
  const syntax: QuerySyntax<FiltrosCupos> = {
    empty: { ...SIN_FILTROS, texto: "" },
    terms: [
      optionTerm("establecimiento", "establecimiento", opcionesEstablecimiento),
      optionTerm("sede", "sede", opcionesSede),
      optionTerm("jornada", "jornada", opcionesJornada),
      optionTerm("grado", "grado", opcionesGrado),
    ],
    freeText: { key: "texto", field: "texto" },
  }
  const aplicar = ({ texto: nuevoTexto, ...nuevos }: FiltrosCupos) => {
    // La sede elegida deja de valer si se cambia el establecimiento.
    setFiltros(nuevos.establecimiento !== establecimiento ? { ...nuevos, sede: "" } : nuevos)
    if (nuevoTexto !== texto) {
      navigate({ search: (prev) => ({ ...prev, terrQ: nuevoTexto || undefined, page: 0 }), replace: true })
    } else {
      paginado.pagination.goToPage(0)
    }
  }
  const barra = useQuerySearch({ syntax, filters: { ...filtros, texto }, applyFilters: aplicar })

  const cifra = (id: Cifra, label: string): ColumnDef<CupoContratadoGrupo> => ({
    id,
    accessorFn: (r) => r[id],
    header: () => <span className={`${wrap} block text-center`}>{label}</span>,
    meta: { label },
    cell: ({ row }) => <span className={num}>{row.original[id]}</span>,
  })
  const textoCol = (id: "establecimiento" | "sede" | "jornada" | "grado" | "grupo", label: string): ColumnDef<CupoContratadoGrupo> => ({
    id,
    accessorFn: (r) => r[id],
    header: label,
    meta: { label },
    cell: ({ row }) => <span className={wrap}>{row.original[id]}</span>,
  })

  const todas: ColumnDef<CupoContratadoGrupo>[] = [
    textoCol("establecimiento", "Establecimiento"),
    textoCol("sede", "Sede"),
    textoCol("jornada", "Jornada"),
    textoCol("grado", "Grado"),
    textoCol("grupo", "Grupo"),
    cifra("cupo", "Cupo"),
    cifra("cupoContratado", "Cupo contratado"),
    cifra("ocupadosContratados", "Ocupados contratados"),
    cifra("retenidos", "Retenidos"),
    cifra("libresContratados", "Libres contratados"),
    {
      id: "actions",
      enableHiding: false,
      size: 32 + 16,
      header: () => <span className="sr-only">Acciones</span>,
      cell: ({ row }) => (
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                variant="ghost"
                color="muted"
                size="icon-sm"
                aria-label={`Modificar cupo contratado de ${row.original.establecimiento} · ${row.original.grupo}`}
                onClick={() => setEditar(row.original)}
              >
                <PencilIcon />
              </Button>
            }
          />
          <TooltipContent>Modificar cupo contratado</TooltipContent>
        </Tooltip>
      ),
    },
  ]
  const columns = puedeModificar ? todas : todas.filter((c) => c.id !== "actions")

  const pageCount = Math.max(1, Math.ceil(total / paginado.pagination.pageSize))
  const { table } = useDataTable({
    ...paginado.pagination,
    columns,
    data: filas,
    pageCount,
    getRowId: (r) => String(r.id),
    columnVisibilityStorageKey: "territorial-cupos-contratados-column-visibility",
  })

  return (
    <div className="grid min-w-0 grid-cols-1 gap-4">
      <div className="flex items-end gap-2 px-(--screen-spacing)">
        <div className="w-full max-w-md">
          <SearchQueryBar
            id="territorial-cupos-search"
            placeholder="Buscar por establecimiento o grupo"
            value={barra.search}
            onValueChange={barra.setSearch}
            onClearAll={() => {
              barra.setSearch("")
              aplicar({ ...SIN_FILTROS, texto: "" })
              setAbierto(false)
            }}
            onClearFilters={() => setBorrador(SIN_FILTROS)}
            activeFilterCount={nFiltros + (texto ? 1 : 0)}
            badgeCount={nFiltros}
            open={abierto}
            onOpenChange={(o) => {
              if (o) setBorrador(filtros)
              setAbierto(o)
            }}
            onApply={() => {
              aplicar({ ...borrador, texto: barra.freeText })
              setAbierto(false)
            }}
          >
            <div className="grid grid-cols-1 gap-4 px-4 sm:grid-cols-2">
              <MatriculaSelectField
                id="filtro-cupos-establecimiento"
                label="Establecimiento"
                placeholder="Todos"
                value={borrador.establecimiento}
                options={opcionesEstablecimiento.map((o) => o.value)}
                labelFor={(v) => opcionesEstablecimiento.find((o) => o.value === v)?.label ?? v}
                onChange={(v) => setBorrador((b) => ({ ...b, establecimiento: v }))}
              />
              <MatriculaSelectField
                id="filtro-cupos-sede"
                label="Sede"
                placeholder="Todas"
                value={borrador.sede}
                options={opcionesSede.map((o) => o.value)}
                labelFor={(v) => opcionesSede.find((o) => o.value === v)?.label ?? v}
                onChange={(v) => setBorrador((b) => ({ ...b, sede: v }))}
              />
              <MatriculaSelectField
                id="filtro-cupos-jornada"
                label="Jornada"
                placeholder="Todas"
                value={borrador.jornada}
                options={opcionesJornada.map((o) => o.value)}
                labelFor={(v) => opcionesJornada.find((o) => o.value === v)?.label ?? v}
                onChange={(v) => setBorrador((b) => ({ ...b, jornada: v }))}
              />
              <MatriculaSelectField
                id="filtro-cupos-grado"
                label="Grado"
                placeholder="Todos"
                value={borrador.grado}
                options={opcionesGrado.map((o) => o.value)}
                labelFor={(v) => opcionesGrado.find((o) => o.value === v)?.label ?? v}
                onChange={(v) => setBorrador((b) => ({ ...b, grado: v }))}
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
          q || nFiltros
            ? "Ningún grupo coincide con la búsqueda."
            : "Aún no hay establecimientos oferentes con grupos."
        }
        errorMessage={error ? getErrorMessage(error) : undefined}
      />
      <Paginas
        p={{ ...paginado, pageCount, total }}
        viewOptions={<DataTableViewOptions table={table} />}
      />
      <CupoContratadoDialog grupo={editar} onOpenChange={(o) => !o && setEditar(null)} />
    </div>
  )
}

/** Modificar el cupo contratado: no baja de lo ya asignado ni pasa de lo que el grupo puede dar. */
function CupoContratadoDialog({
  grupo,
  onOpenChange,
}: {
  grupo: CupoContratadoGrupo | null
  onOpenChange: (open: boolean) => void
}) {
  if (!grupo) return null
  return <CupoContratadoForm key={grupo.id} grupo={grupo} onOpenChange={onOpenChange} />
}

function CupoContratadoForm({
  grupo,
  onOpenChange,
}: {
  grupo: CupoContratadoGrupo
  onOpenChange: (open: boolean) => void
}) {
  const guardar = useGuardarCupoContratado()
  const minimo = grupo.ocupadosContratados + grupo.retenidos
  // El back manda en `propias` lo que el grupo no puede dar: matrículas y reservas propias (Regla 76).
  const propias = grupo.propias ?? 0
  const maximo = Math.max(grupo.cupo - propias, 0)
  const schema = z.object({
    cupoContratado: z
      .number({ error: "El cupo contratado es obligatorio." })
      .int("El cupo contratado es un número entero.")
      .min(
        minimo,
        `El cupo contratado no puede ser menor que los ${minimo} ya asignados (ocupados y retenidos).`,
      )
      .max(
        maximo,
        `El cupo contratado no puede superar ${maximo}: el grupo tiene ${grupo.cupo} cupos y ${propias} reservas o matrículas propias.`,
      ),
  })
  const form = useAppForm({
    defaultValues: { cupoContratado: grupo.cupoContratado },
    validators: { onSubmit: schema },
    onSubmit: ({ value }) =>
      guardar.mutateAsync(
        { grupoId: grupo.id, cupoContratado: value.cupoContratado },
        {
          onSuccess: () => {
            toast.success(
              `Se guardó el cupo contratado de ${grupo.establecimiento} · ${grupo.grupo}.`,
            )
            onOpenChange(false)
          },
        },
      ),
  })
  const sucio = useStore(form.store, (s) => s.values.cupoContratado !== grupo.cupoContratado)

  return (
    <Dialog open onOpenChange={(o) => !guardar.isPending && onOpenChange(o)}>
      <DialogContent showCloseButton={false} className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Cupo contratado — {grupo.grupo}</DialogTitle>
          <DialogDescription className="sr-only">
            {grupo.establecimiento} · {grupo.sede} · {grupo.jornada} · {grupo.grado}
          </DialogDescription>
        </DialogHeader>
        <ErrorNoticeBanner error={guardar.error} />
        <form
          id="cupo-contratado-form"
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            form.handleSubmit()
          }}
        >
          <form.AppField name="cupoContratado">
            {(f) => <f.NumberField label="Cupo contratado" required valueAs="number" maxDigits={3} />}
          </form.AppField>
        </form>
        <DialogFooter className="items-center">
          <p className="mr-auto text-xs text-muted-foreground">Los campos marcados con * son obligatorios</p>
          <Button
            variant="outline"
            color="neutral"
            disabled={guardar.isPending}
            onClick={() => onOpenChange(false)}
          >
            <XIcon data-icon="inline-start" />
            {sucio ? "Cancelar" : "Cerrar"}
          </Button>
          <Button type="submit" form="cupo-contratado-form" disabled={!sucio || guardar.isPending}>
            {guardar.isPending ? (
              <Spinner data-icon="inline-start" />
            ) : (
              <FloppyDiskIcon data-icon="inline-start" />
            )}
            Guardar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
