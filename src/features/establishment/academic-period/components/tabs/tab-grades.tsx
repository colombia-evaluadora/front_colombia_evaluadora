"use no memo"

import { useState } from "react"
import { useNavigate } from "@tanstack/react-router"
import type { SortingState } from "@tanstack/react-table"

import { DataTable, DataTableViewOptions } from "@/components/data-table"
import { Pagination } from "@/components/pagination"
import { NoticeOutlet } from "@/components/notice/notice-context"
import { useDataTable } from "@/hooks/use-data-table"
import { useLocalPagination } from "@/features/establishment/academic-period/hooks/use-local-pagination"
import { getErrorMessage } from "@/lib/api-client"

import { useGradesQuery } from "@/features/establishment/academic-period/api/query/use-grades"
import { CreateGradeDialog } from "@/features/establishment/academic-period/components/dialogs/dialog-create-grade"
import { createGradeColumns } from "@/features/establishment/academic-period/components/table/columns-grades"
import { paths } from "@/config/paths"
import type { Jornada } from "@/features/establishment/academic-period/utils/schedule-data"
import { usePeriodReadOnly, VER_DESDE_EDICION, VER_PERIODO } from "@/features/establishment/academic-period/utils/period-read-only"

interface TabGradesProps {
  // Horario de la jornada del período; el grado lo usa salvo que lo personalice.
  jornada: Jornada
  academicPeriodId?: number
}

// Pestaña Grados (Sección 5.3): el listado. Agregar abre un modal; modificar, la página del grado.
export function TabGrades({ academicPeriodId }: TabGradesProps) {
  const navigate = useNavigate()
  const { readOnly, reason } = usePeriodReadOnly()
  const openGrade = (gradeId: number, soloVer = false) => {
    if (academicPeriodId == null) return
    navigate({
      to: paths.app.periodosGradoEditar.getHref(academicPeriodId, gradeId),
      // Desde "Ver", el grado también se abre en solo lectura.
      search: reason === "ver" ? { ver: VER_PERIODO } : soloVer ? { ver: VER_DESDE_EDICION } : {},
    })
  }
  const [sorting, setSorting] = useState<SortingState>([])

  const { data, isPending, isError, error, refetch } = useGradesQuery({
    filters: {},
    sorting,
    pageIndex: 0,
    pageSize: 200,
    academicPeriodId,
  })

  const columns = createGradeColumns({
    onView: (grade) => openGrade(grade.id, !readOnly),
    onEdit: (grade) => openGrade(grade.id),
    readOnly,
  })
  const page = useLocalPagination(data?.rows ?? [])
  const { table } = useDataTable({
    columns,
    data: page.pageRows,
    getRowId: (row) => String(row.id),
    ...page.table,
    sorting,
    setSorting,
    columnVisibilityStorageKey: "tab-grades-column-visibility",
  })

  return (
    <div className="flex flex-col gap-4">
      {!readOnly && academicPeriodId != null && (
        <div className="flex justify-end">
          <CreateGradeDialog academicPeriodId={academicPeriodId} onCreated={(id) => openGrade(id)} />
        </div>
      )}

      <NoticeOutlet />

      <DataTable
        table={table}
        isPending={isPending}
        isError={isError}
        onRetry={refetch}
        emptyMessage="Aún no hay grados en este período. Use Agregar grado para crear el primero."
        errorMessage={error ? getErrorMessage(error) : undefined}
      />

      <Pagination viewOptions={<DataTableViewOptions table={table} />} {...page.pagination} />
    </div>
  )
}
