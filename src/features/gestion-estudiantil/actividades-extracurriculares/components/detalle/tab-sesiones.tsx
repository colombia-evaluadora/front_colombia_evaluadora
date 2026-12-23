"use no memo"

import { useMemo, useState, type ReactNode } from "react"
import type { ColumnDef } from "@tanstack/react-table"

import { DataTable, DataTableViewOptions } from "@/components/data-table"
import { Pagination } from "@/components/pagination"
import { Badge } from "@/components/ui/badge"
import { EyeIcon, PaperclipIcon, PencilIcon, ProhibitIcon } from "@/components/ui/icons"
import { getErrorMessage } from "@/lib/api-client"
import { fetchArchivoViewUrl } from "@/lib/files"
import { useDataTable } from "@/hooks/use-data-table"
import { useTablePagination } from "@/hooks/use-table-pagination"

import { AccionesFila } from "@/features/gestion-estudiantil/commons/components/acciones-fila"
import { anchoAccionesFila } from "@/features/gestion-estudiantil/commons/utils/acciones-fila"
import { formatFecha } from "@/features/gestion-estudiantil/commons/utils/formatos"
import { useSesionesQuery } from "@/features/gestion-estudiantil/actividades-extracurriculares/api/query/use-actividades-query"
import type { SesionRow } from "@/features/gestion-estudiantil/actividades-extracurriculares/api/types"
import { formatHoras } from "@/features/gestion-estudiantil/actividades-extracurriculares/utils/formatos-actividad"

const columna = (id: string, titulo: string) => ({
  id,
  enableSorting: false,
  meta: { label: titulo },
  header: () => <div className="text-sm font-medium">{titulo}</div>,
})

interface Opciones {
  conSoporte: boolean
  onSoporte: (archivo: number) => void
  onVer: (sesion: number) => void
  onCorregir: (sesion: number) => void
  onAnular: (sesion: SesionRow) => void
}

/** Columnas de Sesiones (G.5.ACT.SES): Fecha · Duración (horas) · Asistentes · Soporte (solo con entidad externa) · Observación. */
function columnas({ conSoporte, onSoporte, onVer, onCorregir, onAnular }: Opciones): ColumnDef<SesionRow>[] {
  const cols: ColumnDef<SesionRow>[] = [
    {
      ...columna("fecha", "Fecha"),
      accessorFn: (f) => formatFecha(f.fecha),
      cell: ({ row }) => (
        <span className="flex flex-wrap items-center gap-2">
          {formatFecha(row.original.fecha)}
          {row.original.anulada && (
            <Badge variant="soft" color="muted">
              Anulada
            </Badge>
          )}
        </span>
      ),
    },
    { ...columna("duracion", "Duración (horas)"), accessorFn: (f) => formatHoras(f.duracion_horas) },
    { ...columna("asistentes", "Asistentes"), accessorFn: (f) => `${f.asistentes} de ${f.inscritos}` },
  ]
  if (conSoporte)
    cols.push({
      ...columna("soporte", "Soporte"),
      accessorFn: (f) => f.soporte_nombre ?? "",
      cell: ({ row }) =>
        row.original.fk_tarchivo_soporte != null ? (
          <span className="whitespace-normal [overflow-wrap:anywhere]">{row.original.soporte_nombre ?? "Soporte"}</span>
        ) : (
          <span className="text-muted-foreground">—</span>
        ),
    })
  cols.push({
    ...columna("observacion", "Observación"),
    accessorFn: (f) => f.observacion ?? "",
    cell: ({ row }) => (
      <span className="flex flex-col whitespace-normal [overflow-wrap:anywhere]">
        {row.original.anulada && <span>Motivo de la anulación: {row.original.motivo_anulacion}</span>}
        {(row.original.observacion || !row.original.anulada) && <span>{row.original.observacion || "—"}</span>}
      </span>
    ),
  })
  // Ver detalle (ojo, siempre primero) y, con entidad externa, abrir el soporte: iconos de la fila, no enlaces.
  cols.push({
    id: "actions",
    header: () => <span className="sr-only">Acciones</span>,
    enableSorting: false,
    enableHiding: false,
    size: anchoAccionesFila(conSoporte ? 4 : 3),
    cell: ({ row }) => (
      <AccionesFila
        etiqueta={`Acciones de la sesión del ${formatFecha(row.original.fecha)}`}
        acciones={[
          { id: "ver", label: "Ver detalle", icon: <EyeIcon />, onSelect: () => onVer(row.original.id) },
          ...(conSoporte
            ? [
                {
                  id: "soporte",
                  label: "Ver soporte",
                  icon: <PaperclipIcon />,
                  disabled: row.original.fk_tarchivo_soporte == null,
                  onSelect: () => onSoporte(row.original.fk_tarchivo_soporte!),
                },
              ]
            : []),
          {
            id: "corregir",
            label: "Corregir",
            icon: <PencilIcon />,
            disabled: !row.original.puede_corregir,
            onSelect: () => onCorregir(row.original.id),
          },
          {
            id: "anular",
            label: "Anular",
            icon: <ProhibitIcon />,
            disabled: !row.original.puede_anular,
            onSelect: () => onAnular(row.original),
          },
        ]}
      />
    ),
  })
  return cols
}

/** Pestaña Sesiones (G.5.ACT.SES.1). Solo existe si la actividad registra asistencia. */
export function TabSesiones({
  actividadId,
  conSoporte,
  onVer,
  onCorregir,
  onAnular,
  acciones,
}: {
  actividadId: number
  conSoporte: boolean
  onVer: (sesion: number) => void
  onCorregir: (sesion: number) => void
  onAnular: (sesion: SesionRow) => void
  /** «Nueva sesión»: en la línea de la tabla, a la derecha. */
  acciones?: ReactNode
}) {
  const { pageIndex, pageSize, goToPage, setPageSize, sorting, setSorting } = useTablePagination()
  const [errorSoporte, setErrorSoporte] = useState<string | null>(null)
  const query = useSesionesQuery(actividadId, { pageIndex, pageSize })

  const cols = useMemo(
    () =>
      columnas({
        conSoporte,
        onVer,
        onCorregir,
        onAnular,
        // El soporte se abre con un token de vista corto de file-service.
        onSoporte: (archivo) => {
          setErrorSoporte(null)
          fetchArchivoViewUrl(archivo)
            .then((t) => window.open(t.url, "_blank", "noopener"))
            .catch((e) => setErrorSoporte(getErrorMessage(e)))
        },
      }),
    [conSoporte, onVer, onCorregir, onAnular],
  )
  const { table } = useDataTable({
    columns: cols,
    data: query.data?.rows ?? [],
    pageCount: query.data?.pageCount ?? 1,
    getRowId: (row) => String(row.id),
    pageIndex,
    pageSize,
    goToPage,
    setPageSize,
    sorting,
    setSorting,
    columnVisibilityStorageKey: "actividad-sesiones-column-visibility",
  })
  const total = query.data?.totalCount ?? 0

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {total} {total === 1 ? "sesión" : "sesiones"}
        </p>
        {acciones && <div className="flex items-center gap-2">{acciones}</div>}
      </div>
      {errorSoporte && <p className="text-sm text-red">{errorSoporte}</p>}
      <DataTable
        table={table}
        isPending={query.isPending}
        isError={query.isError}
        onRetry={query.refetch}
        isRowMuted={(row) => row.original.anulada}
        emptyMessage="La actividad aún no tiene sesiones."
        errorMessage={query.error ? getErrorMessage(query.error) : undefined}
      />
      <Pagination
        pageIndex={pageIndex}
        pageCount={query.data?.pageCount ?? 1}
        canPrev={pageIndex > 0}
        canNext={pageIndex < (query.data?.pageCount ?? 1) - 1}
        onPageChange={goToPage}
        totalCount={total}
        pageSize={pageSize}
        onPageSizeChange={setPageSize}
        viewOptions={<DataTableViewOptions table={table} />}
      />
    </div>
  )
}
