import { useNavigate, useParams, useSearch } from "@tanstack/react-router"

import { NotFoundPage } from "@/components/layout/not-found-page"
import { TableScreen, TableScreenBody } from "@/components/layout/table-screen"
import { NoticeProvider } from "@/components/notice/notice-context"
import { Spinner } from "@/components/ui/spinner"
import { paths } from "@/config/paths"

import { useGradesQuery } from "@/features/establishment/academic-period/api/query/use-grades"
import { useGradeGroupsQuery } from "@/features/establishment/academic-period/api/query/use-grade-groups"
import { useAcademicPeriodQuery } from "@/features/establishment/academic-period/api/query/use-academic-period"
import { GroupScreen } from "@/features/establishment/academic-period/components/tabs/group-screen"
import {
  isViewOnlySearch,
  PeriodReadOnlyProvider,
  VER_PERIODO,
  resolvePeriodReadOnlyReason,
} from "@/features/establishment/academic-period/utils/period-read-only"
import { usePeriodSavePermissionQuery } from "@/features/establishment/academic-period/api/query/use-period-save-permission"

// Página del grupo (Sección 5.3): agregar (`grupos/agregar`) o ver y editar
// (`grupos/editar/$groupId`) un grupo del grado, con su pestaña Horario.
export function GroupPage() {
  return (
    <NoticeProvider>
      <GroupPageContent />
    </NoticeProvider>
  )
}

function GroupPageContent() {
  const navigate = useNavigate()
  const { periodId, gradeId, groupId } = useParams({ strict: false }) as {
    periodId?: string
    gradeId?: string
    groupId?: string
  }
  const academicPeriodId = Number(periodId)
  const numericGradeId = Number(gradeId)
  const numericGroupId = groupId != null ? Number(groupId) : null
  const { ver } = useSearch({ strict: false }) as { ver?: number }
  const viewOnly = isViewOnlySearch(ver)
  const validIds =
    Number.isFinite(academicPeriodId) &&
    Number.isFinite(numericGradeId) &&
    (numericGroupId == null || Number.isFinite(numericGroupId))

  const grades = useGradesQuery({
    filters: {},
    sorting: [],
    pageIndex: 0,
    pageSize: 200,
    academicPeriodId: validIds ? academicPeriodId : undefined,
  })
  const groups = useGradeGroupsQuery({
    filters: {},
    sorting: [],
    pageIndex: 0,
    pageSize: 100,
    gradeId: validIds ? numericGradeId : undefined,
  })
  // Regla 16: con el período Cerrado, el grupo se abre en solo lectura.
  const { data: period } = useAcademicPeriodQuery(validIds ? academicPeriodId : undefined)
  const { data: savePermission } = usePeriodSavePermissionQuery(validIds ? academicPeriodId : undefined)

  const search = viewOnly ? { ver } : {}
  const backToGrades = () =>
    navigate({
      to: ver === VER_PERIODO
        ? paths.app.periodosAcademicosVer.getHref(academicPeriodId)
        : paths.app.periodosAcademicosEditar.getHref(academicPeriodId),
      search: { tab: "grados" },
    })
  const backToGrade = () =>
    navigate({ to: paths.app.periodosGradoEditar.getHref(academicPeriodId, numericGradeId), search })

  if (!validIds) return <NotFoundPage />
  const loading = grades.isPending || (numericGroupId != null && groups.isPending)
  const grade = grades.data?.rows.find((g) => g.id === numericGradeId)
  const group = numericGroupId != null ? groups.data?.rows.find((g) => g.id === numericGroupId) : undefined
  if (!loading && (!grade || (numericGroupId != null && !group))) return <NotFoundPage />

  return (
    <PeriodReadOnlyProvider reason={resolvePeriodReadOnlyReason(viewOnly, period?.status, savePermission)}>
      <TableScreen>
        {loading || !grade ? (
          <TableScreenBody>
            <div className="flex justify-center py-10">
              <Spinner />
            </div>
          </TableScreenBody>
        ) : (
          <GroupScreen
            key={numericGroupId ?? "new"}
            academicPeriodId={academicPeriodId}
            grade={grade}
            group={group}
            onBackToGrades={backToGrades}
            onBackToGrade={backToGrade}
            onCreated={(id) =>
              navigate({
                to: paths.app.periodosGrupoEditar.getHref(academicPeriodId, numericGradeId, id),
                search,
                replace: true,
              })
            }
          />
        )}
      </TableScreen>
    </PeriodReadOnlyProvider>
  )
}
