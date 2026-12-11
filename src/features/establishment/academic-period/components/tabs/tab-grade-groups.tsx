"use no memo"

import { useState } from "react"
import { useNavigate, useSearch } from "@tanstack/react-router"
import type { SortingState } from "@tanstack/react-table"

import { DataTable, DataTableViewOptions } from "@/components/data-table"
import { Pagination } from "@/components/pagination"
import { Button } from "@/components/ui/button"
import { ControlPointIcon } from "@/components/ui/icons"
import { useDataTable } from "@/hooks/use-data-table"
import { useLocalPagination } from "@/features/establishment/academic-period/hooks/use-local-pagination"
import { NoticeOutlet } from "@/components/notice/notice-context"
import { getErrorMessage } from "@/lib/api-client"
import { paths } from "@/config/paths"

import { useGradeGroupsQuery } from "@/features/establishment/academic-period/api/query/use-grade-groups"
import type { Grade } from "@/features/establishment/academic-period/api/types/grade"
import { createGradeGroupColumns } from "@/features/establishment/academic-period/components/table/columns-grade-groups"
import { usePeriodReadOnly } from "@/features/establishment/academic-period/utils/period-read-only"

interface TabGradeGroupsProps {
  gradeId?: number
  academicPeriodId?: number
  grade?: Grade
}

// Grupos del grado (Sección 5.3): "Ver o editar" y "Agregar grupo" abren la
// pantalla del grupo, donde está su horario.
export function TabGradeGroups({ gradeId, academicPeriodId, grade }: TabGradeGroupsProps) {
  const navigate = useNavigate()
  const [sorting, setSorting] = useState<SortingState>([])

  const { data, isPending, isError, error, refetch } = useGradeGroupsQuery({
    filters: {},
    sorting,
    pageIndex: 0,
    pageSize: 100,
    gradeId,
  })

  const { readOnly, reason } = usePeriodReadOnly()
  // "Ver" del período sigue en solo lectura dentro del grupo.
  const { ver } = useSearch({ strict: false }) as { ver?: number }
  const search = reason === "ver" ? { ver } : {}
  const canNavigate = academicPeriodId != null && gradeId != null

  const columns = createGradeGroupColumns({
    gradeName: grade?.nombre,
    readOnly,
    onOpen: (group) =>
      canNavigate &&
      navigate({ to: paths.app.periodosGrupoEditar.getHref(academicPeriodId, gradeId, group.id), search }),
  })
  const page = useLocalPagination(data?.rows ?? [])
  const { table } = useDataTable({
    columns,
    data: page.pageRows,
    getRowId: (row) => String(row.id),
    ...page.table,
    sorting,
    setSorting,
    columnVisibilityStorageKey: "tab-grade-groups-column-visibility",
  })

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h4 className="text-lg font-semibold">Grupos</h4>
        {!readOnly && canNavigate && (
          <Button
            color="primary"
            size="sm"
            onClick={() => navigate({ to: paths.app.periodosGrupoAgregar.getHref(academicPeriodId, gradeId) })}
          >
            <ControlPointIcon data-icon="inline-start" />
            Agregar grupo
          </Button>
        )}
      </div>

      <NoticeOutlet />

      <DataTable
        table={table}
        isPending={isPending}
        isError={isError}
        onRetry={refetch}
        emptyMessage="El grado aún no tiene grupos. Use Agregar grupo para crear el primero."
        errorMessage={error ? getErrorMessage(error) : undefined}
      />

      <Pagination viewOptions={<DataTableViewOptions table={table} />} {...page.pagination} />
    </div>
  )
}
