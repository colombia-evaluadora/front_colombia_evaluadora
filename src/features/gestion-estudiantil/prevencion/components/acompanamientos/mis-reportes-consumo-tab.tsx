"use no memo"

import { lazy, Suspense, useState, type ReactNode } from "react"
import type { ColumnDef } from "@tanstack/react-table"

import { optionTerm } from "@/components/search/query-syntax"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ControlPointIcon } from "@/components/ui/icons"
import { TableScreenActions, TableScreenBody, TableScreenHeader, TableScreenTabs, TableScreenTitle } from "@/components/layout/table-screen"
import { getErrorMessage } from "@/lib/api-client"

import { BarraBusquedaFiltros } from "@/features/gestion-estudiantil/commons/components/barra-busqueda-filtros"
import { ComboOpciones as Combo } from "@/features/gestion-estudiantil/commons/components/combo-opciones"
import { useSearchFiltros } from "@/features/gestion-estudiantil/commons/hooks/use-search-filtros"
import { formatFecha } from "@/features/gestion-estudiantil/commons/utils/formatos"
import { TablaOrientacion } from "@/features/gestion-estudiantil/inclusion/orientacion/components/table/tabla-orientacion"
import { useMisReportesConsumoQuery } from "@/features/gestion-estudiantil/prevencion/api/query/use-acompanamientos-query"
import type { MiReporteConsumoRow } from "@/features/gestion-estudiantil/prevencion/api/types"
import { ESTADO_REPORTE_CONSUMO_COLOR } from "@/features/gestion-estudiantil/prevencion/api/ui-mappings"
import { useConsumoAccess } from "@/features/gestion-estudiantil/prevencion/api/use-consumo-access"
import { useEstablecimientoElegible } from "@/features/gestion-estudiantil/prevencion/hooks/use-establecimiento-elegible"

const DialogReportarConsumo = lazy(() =>
  import("@/features/gestion-estudiantil/prevencion/components/acompanamientos/dialogos/dialog-reportar-consumo").then((m) => ({
    default: m.DialogReportarConsumo,
  })),
)

const ESTADOS = [
  { value: "PENDIENTE_REVISION", label: "Pendiente de revisión" },
  { value: "RECIBIDO", label: "Recibido" },
  { value: "ATENDIDO", label: "Atendido" },
]

interface Filtros {
  estado: string
}
const SIN_FILTROS: Filtros = { estado: "" }
// Estable fuera del componente: `useSearchFiltros` la tiene en las dependencias de un efecto.
const sinOpcionesDependientes = () => {}

const columns: ColumnDef<MiReporteConsumoRow>[] = [
  {
    id: "fecha",
    header: "Fecha",
    meta: { label: "Fecha" },
    accessorFn: (r) => r.fecha_conocimiento,
    enableSorting: false,
    cell: ({ row }) => formatFecha(row.original.fecha_conocimiento),
  },
  {
    id: "estudiante",
    header: "Estudiante",
    meta: { label: "Estudiante" },
    accessorFn: (r) => r.estudiante_nombre,
    enableSorting: false,
  },
  {
    id: "contexto",
    header: "Contexto",
    meta: { label: "Contexto" },
    accessorFn: (r) => [r.grado_grupo, r.sede_nombre, r.jornada_nombre].filter(Boolean).join(" · "),
    enableSorting: false,
    cell: ({ getValue }) => <span className="whitespace-normal [overflow-wrap:anywhere]">{getValue<string>()}</span>,
  },
  {
    id: "estado",
    header: "Estado",
    meta: { label: "Estado" },
    accessorFn: (r) => r.estado_nombre,
    enableSorting: false,
    cell: ({ row }) => (
      <Badge variant="soft" color={ESTADO_REPORTE_CONSUMO_COLOR[row.original.estado] ?? "muted"}>
        <span>{row.original.estado_nombre}</span>
      </Badge>
    ),
  },
]

interface Props {
  /** Pestañas de Prevención y retención (una sola para el Gestor administrativo). */
  tabs: ReactNode
}

/**
 * Mis reportes de consumo (G.8.CON.7b): lo que reportó el usuario, solo con su estado (nunca el expediente), sin
 * acciones por fila. Menú CONSUMO_MIS_REPORTES: VER la lista, CREAR el botón Reportar consumo.
 */
export function MisReportesConsumoTab({ tabs }: Props) {
  const [texto, setTexto] = useState("")
  const [filtros, setFiltros] = useState<Filtros>(SIN_FILTROS)
  const [pag, setPag] = useState({ i: 0, s: 10 })
  const [reportar, setReportar] = useState(false)
  const { establecimiento, establecimientos, elegirEstablecimiento } = useEstablecimientoElegible()
  const acceso = useConsumoAccess(establecimiento)

  const { data, isPending, isError, error, refetch } = useMisReportesConsumoQuery(
    {
      filters:
        establecimiento == null
          ? null
          : { ESTABLECIMIENTO: establecimiento, ESTADO: filtros.estado || null, SEARCH: texto.trim() || null },
      pageIndex: pag.i,
      pageSize: pag.s,
    },
    acceso.puedeVerMisReportes,
  )

  const barra = useSearchFiltros<Filtros>({
    search: texto,
    onSearchChange: (v) => {
      setTexto(v)
      setPag((p) => ({ ...p, i: 0 }))
    },
    filters: filtros,
    applyFilters: (next) => {
      setFiltros(next)
      setPag((p) => ({ ...p, i: 0 }))
    },
    onClearAll: () => {
      setTexto("")
      setFiltros(SIN_FILTROS)
      setPag((p) => ({ ...p, i: 0 }))
    },
    onDraftChange: sinOpcionesDependientes,
    vacios: SIN_FILTROS,
    terms: [optionTerm("estado", "estado", ESTADOS)],
  })

  return (
    <>
      <TableScreenHeader>
        <TableScreenTitle>Prevención y retención</TableScreenTitle>
        <TableScreenTabs>{tabs}</TableScreenTabs>
      </TableScreenHeader>
      <TableScreenBody>
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-end justify-between gap-4 pt-2 [&>:first-child]:min-w-[min(100%,18rem)]">
            <BarraBusquedaFiltros id="mis-reportes-consumo-buscar" placeholder="Buscar por estudiante" estado={barra}>
              <div className="grid grid-cols-1 gap-3 px-4">
                <Combo
                  id="mis-reportes-estado"
                  label="Estado"
                  value={barra.draft.estado}
                  options={ESTADOS}
                  onChange={(v) => barra.setDraft({ ...barra.draft, estado: v })}
                />
              </div>
            </BarraBusquedaFiltros>
            {establecimientos.length > 1 && (
              <div className="min-w-64">
                <Combo
                  id="mis-reportes-establecimiento"
                  label="Establecimiento"
                  todos={false}
                  value={String(establecimiento ?? "")}
                  options={establecimientos}
                  onChange={(v) => {
                    elegirEstablecimiento(v)
                    setPag((p) => ({ ...p, i: 0 }))
                  }}
                />
              </div>
            )}
            <TableScreenActions>
              <Button size="sm" type="button" disabled={!acceso.puedeReportar} onClick={() => setReportar(true)}>
                <ControlPointIcon data-icon="inline-start" />
                Reportar consumo
              </Button>
            </TableScreenActions>
          </div>
          <TablaOrientacion
            titulo="Mis reportes de consumo"
            sinTitulo
            columns={columns}
            rows={data?.rows ?? []}
            rowId={(r) => String(r.id)}
            pageIndex={pag.i}
            pageSize={pag.s}
            pageCount={data?.pageCount ?? 1}
            totalCount={data?.totalCount ?? 0}
            goToPage={(i) => setPag((p) => ({ ...p, i }))}
            setPageSize={(s) => setPag({ i: 0, s })}
            isPending={isPending && establecimiento != null}
            isError={isError}
            onRetry={() => refetch()}
            errorMessage={error ? getErrorMessage(error) : undefined}
            emptyMessage={
              texto.trim() || filtros.estado
                ? "No hay reportes para los filtros aplicados."
                : "Aún no ha reportado posible consumo."
            }
          />
        </div>
      </TableScreenBody>
      {reportar && (
        <Suspense fallback={null}>
          <DialogReportarConsumo establecimiento={establecimiento} onClose={() => setReportar(false)} />
        </Suspense>
      )}
    </>
  )
}
