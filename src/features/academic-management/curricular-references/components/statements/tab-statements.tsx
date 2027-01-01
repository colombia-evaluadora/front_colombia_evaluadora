import { useCallback, useEffect, useMemo, useState } from "react"

import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import { ArrowCounterClockwiseIcon, ControlPointIcon, MagnifyingGlassIcon, PencilIcon, TrashIcon } from "@/components/ui/icons"
import { Field, FieldLabel } from "@/components/ui/field"
import {
  ComboboxField,
  ComboboxFieldContent,
  ComboboxFieldItem,
  ComboboxFieldTrigger,
  ComboboxFieldValue,
} from "@/components/ui/combobox"
import { type TableSort } from "@/components/table-sort-header"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Pagination } from "@/components/pagination"
import { AccionesFila } from "@/features/gestion-estudiantil/commons/components/acciones-fila"
import { getErrorMessage } from "@/lib/api-client"
import { EvidencesTable } from "@/features/academic-management/curricular-references/components/statements/evidences-table"
import {
  articuloDefinidoRotulo,
  articuloIndefinidoRotulo,
  deArticuloRotulo,
  demostrativoRotulo,
  terminacionRotulo,
} from "@/features/academic-management/commons/utils/rotulos"

import { nombreVisible } from "@/features/academic-management/curricular-references/api/ui-mappings"
import { useCurricularStatementsQuery } from "@/features/academic-management/curricular-references/api/query/use-curricular-statements"
import { useCurricularReferenceGradesQuery } from "@/features/academic-management/curricular-references/api/query/use-curricular-reference-grades"
import {
  DEFAULT_EVIDENCES_STATE,
  useCurricularEvidencesQuery,
  type EvidenceSortKey,
} from "@/features/academic-management/curricular-references/api/query/use-curricular-evidences"
import {
  ManageComponentDialog,
  type ManageTarget,
} from "@/features/academic-management/curricular-references/components/statements/dialog-manage-component"
import {
  DeleteComponentDialog,
  type DeleteTarget,
} from "@/features/academic-management/curricular-references/components/statements/dialog-delete-component"
import { contarRotulo, enFrase, pluralizarRotulo } from "@/features/academic-management/curricular-references/utils/plural-label"
import type { CurricularReference } from "@/features/academic-management/curricular-references/api/types/curricular-reference"
import type { CurricularStatement } from "@/features/academic-management/curricular-references/api/types/statement"
import { useMenuPermission } from "@/features/navigation/api/use-menu-permission"
import { useOfflineWritable } from "@/lib/offline/outbox/hooks"

interface TabStatementsProps {
  reference: CurricularReference
}

const SEARCH_DELAY_MS = 300

function useDebounced(value: string) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), SEARCH_DELAY_MS)
    return () => clearTimeout(timer)
  }, [value])
  return debounced
}

const capitalize = (text: string) => (text ? text.charAt(0).toUpperCase() + text.slice(1) : text)

// Buscador siempre visible, como el del listado (InputGroup con lupa).
function SearchField({
  value,
  onChange,
  disabled,
  placeholder,
  className,
}: {
  value: string
  onChange: (value: string) => void
  disabled?: boolean
  placeholder: string
  className?: string
}) {
  return (
    <InputGroup className={cn("h-9 min-w-0 flex-1 rounded-full", className)}>
      <InputGroupAddon align="inline-start" className="ml-2">
        <MagnifyingGlassIcon className="text-muted-foreground size-4" />
      </InputGroupAddon>
      <InputGroupInput
        type="search"
        autoComplete="off"
        aria-label={placeholder}
        disabled={disabled}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="[&::-webkit-search-cancel-button]:appearance-none"
      />
    </InputGroup>
  )
}

// A.1.GES.2: gestor de contenido de [Nivel 1] y [Nivel 2]. Los rótulos salen siempre del referente.
export function TabStatements({ reference }: TabStatementsProps) {
  const { puedeEditar, puedeEliminar } = useMenuPermission("REFERENTES_CURRICULARES")
  // Sin red las escrituras se encolan o se bloquean según `useOfflineWritable`.
  const soloEnLinea = useOfflineWritable()
  const canWrite = puedeEditar && !soloEnLinea.disabled

  const level1 = reference.level1.trim()
  const level2 = reference.level2.trim()
  const l1 = enFrase(level1)
  const l2 = enFrase(level2)
  const sequences = pluralizarRotulo(reference.instrument)
  const executions = pluralizarRotulo(reference.executionLabel)

  // Filtros del panel izquierdo (Grado y Área son además el contexto de un [Nivel 1] nuevo).
  const hasAreas = reference.areas.length > 0
  const {
    data: grades = [],
    isPending: isGradesPending,
    isError: isGradesError,
    refetch: refetchGrades,
  } = useCurricularReferenceGradesQuery(reference.id)
  const [pickedGradeId, setPickedGradeId] = useState<number | null>(null)
  const [pickedAreaId, setPickedAreaId] = useState<number | null>(null)
  const gradeId = grades.some((grade) => grade.id === pickedGradeId) ? pickedGradeId : (grades[0]?.id ?? null)
  const areaId = reference.areas.some((area) => area.id === pickedAreaId) ? pickedAreaId : (reference.areas[0]?.id ?? null)
  const gradeName = grades.find((grade) => grade.id === gradeId)?.name
  const areaName = reference.areas.find((area) => area.id === areaId)?.name

  const [search, setSearch] = useState("")
  const debouncedSearch = useDebounced(search.trim())
  const [pickedStatementId, setPickedStatementId] = useState<number | null>(null)

  const filtersReady = !isGradesPending && (grades.length === 0 || gradeId != null)
  const {
    data: statements = [],
    isPending: isStatementsPending,
    isError: isStatementsError,
    error: statementsError,
    refetch: refetchStatements,
  } = useCurricularStatementsQuery(
    reference.id,
    { areaId: hasAreas ? areaId : null, gradeId, search: debouncedSearch },
    { enabled: filtersReady },
  )
  const selectedStatement: CurricularStatement | null =
    statements.find((statement) => statement.id === pickedStatementId) ?? statements[0] ?? null
  const numberOf = (statement: CurricularStatement) => statement.number ?? statements.indexOf(statement) + 1
  const selectedIndex = selectedStatement ? numberOf(selectedStatement) : 0

  // Nivel 2: búsqueda, orden y paginación en el servidor.
  const [evidenceSearch, setEvidenceSearch] = useState("")
  const debouncedEvidenceSearch = useDebounced(evidenceSearch.trim())
  const [evidenceSort, setEvidenceSort] = useState<TableSort<EvidenceSortKey>>(null)
  const [pageIndex, setPageIndex] = useState(0)
  const [pageSize, setPageSize] = useState(DEFAULT_EVIDENCES_STATE.pageSize)
  const sort = useMemo(
    () => (evidenceSort ? { key: evidenceSort.key, desc: evidenceSort.dir === "desc" } : DEFAULT_EVIDENCES_STATE.sort),
    [evidenceSort],
  )
  const {
    data: evidencesPage,
    isPending: isEvidencesPending,
    isPlaceholderData: isEvidencesPlaceholder,
    isError: isEvidencesError,
    error: evidencesError,
    refetch: refetchEvidences,
  } = useCurricularEvidencesQuery({
    statementId: selectedStatement?.id ?? null,
    search: debouncedEvidenceSearch,
    sort,
    pageIndex,
    pageSize,
  })
  const evidences = evidencesPage?.rows ?? []
  const totalEvidences = evidencesPage?.totalCount ?? 0
  const pageCount = evidencesPage?.pageCount ?? 1

  useEffect(() => {
    setPageIndex(0)
  }, [selectedStatement?.id, debouncedEvidenceSearch, evidenceSort])

  // Al eliminar lo único de la última página se vuelve a la anterior.
  const paginaVacia = evidencesPage?.rows.length === 0 && !isEvidencesPlaceholder && pageIndex > 0
  useEffect(() => {
    if (paginaVacia) setPageIndex((page) => Math.max(0, page - 1))
  }, [paginaVacia])

  const [manage, setManage] = useState<ManageTarget | null>(null)
  const [deleting, setDeleting] = useState<DeleteTarget | null>(null)
  const closeManage = useCallback(() => setManage(null), [])
  const closeDelete = useCallback(() => setDeleting(null), [])

  const gradeLabels = useMemo(() => Object.fromEntries(grades.map((grade) => [grade.id, nombreVisible(grade.name)])), [grades])
  const areaLabels = useMemo(
    () => Object.fromEntries(reference.areas.map((area) => [area.id, nombreVisible(area.name)])),
    [reference.areas],
  )
  const emptyContext = [gradeName ? nombreVisible(gradeName) : null, hasAreas && areaName ? nombreVisible(areaName) : null]
    .filter(Boolean)
    .join(" · ")

  // Un [Nivel 1] nuevo toma Grado y Área de los filtros: ambos deben tener valor.
  const sinGrados = !isGradesPending && !isGradesError && grades.length === 0
  const canAddStatement = filtersReady && gradeId != null && (!hasAreas || areaId != null)
  const areaLabel = reference.areaLabel.trim() || "Área o dimensión"
  const contextSuffix = emptyContext ? ` · ${emptyContext}` : ""

  const bloqueo = (level: string, usadoEn: string) =>
    `No se puede eliminar: ${articuloDefinidoRotulo(level)} ${enFrase(level)} ya se usó en ${usadoEn}. Puede inactivar${articuloDefinidoRotulo(level) === "la" ? "la" : "lo"}.`
  const statementBlocked = bloqueo(level1, sequences)
  const evidenceBlocked = bloqueo(level2, executions)

  function manageContext(target: ManageTarget, evidenceNumber?: number) {
    if (target.kind === "evidence") {
      return (
        <>
          {level2}
          {evidenceNumber != null ? ` ${evidenceNumber}` : ""} {deArticuloRotulo(level1)}{" "}
          <strong className="text-foreground">
            {level1} {selectedIndex}
          </strong>
          {contextSuffix}
        </>
      )
    }
    if (!target.item && emptyContext) {
      const fijos = [
        gradeName ? "el grado" : null,
        hasAreas && areaName ? `${articuloDefinidoRotulo(areaLabel)} ${enFrase(areaLabel)}` : null,
      ].filter(Boolean)
      return (
        <>
          Se agregará a <strong className="text-foreground">{emptyContext}</strong> (filtros elegidos). {capitalize(fijos.join(" y "))} no se{" "}
          {fijos.length > 1 ? "pueden" : "puede"} cambiar después.
        </>
      )
    }
    const editado = statements.find((statement) => statement.id === target.item?.id)
    const index = editado ? numberOf(editado) : 0
    return (
      <>
        {target.item ? (
          <strong className="text-foreground">
            {level1} {index}
          </strong>
        ) : (
          level1
        )}
        {contextSuffix}
      </>
    )
  }

  const [evidenceNumber, setEvidenceNumber] = useState<number | undefined>()

  return (
    <div className="flex flex-col gap-4">
      <div className={cn("grid grid-cols-1 gap-4", hasAreas && "md:grid-cols-2")}>
        <Field orientation="vertical" variant="outlined" className="w-full">
          <FieldLabel htmlFor="statement-grade">
            Grado<span className="text-red"> *</span>
          </FieldLabel>
          <ComboboxField
            items={gradeLabels}
            value={gradeId}
            onValueChange={(value) => setPickedGradeId(value == null ? null : (value as number))}
          >
            <ComboboxFieldTrigger id="statement-grade" size="sm" className="h-12 w-full [&_svg]:size-5">
              <ComboboxFieldValue placeholder="Seleccione" />
            </ComboboxFieldTrigger>
            <ComboboxFieldContent>
              {grades.map((grade) => (
                <ComboboxFieldItem key={grade.id} value={grade.id}>
                  {nombreVisible(grade.name)}
                </ComboboxFieldItem>
              ))}
            </ComboboxFieldContent>
          </ComboboxField>
        </Field>
        {hasAreas ? (
          <Field orientation="vertical" variant="outlined" className="w-full">
            <FieldLabel htmlFor="statement-area">
              {areaLabel}
              <span className="text-red"> *</span>
            </FieldLabel>
            <ComboboxField
              items={areaLabels}
              value={areaId}
              onValueChange={(value) => setPickedAreaId(value == null ? null : (value as number))}
            >
              <ComboboxFieldTrigger id="statement-area" size="sm" className="h-12 w-full [&_svg]:size-5">
                <ComboboxFieldValue placeholder="Seleccione" />
              </ComboboxFieldTrigger>
              <ComboboxFieldContent>
                {reference.areas.map((area) => (
                  <ComboboxFieldItem key={area.id} value={area.id}>
                    {nombreVisible(area.name)}
                  </ComboboxFieldItem>
                ))}
              </ComboboxFieldContent>
            </ComboboxField>
          </Field>
        ) : null}
      </div>
      <p className="text-muted-foreground -mt-2 text-xs">Los campos marcados con * son obligatorios.</p>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-[22rem_1fr]">
        <div className="flex min-w-0 flex-col gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <SearchField value={search} onChange={setSearch} placeholder={`Buscar ${l1}`} />
            <Button
              type="button"
              variant="fill"
              color="primary"
              size="sm"
              className="min-w-0 shrink"
              disabled={!canAddStatement || !canWrite}
              title={
                soloEnLinea.tooltip ??
                (canAddStatement
                  ? undefined
                  : sinGrados
                    ? "Los niveles de este referente no tienen grados."
                    : `Seleccione grado${hasAreas ? ` y ${enFrase(areaLabel)}` : ""} para agregar`)
              }
              onClick={() => setManage({ kind: "statement", item: null })}
            >
              <ControlPointIcon data-icon="inline-start" className="size-5 shrink-0" />
              <span className="truncate">Agregar {l1}</span>
            </Button>
          </div>

          <div className="flex max-h-[28rem] flex-col gap-2 overflow-y-auto pr-1">
            {!filtersReady || isStatementsPending ? (
              <>
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
              </>
            ) : (isStatementsError || isGradesError) && statements.length === 0 ? (
              <div role="alert" className="text-muted-foreground flex flex-col items-center gap-3 rounded-lg border p-4 text-center text-sm">
                <span className="break-words">
                  {statementsError ? getErrorMessage(statementsError) : "Ocurrió un error al cargar los datos."}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  color="neutral"
                  size="sm"
                  onClick={() => {
                    if (isGradesError) void refetchGrades()
                    void refetchStatements()
                  }}
                >
                  <ArrowCounterClockwiseIcon data-icon="inline-start" />
                  Reintentar
                </Button>
              </div>
            ) : statements.length === 0 ? (
              <p className="text-muted-foreground rounded-lg border p-4 text-center text-sm break-words">
                {debouncedSearch
                  ? "No hay resultados para la búsqueda."
                  : sinGrados
                    ? "Los niveles de este referente no tienen grados."
                    : `Aún no hay ${level1}${emptyContext ? ` para ${emptyContext}` : ""}. Use + Agregar ${l1} para crear ${articuloDefinidoRotulo(level1)} primer${terminacionRotulo(level1)}.`}
              </p>
            ) : (
              statements.map((statement) => {
                const number = numberOf(statement)
                const selected = statement.id === selectedStatement?.id
                const used = (statement.usosUnidades ?? 0) > 0
                return (
                  <div
                    key={statement.id}
                    role="button"
                    tabIndex={0}
                    aria-pressed={selected}
                    onClick={() => setPickedStatementId(statement.id)}
                    onKeyDown={(event) => {
                      if (event.target === event.currentTarget && (event.key === "Enter" || event.key === " ")) {
                        event.preventDefault()
                        setPickedStatementId(statement.id)
                      }
                    }}
                    className={cn(
                      "group flex cursor-pointer flex-col gap-2 rounded-lg border p-3 text-left text-sm transition-colors",
                      selected ? "border-primary bg-primary/5" : "border-border hover:bg-muted/40",
                      !statement.active && "text-muted-foreground",
                    )}
                  >
                    <p className="font-bold">
                      {level1} {number}
                    </p>
                    <p className="break-words whitespace-pre-line">{statement.text}</p>
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="soft" color={statement.active ? "success" : "neutral"}>
                        {statement.active ? "Activo" : "Inactivo"}
                      </Badge>
                      <div onClick={(event) => event.stopPropagation()} onKeyDown={(event) => event.stopPropagation()}>
                        <AccionesFila
                          etiqueta={`Acciones ${deArticuloRotulo(level1)} ${level1} ${number}`}
                          acciones={[
                            {
                              id: "editar",
                              label: `Editar ${l1}`,
                              icon: <PencilIcon />,
                              onSelect: () =>
                                setManage({
                                  kind: "statement",
                                  item: { id: statement.id, text: statement.text, active: statement.active, used },
                                }),
                              disabled: !canWrite,
                            },
                            {
                              id: "eliminar",
                              label: `Eliminar ${l1}`,
                              motivo: statement.canDelete === false ? statementBlocked : null,
                              icon: <TrashIcon />,
                              destructiva: true,
                              onSelect: () =>
                                setDeleting({ id: statement.id, kind: "statement", childCount: statement.evidenceCount }),
                              disabled: !puedeEliminar || soloEnLinea.disabled || statement.canDelete === false,
                            },
                          ]}
                        />
                      </div>
                    </div>
                    {used ? (
                      <p className="text-xs text-muted-foreground">
                        Usado en {contarRotulo(statement.usosUnidades ?? 0, reference.instrument)}: solo se puede inactivar.
                      </p>
                    ) : null}
                  </div>
                )
              })
            )}
          </div>
        </div>

        <div className="min-w-0 overflow-hidden rounded-lg border border-border">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-table-screen-title px-4 py-2">
            <p className="min-w-0 flex-1 truncate font-heading text-[17px] font-bold">
              {selectedStatement
                ? `${capitalize(pluralizarRotulo(l2))} ${deArticuloRotulo(level1)} ${level1} ${selectedIndex}`
                : capitalize(pluralizarRotulo(l2))}
            </p>
            <div className="flex min-w-0 flex-1 basis-72 items-center justify-end gap-2">
              <SearchField
                value={evidenceSearch}
                onChange={setEvidenceSearch}
                placeholder={`Buscar ${l2}`}
                disabled={selectedStatement == null}
                className="max-w-64"
              />
              <Button
                type="button"
                variant="fill"
                color="primary"
                size="sm"
                className="min-w-0 max-w-56"
                disabled={selectedStatement == null || !selectedStatement.active || !canWrite}
                title={
                  soloEnLinea.tooltip ??
                  (selectedStatement?.active === false
                    ? `${level1} ${selectedIndex}: está inactivo y no admite contenido nuevo.`
                    : undefined)
                }
                onClick={() => {
                  setEvidenceNumber(undefined)
                  setManage({ kind: "evidence", item: null })
                }}
              >
                <ControlPointIcon data-icon="inline-start" className="size-5 shrink-0" />
                <span className="truncate">Agregar {l2}</span>
              </Button>
            </div>
          </div>

          <div className="p-4">
            <EvidencesTable
              rows={evidences}
              pageSize={pageSize}
              levelLabel={level2}
              sort={evidenceSort}
              onSortChange={setEvidenceSort}
              isPending={selectedStatement != null && isEvidencesPending}
              isError={isEvidencesError && !evidencesPage}
              errorMessage={evidencesError ? getErrorMessage(evidencesError) : undefined}
              onRetry={refetchEvidences}
              emptyMessage={
                selectedStatement == null
                  ? `Elija ${articuloIndefinidoRotulo(level1)} ${l1} para ver sus ${pluralizarRotulo(l2)}.`
                  : debouncedEvidenceSearch
                    ? "No hay resultados para la búsqueda."
                    : `${capitalize(demostrativoRotulo(level1))} ${l1} aún no tiene ${pluralizarRotulo(l2)}. Use + Agregar ${l2} para crear ${articuloDefinidoRotulo(level2)} primer${terminacionRotulo(level2)}.`
              }
              canWrite={canWrite}
              canDelete={puedeEliminar && !soloEnLinea.disabled}
              blockedReason={evidenceBlocked}
              onEdit={(evidence) => {
                setEvidenceNumber(evidence.number)
                setManage({
                  kind: "evidence",
                  item: {
                    id: evidence.id,
                    text: evidence.text,
                    active: evidence.active,
                    used: (evidence.usosActividades ?? 0) > 0,
                  },
                })
              }}
              onDelete={(evidence) => setDeleting({ id: evidence.id, kind: "evidence" })}
            />
            {selectedStatement != null && totalEvidences > 0 && (
              <Pagination
                pageIndex={pageIndex}
                pageCount={pageCount}
                canPrev={pageIndex > 0}
                canNext={pageIndex < pageCount - 1}
                onPageChange={setPageIndex}
                totalCount={totalEvidences}
                pageSize={pageSize}
                onPageSizeChange={(size) => {
                  setPageSize(size)
                  setPageIndex(0)
                }}
              />
            )}
          </div>
        </div>
      </div>

      <ManageComponentDialog
        target={manage}
        onClose={closeManage}
        curricularReferenceId={reference.id}
        level1Label={level1}
        level2Label={level2}
        sequences={sequences}
        executions={executions}
        areaId={hasAreas ? areaId : null}
        gradeId={gradeId}
        statementId={selectedStatement?.id ?? null}
        context={manage ? manageContext(manage, evidenceNumber) : null}
        onCreatedStatement={setPickedStatementId}
      />

      <DeleteComponentDialog
        target={deleting}
        levelLabel={deleting?.kind === "evidence" ? level2 : level1}
        childLabel={level2}
        onClose={closeDelete}
        onDeleted={() => {
          if (deleting?.kind === "statement") setPickedStatementId(null)
        }}
      />
    </div>
  )
}
