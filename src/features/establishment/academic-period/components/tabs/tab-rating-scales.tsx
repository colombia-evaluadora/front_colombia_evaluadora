"use no memo"

import { useState } from "react"
import type { SortingState } from "@tanstack/react-table"
import { SUCCESS_MESSAGES } from "@/lib/success-messages"
import { getErrorMessage } from "@/lib/api-client"

import { useNotify, NoticeOutlet } from "@/components/notice/notice-context"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Field, FieldLabel } from "@/components/ui/field"
import {
  ComboboxField,
  ComboboxFieldContent,
  ComboboxFieldItem,
  ComboboxFieldTrigger,
  ComboboxFieldValue,
  ComboboxGroup,
} from "@/components/ui/combobox"
import { WarningIcon, ControlPointIcon } from "@/components/ui/icons"
import { DataTable, DataTableViewOptions } from "@/components/data-table"
import { Pagination } from "@/components/pagination"
import { useDataTable } from "@/hooks/use-data-table"
import { useLocalPagination } from "@/features/establishment/academic-period/hooks/use-local-pagination"

import { useRatingScalesQuery } from "@/features/establishment/academic-period/api/query/use-rating-scales"
import { useTeachingLevelsQuery } from "@/features/establishment/academic-period/api/query/use-teaching-levels"
import { useEvaluationCriteriaQuery } from "@/features/establishment/academic-period/api/query/use-evaluation-criteria"
import { useEvaluationCriteriaOptionsQuery } from "@/features/establishment/academic-period/api/query/catalogos-lista-valor"
import { useDeleteRatingScale } from "@/features/establishment/academic-period/api/mutations/delete-rating-scale"
import {
  bandaIdForLevel,
  scaleForLevel,
  type RatingScale,
} from "@/features/establishment/academic-period/api/types/rating-scales"
import { RatingScaleDialog } from "@/features/establishment/academic-period/components/dialogs/dialog-rating-scale"
import {
  createRatingScaleColumns,
  getScaleColors,
  getScalePositions,
  heatInk,
  heatPastel,
  shortAbbreviation,
} from "@/features/establishment/academic-period/components/table/columns-rating-scales"
import { parseGradingRange } from "@/features/establishment/academic-period/utils/grading-range"
import {
  type CoverageIssue,
  coverageIssueMessage,
  coverageSummary,
  coverageWarnings,
  formatGrade,
  getCoverageIssues,
} from "@/features/establishment/academic-period/utils/rating-scale-coverage"
import { usePeriodReadOnly, withoutRowActions } from "@/features/establishment/academic-period/utils/period-read-only"

interface TabRatingScalesProps {
  academicPeriodId?: number
}

export function TabRatingScales({ academicPeriodId }: TabRatingScalesProps) {
  const { notify } = useNotify()
  const deleteMutation = useDeleteRatingScale()
  const { data, isPending, isError, error, refetch } = useRatingScalesQuery({
    filters: {},
    sorting: [],
    academicPeriodId,
  })
  const { data: levels = [] } = useTeachingLevelsQuery()
  const { data: criteria } = useEvaluationCriteriaQuery(academicPeriodId)
  const { data: criteriaOptions } = useEvaluationCriteriaOptionsQuery()

  const range = parseGradingRange(criteria?.gradingFormatName)
  // Regla 50: con una sola escala no hay filtro ni campo de nivel.
  const scaleModeLabel = criteriaOptions?.ratingScaleMode.find(
    (o) => o.key === criteria?.ratingScaleMode,
  )?.label
  const singleScale = scaleModeLabel?.toLowerCase().startsWith("una sola") ?? false

  const scales = data?.rows ?? []
  const [pickedLevelId, setPickedLevelId] = useState<number | null>(null)
  // Arranca en el primer nivel que ya tiene valoraciones.
  const levelId =
    pickedLevelId ??
    levels.find((l) => scales.some((s) => s.teachingLevelIds.includes(l.id)))?.id ??
    levels[0]?.id ??
    null

  function scalesForLevel(id: number | null): RatingScale[] {
    if (singleScale || id == null) return scales
    return scales.filter((s) => s.teachingLevelIds.includes(id)).map((s) => scaleForLevel(s, id))
  }

  const visible = scalesForLevel(levelId)
  const [sorting, setSorting] = useState<SortingState>([])
  const rows = sorting.length
    ? [...visible].sort((a, b) => {
        const [{ id, desc }] = sorting
        const av = a[id as keyof RatingScale]
        const bv = b[id as keyof RatingScale]
        const cmp =
          typeof av === "number" && typeof bv === "number" ? av - bv : String(av).localeCompare(String(bv))
        return desc ? -cmp : cmp
      })
    : [...visible].sort((a, b) => b.notaMinima - a.notaMinima)

  const [dialog, setDialog] = useState<{ key: number; scale: RatingScale | null } | null>(null)
  const openDialog = (scale: RatingScale | null) =>
    setDialog((prev) => ({ key: (prev?.key ?? 0) + 1, scale }))

  async function deleteScale(scale: RatingScale): Promise<boolean> {
    // Con una sola escala la valoración tiene una banda por nivel: se borran todas.
    const ids = singleScale ? scale.bandaIdsByLevel : [bandaIdForLevel(scale, levelId ?? 0)]
    try {
      for (const id of ids) await deleteMutation.mutateAsync(id)
      notify(SUCCESS_MESSAGES.ratingScale.deleted)
      return true
    } catch (e) {
      notify(getErrorMessage(e), { variant: "error" })
      return false
    }
  }

  const colors = getScaleColors(visible)
  const inks = new Map([...getScalePositions(visible)].map(([codigo, p]) => [codigo, heatInk(p)]))
  const issues = getCoverageIssues(visible, range)
  const { readOnly } = usePeriodReadOnly()
  const columns = withoutRowActions(
    createRatingScaleColumns({ colors, inks, warnings: coverageWarnings(issues), onEdit: openDialog, onDelete: deleteScale }),
    readOnly,
  )
  const page = useLocalPagination(rows)
  const { table } = useDataTable({
    columns,
    data: page.pageRows,
    getRowId: (scale) => String(scale.codigo),
    ...page.table,
    sorting,
    setSorting,
    columnVisibilityStorageKey: "tab-rating-scales-column-visibility",
  })

  return (
    <div className="flex flex-col gap-4">
      {/* Sin título: ya lo dice la pestaña. Sin selector ni botón (una escala en solo lectura), no hay fila. */}
      {!(singleScale && readOnly) && (
      <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
        {!singleScale && (
          <Field variant="outlined" className="w-full sm:w-60">
            <FieldLabel htmlFor="rating-scale-level">Nivel de enseñanza</FieldLabel>
            <ComboboxField
              items={Object.fromEntries(levels.map((l) => [String(l.id), l.nombre]))}
              value={levelId != null ? String(levelId) : ""}
              onValueChange={(value) => value && setPickedLevelId(Number(value))}
            >
              <ComboboxFieldTrigger id="rating-scale-level" size="sm">
                <ComboboxFieldValue placeholder="Seleccione" />
              </ComboboxFieldTrigger>
              <ComboboxFieldContent>
                <ComboboxGroup>
                  {levels.map((l) => (
                    <ComboboxFieldItem key={l.id} value={String(l.id)}>
                      {l.nombre}
                    </ComboboxFieldItem>
                  ))}
                </ComboboxGroup>
              </ComboboxFieldContent>
            </ComboboxField>
          </Field>
        )}
        {!readOnly && (
          <Button color="primary" size="sm" className="ml-auto" onClick={() => openDialog(null)}>
            <ControlPointIcon data-icon="inline-start" />
            Agregar valoración
          </Button>
        )}
      </div>
      )}

      <NoticeOutlet />

      <DataTable
        table={table}
        isPending={isPending}
        isError={isError}
        onRetry={refetch}
        growColumnId="nombre"
        emptyMessage="Aún no hay valoraciones para este nivel. Use Agregar valoración para crear la escala."
        errorMessage={error ? getErrorMessage(error) : undefined}
      />

      <Pagination viewOptions={<DataTableViewOptions table={table} />} {...page.pagination} />

      {!isPending && !isError && (
        <ScaleCoverage scales={visible} range={range} issues={issues} />
      )}

      {dialog && (
        <RatingScaleDialog
          key={dialog.key}
          open
          onOpenChange={(open) => !open && setDialog(null)}
          academicPeriodId={academicPeriodId}
          range={range}
          singleScale={singleScale}
          levels={levels}
          levelId={levelId}
          scale={dialog.scale}
          scalesForLevel={scalesForLevel}
        />
      )}
    </div>
  )
}

// Marca de la escala: entero sin decimales ("6"), si no con un decimal ("6,5").
const tick = (n: number) => (Number.isInteger(n) ? String(n) : formatGrade(n))

// Franjas diagonales de una falla: en un cruce, los colores de las dos
// valoraciones; en un hueco, los de sus vecinas con espacio vacío entre franjas.
function issueStripes(issue: CoverageIssue, colorOf: (nombre?: string) => string | undefined): string {
  const colors = (issue.kind === "gap" ? [issue.below, issue.above] : [issue.a, issue.b])
    .map(colorOf)
    .filter((c): c is string => c != null)
  const stripes = issue.kind === "gap" ? colors.flatMap((c) => [c, "transparent"]) : colors
  const stops = stripes.map((c, i) => `${c} ${i * 5}px ${(i + 1) * 5}px`)
  return `repeating-linear-gradient(135deg, ${stops.join(", ")})`
}

// Barra de cobertura (Regla 51): cada valoración pinta su tramo en pastel y cada
// hueco o cruce va con franjas y ‹!›.
function ScaleCoverage({
  scales,
  range,
  issues,
}: {
  scales: RatingScale[]
  range: { min: number; max: number }
  issues: CoverageIssue[]
}) {
  const span = range.max - range.min || 1
  const pos = (n: number) => Math.min(100, Math.max(0, ((n - range.min) / span) * 100))
  const sorted = [...scales].sort((a, b) => a.notaMinima - b.notaMinima)
  const colors = getScaleColors(scales)
  const positions = getScalePositions(scales)
  const colorOf = (nombre?: string) => colors.get(scales.find((s) => s.nombre === nombre)?.codigo ?? -1)
  // El tramo llega hasta donde empieza la nota siguiente (máximo + 0,1).
  const box = (from: number, to: number) => {
    const left = pos(from)
    return { left: `${left}%`, width: `${Math.max(0, pos(Math.min(to + 0.1, range.max)) - left)}%` }
  }
  // Marcas, por prioridad: bordes del formato, inicio de cada valoración y bordes
  // de las fallas. La que queda pegada a otra no se muestra; el mensaje trae el dato.
  const ticks: number[] = []
  for (const n of [
    range.min,
    range.max,
    ...sorted.map((s) => s.notaMinima),
    ...issues.map((i) => (i.kind === "gap" ? i.from : i.to)),
  ]) {
    const t = Math.round(n * 10) / 10
    if (ticks.every((other) => Math.abs(pos(other) - pos(t)) >= 4)) ticks.push(t)
  }
  const complete = scales.length > 0 && issues.length === 0

  return (
    <section aria-label="Cobertura de la escala" className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-sm font-medium">
          Cobertura de la escala (de {tick(range.min)} a {tick(range.max)})
        </h4>
        {complete ? (
          <Badge variant="soft" color="success" className="border border-current/30">
            Completa: sin huecos ni cruces
          </Badge>
        ) : scales.length > 0 ? (
          <Badge variant="soft" color="warning" className="border border-current/30">
            {coverageSummary(issues)}
          </Badge>
        ) : null}
      </div>

      <div className="relative">
        <div className="relative h-7 overflow-hidden rounded-md border border-border bg-background">
          {sorted.map((s) => (
            <div
              key={s.codigo}
              title={`${s.nombre}: ${formatGrade(s.notaMinima)} a ${formatGrade(s.notaMaxima)}`}
              className="@container absolute inset-y-0 flex items-center justify-center overflow-hidden border-r-2 border-background text-xs font-medium whitespace-nowrap"
              style={{ ...box(s.notaMinima, s.notaMaxima), ...heatPastel(positions.get(s.codigo) ?? 0) }}
            >
              {/* El nombre si cabe; si no, la abreviación; si tampoco, nada. */}
              <span className="hidden truncate px-1 @min-[5rem]:block">{s.nombre}</span>
              <span className="hidden @min-[2rem]:block @min-[5rem]:hidden">
                {shortAbbreviation(s.abreviacion)}
              </span>
            </div>
          ))}
          {scales.length > 0 &&
            issues.map((issue) => (
              <div
                key={`${issue.kind}-${issue.from}`}
                title={coverageIssueMessage(issue)}
                className="absolute inset-y-0 bg-background"
                style={{ ...box(issue.from, issue.to), backgroundImage: issueStripes(issue, colorOf) }}
              />
            ))}
        </div>
        {/* Fuera de la barra para que no los recorte si la falla es angosta o está en un borde. */}
        {scales.length > 0 &&
          issues.map((issue) => {
            const center = (pos(issue.from) + pos(Math.min(issue.to + 0.1, range.max))) / 2
            return (
              <span
                key={`${issue.kind}-${issue.from}`}
                aria-hidden
                className="pointer-events-none absolute top-1/2 flex size-5 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-background text-orange"
                style={{ left: `clamp(0.625rem, ${center}%, calc(100% - 0.625rem))` }}
              >
                <WarningIcon className="size-4" />
              </span>
            )
          })}
      </div>

      <div className="relative h-4 text-xs text-muted-foreground tabular-nums">
        {ticks.map((t) => {
          const p = pos(t)
          return (
            <span
              key={t}
              className="absolute"
              style={{
                left: `${p}%`,
                transform: p === 0 ? "none" : p === 100 ? "translateX(-100%)" : "translateX(-50%)",
              }}
            >
              {tick(t)}
            </span>
          )
        })}
      </div>

      {issues.length > 0 && (
        <ul className="flex flex-col gap-1">
          {issues.map(coverageIssueMessage).map((issue) => (
            <li key={issue} className="flex items-start gap-2 text-sm text-orange">
              <WarningIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
              {issue}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
