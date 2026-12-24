"use no memo"

import { useMemo, useRef, useState, useSyncExternalStore } from "react"
import {
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
  type RowSelectionState,
  type SortingState,
  type Table,
  type Updater,
  type VisibilityState,
} from "@tanstack/react-table"

export interface DataTableFilters {
  pageIndex: number
  pageSize: number
  goToPage: (pageIndex: number) => void
  setPageSize: (pageSize: number) => void
  sorting: SortingState
  setSorting: (next: SortingState) => void
}

interface UseDataTableOptions<TData> extends DataTableFilters {
  columns: ColumnDef<TData, any>[]
  data: TData[]
  pageCount: number
  getRowId: (row: TData) => string
  // Si se define, persiste la visibilidad de columnas en localStorage.
  columnVisibilityStorageKey?: string
  // Columnas ocultas de entrada; lo guardado por el usuario manda.
  initialColumnVisibility?: VisibilityState
}

function readStoredVisibility(storageKey: string | undefined): VisibilityState | null {
  if (!storageKey) return null
  try {
    const raw = localStorage.getItem(storageKey)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

const TABLETA_MIN = 768
const TABLETA_MAX = 1279
const CONSULTAS_TABLETA = [`(min-width: ${TABLETA_MIN}px)`, `(min-width: ${TABLETA_MAX + 1}px)`]

function suscribirTableta(avisar: () => void) {
  const consultas = CONSULTAS_TABLETA.map((consulta) => window.matchMedia(consulta))
  consultas.forEach((mql) => mql.addEventListener("change", avisar))
  return () => consultas.forEach((mql) => mql.removeEventListener("change", avisar))
}

const esTableta = () => window.innerWidth >= TABLETA_MIN && window.innerWidth <= TABLETA_MAX

/** Ancho de tableta (768–1279 px): ahí arrancan ocultas las columnas con `meta.prioridad: "baja"`. */
function useEsTableta() {
  return useSyncExternalStore(suscribirTableta, esTableta, () => false)
}

/** Columnas con `meta.prioridad: "baja"`, ocultas mientras el usuario no elija su propia visibilidad. */
function ocultasPorPrioridad<TData>(columns: ColumnDef<TData, any>[], ocultas: VisibilityState = {}): VisibilityState {
  for (const columna of columns) {
    if ("columns" in columna && columna.columns) ocultasPorPrioridad(columna.columns, ocultas)
    if (columna.meta?.prioridad !== "baja") continue
    const id = columna.id ?? ("accessorKey" in columna ? String(columna.accessorKey) : undefined)
    if (id) ocultas[id] = false
  }
  return ocultas
}

interface UseDataTableResult<TData> {
  table: Table<TData>
  selectedIds: string[]
  // Filas seleccionadas de todas las páginas visitadas, no solo la actual.
  selectedRows: TData[]
  hasSelection: boolean
  resetSelection: () => void
}

export function useDataTable<TData>({
  columns,
  data,
  pageCount,
  getRowId,
  pageIndex,
  pageSize,
  goToPage,
  setPageSize,
  sorting,
  setSorting,
  columnVisibilityStorageKey,
  initialColumnVisibility,
}: UseDataTableOptions<TData>): UseDataTableResult<TData> {
  const [guardada] = useState(() => readStoredVisibility(columnVisibilityStorageKey))
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>(() =>
    ({ ...initialColumnVisibility, ...guardada }),
  )
  // Mientras el usuario no haya elegido (ni guardado) sus columnas, en tableta se ocultan las de prioridad baja.
  const [elegidaPorUsuario, setElegidaPorUsuario] = useState(guardada != null)
  const tableta = useEsTableta()
  const visibilidadEfectiva =
    tableta && !elegidaPorUsuario ? { ...columnVisibility, ...ocultasPorPrioridad(columns) } : columnVisibility
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({})

  const onColumnVisibilityChange = (updater: Updater<VisibilityState>) => {
    // Lo que el usuario cambia parte de lo que ve (en tableta, con las de prioridad baja ocultas).
    const next = typeof updater === "function" ? updater(visibilidadEfectiva) : updater
    // Siempre queda al menos una columna de datos visible: la tabla nunca queda vacía.
    const datos = table
      .getAllLeafColumns()
      .filter((c) => c.accessorFn !== undefined && c.getCanHide())
    if (datos.length > 0 && datos.every((c) => next[c.id] === false)) return
    if (columnVisibilityStorageKey) {
      try {
        localStorage.setItem(columnVisibilityStorageKey, JSON.stringify(next))
      } catch {
        // localStorage no disponible (modo privado, cuota, etc.): se ignora.
      }
    }
    setElegidaPorUsuario(true)
    setColumnVisibility(next)
  }

  const onSortingChange = (updater: Updater<SortingState>) => {
    const next = typeof updater === "function" ? updater(sorting) : updater
    setSorting(next)
  }

  const onPaginationChange = (updater: Updater<{ pageIndex: number; pageSize: number }>) => {
    const current = { pageIndex, pageSize }
    const next = typeof updater === "function" ? updater(current) : updater
    if (next.pageIndex !== current.pageIndex) goToPage(next.pageIndex)
    if (next.pageSize !== current.pageSize) setPageSize(next.pageSize)
  }

  const table = useReactTable({
    data,
    columns,
    pageCount,
    manualFiltering: true,
    manualSorting: true,
    manualPagination: true,
    state: {
      sorting,
      columnVisibility: visibilidadEfectiva,
      rowSelection,
      pagination: { pageIndex, pageSize },
    },
    onSortingChange,
    onColumnVisibilityChange,
    onRowSelectionChange: setRowSelection,
    onPaginationChange,
    getCoreRowModel: getCoreRowModel(),
    getRowId: (row) => getRowId(row),
    enableRowSelection: true,
  })

  const selectedIds = useMemo(
    () => Object.keys(rowSelection).filter((id) => rowSelection[id] === true),
    [rowSelection],
  )

  // Recuerda las filas vistas para no perder la selección al cambiar de página.
  const seenRowsRef = useRef(new Map<string, TData>())
  for (const row of data) seenRowsRef.current.set(getRowId(row), row)
  const selectedRows = selectedIds
    .map((id) => seenRowsRef.current.get(id))
    .filter((row): row is TData => row !== undefined)

  return {
    table,
    selectedIds,
    selectedRows,
    hasSelection: selectedIds.length > 0,
    resetSelection: () => setRowSelection({}),
  }
}
