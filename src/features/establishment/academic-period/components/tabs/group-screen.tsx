import { useState } from "react"
import { useSelector } from "@tanstack/react-form"
import { SUCCESS_MESSAGES } from "@/lib/success-messages"
import { FormDisabledProvider, useAppForm } from "@/lib/forms"
import { INCOMPLETE_FORM } from "@/lib/forms/messages"
import { getErrorMessage } from "@/lib/api-client"

import { TableScreenBody, TableScreenHeader } from "@/components/layout/table-screen"
import { NoticeOutlet, queueNotice, useNotify } from "@/components/notice/notice-context"
import { ConfirmDiscardDialog } from "@/components/confirm-discard-dialog"
import { NotaObligatorios } from "@/components/nota-obligatorios"
import { TituloConAyuda } from "@/components/titulo-con-ayuda"
import { MarcoOpciones } from "@/components/marco-opciones"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Field, FieldLabel } from "@/components/ui/field"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import {
  ArrowLeftIcon,
  CaretRightIcon,
  CheckIcon,
  FloppyDiskIcon,
  LockIcon,
  ProhibitIcon,
  SpinnerIcon,
  XIcon,
} from "@/components/ui/icons"

import type { ModoAsistencia } from "@/features/academic-management/asistencia/api/types/asistencia-diaria"
import {
  useCambiarModoAsistencia,
  useGrupoModoAsistenciaQuery,
} from "@/features/establishment/academic-period/api/query/use-grupo-modo-asistencia"
import { useListaValores } from "@/features/coverage/shared/api/use-lista-valores"
import { useAssignmentTeachersQuery } from "@/features/establishment/academic-period/api/query/use-assignment-teachers"
import { useAcademicAssignmentsQuery } from "@/features/establishment/academic-period/api/query/use-academic-assignments"
import { useCreateGradeGroup } from "@/features/establishment/academic-period/api/mutations/create-grade-group"
import { useUpdateGradeGroup } from "@/features/establishment/academic-period/api/mutations/update-grade-group"
import { useJornadasQuery, useMetodologiasQuery } from "@/features/establishment/academic-period/api/query/catalogos-lista-valor"
import { usePredeterminadoQuery } from "@/features/establishment/academic-period/api/query/fetch-select-category"
import { useAcademicPeriodQuery } from "@/features/establishment/academic-period/api/query/use-academic-period"
import { useGradeCupoContratadoQuery } from "@/features/establishment/academic-period/api/query/use-grade-cupo-contratado"
import {
  cupoMaximoWarning,
  useGradeMaximoGrupoQuery,
} from "@/features/establishment/academic-period/api/query/use-grade-maximo-grupo"
import type { Grade } from "@/features/establishment/academic-period/api/types/grade"
import type { GradeGroup } from "@/features/establishment/academic-period/api/types/grade-group"
import { gradeGroupFormSchema, type GradeGroupFormValues } from "@/features/establishment/academic-period/api/schema"
import { DeleteGradeGroupDialog } from "@/features/establishment/academic-period/components/dialogs/dialog-delete-grade-group"
import {
  GroupSchedule,
  type GroupScheduleSource,
} from "@/features/establishment/academic-period/components/fields/group-schedule"
import { PERIOD_TAB_TRIGGER } from "@/features/establishment/academic-period/components/scroll-tabs-list"
import { formValuesEqual } from "@/features/establishment/academic-period/utils/form-values-equal"
import { toPeriodTitle } from "@/features/establishment/academic-period/utils/period-title"
import {
  PeriodReadOnlyNotice,
  usePeriodReadOnly,
} from "@/features/establishment/academic-period/utils/period-read-only"
import { toPeriodoLongTextInput } from "@/features/establishment/academic-period/utils/text-input"

const FORM_ID = "grade-group-form"

interface GroupScreenProps {
  academicPeriodId: number
  grade: Grade
  // undefined = grupo nuevo.
  group?: GradeGroup
  onBackToGrades: () => void
  onBackToGrade: () => void
  onCreated: (id: number) => void
}

// Pantalla del grupo (Sección 5.3, Reglas 18, 55, 56, 108 y 117): los datos del
// grupo arriba, con Eliminar, Cancelar y Guardar en la cabecera, y la pestaña
// Horario debajo (sin Eliminar ni pestaña hasta el primer guardado).
export function GroupScreen({
  academicPeriodId,
  grade,
  group,
  onBackToGrades,
  onBackToGrade,
  onCreated,
}: GroupScreenProps) {
  const isEditing = group != null
  const { notify } = useNotify()
  const { readOnly } = usePeriodReadOnly()

  const { data: period } = useAcademicPeriodQuery(academicPeriodId)
  const { data: metodologiaOptions = [] } = useMetodologiasQuery()
  const { data: jornadas = [] } = useJornadasQuery()
  const { data: metodologiaPredeterminada } = usePredeterminadoQuery("MODELO_PEDAGOGICO")
  // El grupo hereda la jornada del período y no se cambia.
  const jornadaName = jornadas.find((j) => j.id === period?.config.jornadaId)?.name ?? group?.jornada ?? ""
  const subtitle = period ? toPeriodTitle(period, jornadaName) : ""

  const { data: assignmentTeachers } = useAssignmentTeachersQuery({
    academicPeriodId,
    sorting: [],
    pageIndex: 0,
    pageSize: 200,
  })
  const teachers = assignmentTeachers?.rows ?? []
  // Regla 110: solo se muestra si el establecimiento es oferente; 0 si no se ha definido.
  const { data: cupoContratadoInfo } = useGradeCupoContratadoQuery(grade.id, true)
  const cupoContratado = group ? (cupoContratadoInfo?.porGrupo.get(group.id) ?? 0) : 0
  // Regla 56: máximo por grupo de la entidad territorial (advierte, no bloquea).
  const { data: maximoGrupo } = useGradeMaximoGrupoQuery(grade.id)
  // Regla 108: asignaciones de otros Responsables de enseñanza en el grupo.
  const { data: assignments = [] } = useAcademicAssignmentsQuery(isEditing ? academicPeriodId : undefined)

  const defaultValues: GradeGroupFormValues = group
    ? {
        codigo: group.codigo,
        directorId: group.directorId,
        dictaTodas: group.dictaTodas ?? false,
        metodologia: group.metodologia ?? "",
        cupo: group.cupo ?? Number.NaN,
      }
    : {
        codigo: "",
        directorId: null,
        dictaTodas: false,
        // Metodología arranca en el predeterminado de Listas valor (si hay).
        metodologia: metodologiaPredeterminada?.valor ?? "",
        // El Cupo inicia vacío (Regla 56).
        cupo: Number.NaN,
      }

  // Regla 117: el modo va aparte del grupo (GET/PATCH /grupos/:ID/modo-asistencia).
  const { data: modoActual } = useGrupoModoAsistenciaQuery(group?.id, isEditing)
  const modoInicial: ModoAsistencia = modoActual?.modo ?? "POR_CLASE"
  const [modo, setModo] = useState<ModoAsistencia | null>(null)
  const modoElegido = modo ?? modoInicial
  const modoBloqueado = Boolean(modoActual?.bloqueado)
  const cambiarModo = useCambiarModoAsistencia()
  const { data: modosAsistencia = [] } = useListaValores("MODO_ASISTENCIA")

  /** Tras guardar el grupo: el modo solo se manda si cambió. El grupo ya quedó guardado aunque falle. */
  async function guardarModo(grupoId: number, base: ModoAsistencia): Promise<string | null> {
    if (modoElegido === base) return null
    try {
      await cambiarModo.mutateAsync({ grupoId, modo: modoElegido })
      return null
    } catch (error) {
      return getErrorMessage(error)
    }
  }

  const createGradeGroup = useCreateGradeGroup()
  const updateGradeGroup = useUpdateGradeGroup()
  const isSaving = createGradeGroup.isPending || updateGradeGroup.isPending || cambiarModo.isPending

  const form = useAppForm({
    defaultValues,
    validators: { onSubmit: gradeGroupFormSchema },
    onSubmitInvalid: () => notify(INCOMPLETE_FORM, { variant: "error" }),
    onSubmit: async ({ value, formApi }) => {
      const values = {
        ...value,
        codigo: value.codigo.trim(),
        dictaTodas: value.directorId != null && value.dictaTodas,
        jornada: jornadaName,
      }
      try {
        if (!isEditing) {
          // El grupo nace Por clase: si eligió Diaria se cambia con el id devuelto.
          const { id } = await createGradeGroup.mutateAsync({ ...values, gradeId: grade.id })
          const errorModo = await guardarModo(id, "POR_CLASE")
          queueNotice(
            errorModo
              ? `Se agregó el grupo, pero no se cambió el modo de asistencia: ${errorModo}`
              : `${SUCCESS_MESSAGES.gradeGroup.created} Ahora puede armar su horario.`,
            errorModo ? { variant: "error" } : undefined,
          )
          onCreated(id)
          return
        }
        const result = await updateGradeGroup.mutateAsync({ id: group.id, values })
        if (result.status === "error") {
          notify(result.message, { variant: "error" })
          return
        }
        const errorModo = await guardarModo(group.id, modoInicial)
        formApi.reset(value)
        setModo(null)
        if (errorModo) {
          notify(`Se guardó el grupo, pero no se cambió el modo de asistencia: ${errorModo}`, { variant: "error" })
          return
        }
        notify(SUCCESS_MESSAGES.gradeGroup.updated)
      } catch (error) {
        notify(getErrorMessage(error), { variant: "error" })
      }
    },
  })

  const directorId = useSelector(form.store, (s) => s.values.directorId)
  // Guardar solo con cambios; sin cambios, «Cerrar» en lugar de «Cancelar» (reglas de UI).
  const formChanged = useSelector(form.store, (s) => !formValuesEqual(s.values, defaultValues))
  const hayCambios = formChanged || modoElegido !== modoInicial
  function descartarCambios() {
    form.reset(defaultValues)
    setModo(null)
  }
  const cupo = useSelector(form.store, (s) => s.values.cupo)
  const cupoWarning = cupoMaximoWarning(cupo, maximoGrupo)

  // Regla 108: la casilla no se marca si otros tienen asignaciones en el grupo.
  const [blockedByOthers, setBlockedByOthers] = useState<typeof assignments>([])
  function othersAssignments() {
    if (!group) return []
    return assignments.filter(
      (a) => a.groupId === group.id && a.status === "A" && a.funcionarioId !== String(directorId),
    )
  }

  const [confirmDiscard, setConfirmDiscard] = useState<null | (() => void)>(null)
  function guardedBack(go: () => void) {
    if (isSaving) return
    if (hayCambios) {
      setConfirmDiscard(() => go)
      return
    }
    go()
  }

  const title = isEditing ? `Grupo ${group.codigo}` : "Nuevo grupo"
  // El horario del grado si lo personaliza; si no, el de la jornada (Regla 87).
  const schedule: GroupScheduleSource = grade.personalizarHorario
    ? {
        startTime: grade.horaInicio ?? "",
        endTime: grade.horaFin ?? "",
        blocks: grade.bloques ?? null,
        breaks: grade.recesos ?? [],
      }
    : {
        startTime: period?.config.scheduleStartTime ?? "",
        endTime: period?.config.scheduleEndTime ?? "",
        blocks: period?.config.defaultBlocksCount ?? null,
        breaks: period?.config.breaks ?? [],
      }

  return (
    <>
      <TableScreenHeader>
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border bg-table-screen-title px-(--screen-spacing) py-4">
          {/* Una sola línea, como el prototipo (E.4.GRA.GRU.1): miga › título y el período en una etiqueta. */}
          <div className="flex min-w-0 flex-wrap items-center gap-x-1 gap-y-1">
            <nav aria-label="Ruta" className="flex items-center gap-0.5 text-base text-muted-foreground">
              <button
                type="button"
                onClick={() => guardedBack(onBackToGrades)}
                className="inline-flex items-center gap-0.5 hover:text-foreground focus-visible:underline focus-visible:outline-none"
              >
                Grados
                <CaretRightIcon className="size-4" aria-hidden />
              </button>
              <button
                type="button"
                onClick={() => guardedBack(onBackToGrade)}
                className="inline-flex items-center gap-0.5 hover:text-foreground focus-visible:underline focus-visible:outline-none"
              >
                {grade.nombre}
                <CaretRightIcon className="size-4" aria-hidden />
              </button>
            </nav>
            <h1 className="font-heading truncate text-lg font-bold">{title}</h1>
            {subtitle && (
              <Badge variant="soft" color="info" className="ml-2">
                {/* En un nodo: el Badge pasa a minúsculas el texto suelto. */}
                <span>{subtitle}</span>
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-2">
            {isEditing && !readOnly && (
              <>
                <DeleteGradeGroupDialog
                  gradeGroup={group}
                  gradeName={grade.nombre}
                  variant="button"
                  onDeleted={onBackToGrade}
                />
                <span aria-hidden className="mx-1 h-6 w-px bg-border" />
              </>
            )}
            <Button
              size="sm"
              variant="outline"
              color="neutral"
              disabled={isSaving}
              onClick={() => (!readOnly && hayCambios ? descartarCambios() : onBackToGrade())}
            >
              {readOnly ? <ArrowLeftIcon data-icon="inline-start" /> : <XIcon data-icon="inline-start" />}
              {readOnly ? "Volver" : hayCambios ? "Cancelar" : "Cerrar"}
            </Button>
            {!readOnly && (
              <Button size="sm" color="primary" type="submit" form={FORM_ID} disabled={isSaving || !hayCambios} aria-busy={isSaving}>
                {isSaving ? (
                  <SpinnerIcon data-icon="inline-start" className="animate-spin" />
                ) : (
                  <FloppyDiskIcon data-icon="inline-start" />
                )}
                {isSaving ? "Guardando…" : "Guardar"}
              </Button>
            )}
          </div>
        </div>
      </TableScreenHeader>

      <TableScreenBody contentClassName="flex flex-col gap-4">
        <NoticeOutlet />
        <PeriodReadOnlyNotice what="el grupo" />

        <FormDisabledProvider disabled={readOnly}>
          <form
            id={FORM_ID}
            onSubmit={(e) => {
              e.preventDefault()
              form.handleSubmit()
            }}
          >
            {!readOnly && <NotaObligatorios className="mb-4" />}
            <div>
              <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2 lg:grid-cols-4">
                <form.AppField name="codigo">
                  {(field) => (
                    <field.TextField
                      label="Grupo"
                      transform={toPeriodoLongTextInput}
                      required
                      maxLength={10}
                      showCounter
                      placeholder="Agregar"
                    />
                  )}
                </form.AppField>

                <Field variant="outlined">
                  <FieldLabel htmlFor="grade-group-jornada">
                    Jornada<span data-required-mark="">*</span>
                  </FieldLabel>
                  <InputGroup className="h-10 rounded-sm border border-input bg-muted/50 px-3">
                    <InputGroupInput
                      id="grade-group-jornada"
                      readOnly
                      disabled
                      className="px-0"
                      value={jornadaName}
                      placeholder="Definida en el período académico"
                    />
                    <InputGroupAddon align="inline-end">
                      <LockIcon className="size-4 text-muted-foreground" aria-label="Solo lectura" />
                    </InputGroupAddon>
                  </InputGroup>
                </Field>

                <form.AppField name="metodologia">
                  {(field) => (
                    <field.SelectField
                      label="Metodología"
                      required
                      placeholder="Seleccione"
                      options={metodologiaOptions.map((o) => ({ value: o.key, label: o.label }))}
                    />
                  )}
                </form.AppField>

                <div className={cupoWarning ? "[&_[data-slot=input]]:border-orange" : undefined}>
                  <form.AppField name="cupo">
                    {(field) => (
                      <field.NumberField
                        label="Cupo"
                        required
                        ayuda="De 1 a 99; no puede ser menor que el Cupo contratado, que los matriculados del grupo ni que las reservas y matrículas del grado."
                        valueAs="number"
                        maxDigits={2}
                        placeholder="Agregar"
                        // Regla 56: advierte sin bloquear; recortada a dos líneas, completa al pasar el mouse.
                        description={
                          cupoWarning ? (
                            <Tooltip>
                              <TooltipTrigger
                                render={<p className="line-clamp-2 text-left text-sm text-orange" />}
                              >
                                {cupoWarning}
                              </TooltipTrigger>
                              <TooltipContent className="max-w-80">{cupoWarning}</TooltipContent>
                            </Tooltip>
                          ) : undefined
                        }
                      />
                    )}
                  </form.AppField>
                </div>

                {cupoContratadoInfo?.oferente && (
                  <Field variant="outlined">
                    <FieldLabel htmlFor="grade-group-cupo-contratado">
                      <TituloConAyuda
                        titulo="Cupo contratado"
                        ayuda="Solo en establecimientos oferentes de cupo contratado. Lo define el Administrador territorial desde Cobertura Educativa."
                      />
                    </FieldLabel>
                    <InputGroup className="h-10 rounded-sm border border-input bg-muted/50 px-3">
                      <InputGroupInput placeholder="Agregar"
                        id="grade-group-cupo-contratado"
                        readOnly
                        disabled
                        className="px-0"
                        value={String(cupoContratado)}
                      />
                      <InputGroupAddon align="inline-end">
                        <LockIcon className="size-4 text-muted-foreground" aria-label="Solo lectura" />
                      </InputGroupAddon>
                    </InputGroup>
                  </Field>
                )}

                <form.AppField
                  name="directorId"
                  listeners={{
                    // Sin responsable la casilla no aplica (Regla 108).
                    onChange: ({ value }) => {
                      if (value == null) form.setFieldValue("dictaTodas", false)
                    },
                  }}
                >
                  {(field) => (
                    <field.SelectField
                      label="Responsable de grupo"
                      emptyValue={null}
                      placeholder="Sin designar"
                      clearable
                      description={
                        period
                          ? `Responsables de enseñanza de ${period.sedeName}${jornadaName ? ` · ${jornadaName}` : ""}.`
                          : undefined
                      }
                      options={teachers.map((t) => ({ value: t.id, label: t.name }))}
                    />
                  )}
                </form.AppField>

                <form.AppField
                  name="dictaTodas"
                  listeners={{
                    onChange: ({ value }) => {
                      if (!value) return
                      const others = othersAssignments()
                      if (others.length === 0) return
                      // Se deja sin marcar y se explica por qué.
                      setBlockedByOthers(others)
                      form.setFieldValue("dictaTodas", false)
                    },
                  }}
                >
                  {(field) => (
                    <div className="flex items-center sm:col-span-2 sm:pt-3">
                      <field.CheckboxField
                        label="El Responsable de grupo dicta todas las asignaturas del plan"
                        ayuda="Al Guardar, queda con una asignación por cada asignatura del plan de estudio del grado, y las sigue al agregar o quitar asignaturas del plan o cambiar el Responsable de grupo. Desmarcada, las asignaciones se hacen a mano en la pestaña Asignaciones académicas."
                        disabled={directorId == null}
                      />
                    </div>
                  )}
                </form.AppField>

                {/* Regla 117: opciones de la lista MODO_ASISTENCIA; solo lectura si ya hay asistencia en el período en curso. */}
                <div className="sm:col-span-2">
                  <MarcoOpciones
                    id="grade-group-modo-asistencia"
                    label="Modo de registro de asistencia"
                    required
                    ayuda="Por clase: cada Responsable de enseñanza registra la asistencia de su clase. Diaria: el Responsable de grupo la registra una vez por día para todo el grupo y el grupo no tiene sesiones por clase."
                    descripcion={
                      modoBloqueado
                        ? undefined
                        : "Por defecto, Por clase. Solo se cambia si el grupo no tiene asistencia registrada en el Período de Evaluación en curso."
                    }
                  >
                    {(() => {
                      const radios = (
                        <RadioGroup
                          value={modoElegido}
                          disabled={modoBloqueado || readOnly}
                          onValueChange={(v) => setModo(v as ModoAsistencia)}
                          aria-labelledby="grade-group-modo-asistencia-label"
                        >
                          {modosAsistencia.map((op) => (
                            <label key={op.value} className="flex items-center gap-2 text-sm">
                              <RadioGroupItem value={op.value} disabled={modoBloqueado || readOnly} />
                              {op.label}
                            </label>
                          ))}
                        </RadioGroup>
                      )
                      if (!modoBloqueado) return radios
                      return (
                        <Tooltip>
                          <TooltipTrigger render={<span className="flex items-center gap-2 text-muted-foreground" />}>
                            {radios}
                            <LockIcon className="size-4" aria-label="Solo lectura" />
                          </TooltipTrigger>
                          <TooltipContent className="max-w-72">
                            {modoActual?.motivo ?? "El grupo ya tiene asistencia registrada en este período de evaluación."}
                          </TooltipContent>
                        </Tooltip>
                      )
                    })()}
                  </MarcoOpciones>
                </div>
              </div>
            </div>
          </form>
        </FormDisabledProvider>

        {isEditing && (
          <Tabs defaultValue="horario" className="w-full min-w-0">
            <TabsList className="h-11 w-full justify-start gap-4 border-b border-border p-0">
              <TabsTrigger value="horario" className={PERIOD_TAB_TRIGGER}>
                Horario
              </TabsTrigger>
            </TabsList>
            <TabsContent value="horario" className="pt-4">
              <GroupSchedule
                key={group.id}
                gradeId={grade.id}
                academicPeriodId={academicPeriodId}
                group={group}
                schedule={schedule}
              />
            </TabsContent>
          </Tabs>
        )}

        <AlertDialog open={blockedByOthers.length > 0} onOpenChange={(o) => !o && setBlockedByOthers([])}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle className="flex items-start gap-2">
                <ProhibitIcon className="mt-0.5 size-6 shrink-0 text-red" aria-hidden />
                No se puede marcar la casilla
              </AlertDialogTitle>
              <AlertDialogDescription render={<div />}>
                <p>
                  El grupo <strong>{group?.codigo}</strong> tiene {blockedByOthers.length}{" "}
                  {blockedByOthers.length === 1 ? "asignación" : "asignaciones"} de otros Responsables de
                  enseñanza:
                </p>
                <ul className="list-disc pl-5">
                  {blockedByOthers.map((a) => (
                    <li key={a.id}>
                      {a.docente} · {a.asignatura}
                    </li>
                  ))}
                </ul>
                <p>Elimínelas primero en la pestaña Asignaciones académicas.</p>
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogAction onClick={() => setBlockedByOthers([])}>
                <CheckIcon data-icon="inline-start" />
                Entendido
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <ConfirmDiscardDialog
          open={confirmDiscard != null}
          onOpenChange={(o) => !o && setConfirmDiscard(null)}
          onConfirm={() => {
            const go = confirmDiscard
            setConfirmDiscard(null)
            go?.()
          }}
        />
      </TableScreenBody>
    </>
  )
}
