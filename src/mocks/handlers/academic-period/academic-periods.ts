// src/features/academic-periods/api/mocks/academic-periods.handlers.ts

import { http, HttpResponse, delay } from "msw"
import {
  academicPeriodConfigsDb,
  academicPeriodsDb,
  sedesLookup,
} from "../../db/academic-period/academic-periods"
import { academicPeriodStatusesDb } from "../../db/academic-period/academic-period-statuses"
import { jornadasDb } from "../../db/academic-period/jornadas"
import { ENROLLMENT_MODALITIES, getModalityCycles } from "@/features/establishment/academic-period/api/schema"
import { formatDateValue } from "@/lib/date-value"
import {
  fromRecesosRows,
  toRecesosBody,
} from "@/features/establishment/academic-period/utils/recesos"
import { tableOperationChangesDb, tableOperationsDb } from "@/mocks/db/table-operations"
import type { OperationChange, TableOperation } from "@/features/administration/audits/api/types/audit-table"
import type {
  AcademicPeriod,
  AcademicPeriodConfig,
  AcademicPeriodsQueryRequest,
  CreateAcademicPeriodBody,
  CreateAcademicPeriodRequest,
  EnrollmentModality,
  ExportFormat,
  ExportResult,
  UpdateAcademicPeriodRequest,
} from "@/features/establishment/academic-period/api/types/academic-period"

type PreviousCycleRequest = Pick<
  CreateAcademicPeriodRequest,
  "FK_SEDE" | "FK_JORNADA" | "FECHA_INICIO" | "MODALIDAD_MATRICULA" | "CICLO"
>

// Ciclo − 1 de la misma Sede + Año (de la fecha de inicio) + Jornada + Modalidad.
function findPreviousCycle(body: PreviousCycleRequest): AcademicPeriod | undefined {
  const year = String(body.FECHA_INICIO ?? "").slice(0, 4)
  return academicPeriodsDb.find((p) => {
    const config = academicPeriodConfigsDb.find((c) => c.academicPeriodId === p.id)
    return (
      String(p.sedeId) === String(body.FK_SEDE) &&
      p.startDate.slice(0, 4) === year &&
      config?.jornadaId === Number(body.FK_JORNADA) &&
      config?.enrollmentModality === body.MODALIDAD_MATRICULA &&
      config?.cycle === Number(body.CICLO) - 1
    )
  })
}

const EXPORT_FORMAT_LABELS: Record<ExportFormat, string> = {
  pdf: "PDF",
  excel: "Excel",
}

// El front manda el body PLANO con las llaves de `fn_periodo_crear`. El mock
// mantiene su modelo interno (periodo + config), así que aquí revertimos ese
// shaping: llaves UPPER_SNAKE → campos del dominio, "S"/"N" → boolean y
// `RECESOS` → `breaks[]`.
function fromCreateRequest(body: CreateAcademicPeriodRequest): {
  period: Pick<
    AcademicPeriod,
    | "sedeId"
    | "previousPeriodId"
    | "startDate"
    | "endDate"
    | "enrollmentDeadline"
  >
  config: Omit<AcademicPeriodConfig, "academicPeriodId">
} {
  return {
    period: {
      sedeId: String(body.FK_SEDE),
      previousPeriodId: body.FK_PERIODO_ANTERIOR,
      startDate: body.FECHA_INICIO,
      endDate: body.FECHA_FIN,
      enrollmentDeadline: body.FECHA_LIMITE_MATRICULA,
    },
    config: {
      jornadaId: body.FK_JORNADA,
      reservationEnabled: body.RESERVA === "S",
      defaultBlocksCount: body.BLOQUES_POR_DEFECTO,
      scheduleStartTime: body.HORA_INICIO,
      scheduleEndTime: body.HORA_FIN,
      breaks: fromRecesosRows(body.RECESOS),
      enrollmentModality: body.MODALIDAD_MATRICULA ?? "ANUAL",
      cycle: body.CICLO ?? 1,
    },
  }
}

function applyFilters(
  rows: AcademicPeriod[],
  filters: AcademicPeriodsQueryRequest["filters"]
): AcademicPeriod[] {
  return rows.filter((row) => {
    if (
      filters.sedeName &&
      !row.sedeName.toLowerCase().includes(filters.sedeName.toLowerCase())
    ) {
      return false
    }
    if (filters.schoolYearId && row.schoolYearId !== filters.schoolYearId) {
      return false
    }
    if (
      filters.statusId?.length &&
      (row.statusId == null || !filters.statusId.includes(row.statusId))
    ) {
      return false
    }
    if (filters.sedeId && Number(row.sedeId) !== filters.sedeId) {
      return false
    }
    // Jornada y modalidad viven en la config, igual que en el back (TPERIODO_ACADEMICO).
    const config = academicPeriodConfigsDb.find((c) => c.academicPeriodId === row.id)
    if (filters.jornadaId && config?.jornadaId !== filters.jornadaId) {
      return false
    }
    if (
      filters.enrollmentModality &&
      (config?.enrollmentModality ?? "ANUAL") !== filters.enrollmentModality
    ) {
      return false
    }
    return true
  })
}

function sortValue(row: AcademicPeriod, id: string) {
  return row[id as keyof AcademicPeriod]
}

function applySorting(
  rows: AcademicPeriod[],
  sorting: AcademicPeriodsQueryRequest["sorting"]
): AcademicPeriod[] {
  if (!sorting.length) return rows
  const [{ id, desc }] = sorting
  const sorted = [...rows].sort((a, b) => {
    const av = sortValue(a, id)
    const bv = sortValue(b, id)
    if (av === bv) return 0
    if (av == null) return -1
    if (bv == null) return 1
    return av > bv ? 1 : -1
  })
  return desc ? sorted.reverse() : sorted
}

// Regla 15: el estado sale de las fechas (antes del inicio, Inscripciones).
function statusByDates(startDate: string, endDate: string) {
  const today = formatDateValue(new Date())
  const key = today < startDate ? "I" : today > endDate ? "C" : "A"
  return academicPeriodStatusesDb.find((s) => s.key === key)!
}

function toMinutes(value: string) {
  const [h, m] = value.split(":").map(Number)
  return h * 60 + m
}

function validationError(message: string) {
  return HttpResponse.json({ status: "error", message }, { status: 409 })
}

// Reglas 14, 27, 28 y 29 tal como las aplicaría `fn_periodo_crear/actualizar`.
function validatePeriod(
  body: CreateAcademicPeriodRequest,
  excludeId: number | null
): string | null {
  const { FECHA_INICIO: start, FECHA_FIN: end } = body
  if (start && end && end <= start) {
    return "El Fin del período académico debe ser posterior al Inicio."
  }
  if (end && body.FECHA_LIMITE_MATRICULA && body.FECHA_LIMITE_MATRICULA > end) {
    return "La Fecha límite de matrícula no puede ser posterior al Fin del período académico."
  }
  if (body.HORA_INICIO && body.HORA_FIN && body.HORA_FIN <= body.HORA_INICIO) {
    return "La Hora final debe ser posterior a la Hora inicio."
  }
  const recesos = body.RECESOS ?? []
  const nameOf = (i: number) => recesos[i].label
  for (let i = 0; i < recesos.length; i++) {
    const r = recesos[i]
    if (r.location === "BLOQUE" && body.BLOQUES_POR_DEFECTO != null && (r.afterBlock ?? 0) > body.BLOQUES_POR_DEFECTO) {
      return `El receso ${nameOf(i)} va después del bloque ${r.afterBlock}, pero la jornada tiene ${body.BLOQUES_POR_DEFECTO} bloques. Corrija su ubicación.`
    }
    const j = recesos.findIndex(
      (o, k) => k < i && o.location === r.location && o.afterBlock === r.afterBlock
    )
    if (j !== -1) {
      return `Los recesos ${nameOf(j)} y ${nameOf(i)} tienen la misma ubicación.`
    }
  }
  if (body.HORA_INICIO && body.HORA_FIN) {
    const total = recesos.reduce((sum, r) => sum + r.durationMinutes, 0)
    if (total >= toMinutes(body.HORA_FIN) - toMinutes(body.HORA_INICIO)) {
      return `Los recesos suman ${total} minutos y no dejan tiempo para los bloques de la jornada.`
    }
  }

  const modality = body.MODALIDAD_MATRICULA ?? "ANUAL"
  const cycle = body.CICLO ?? 1
  if (cycle < 1 || cycle > getModalityCycles(modality)) {
    return `El ciclo debe estar entre 1 y ${getModalityCycles(modality)}.`
  }

  const year = start ? start.slice(0, 4) : null
  const siblings = academicPeriodsDb.filter((p) => {
    if (p.id === excludeId || String(p.sedeId) !== String(body.FK_SEDE)) return false
    if (year && String(p.schoolYearId) !== year) return false
    const c = academicPeriodConfigsDb.find((x) => x.academicPeriodId === p.id)
    return c?.jornadaId === body.FK_JORNADA && c.enrollmentModality === modality
  })
  for (const p of siblings) {
    const c = academicPeriodConfigsDb.find((x) => x.academicPeriodId === p.id)!
    if (c.cycle === cycle) {
      const sede = sedesLookup.find((s) => s.id === Number(body.FK_SEDE))
      const jornada = jornadasDb.find((j) => j.id === body.FK_JORNADA)
      const label = ENROLLMENT_MODALITIES.find((m) => m.value === modality)?.label
      return `Ya existe un período académico para ${sede?.name ?? "la sede"} · ${year} · ${jornada?.name ?? ""} · ${label} · Ciclo ${cycle}.`
    }
    // Ciclos en orden y sin cruzarse.
    const overlaps = start <= p.endDate && p.startDate <= end
    const outOfOrder = c.cycle < cycle ? start <= p.endDate : end >= p.startDate
    if (start && end && (overlaps || outOfOrder)) {
      return `Las fechas se cruzan con el ciclo ${c.cycle} de la misma modalidad.`
    }
  }
  return null
}

export const academicPeriodsHandlers = [
  http.post("/api/eval-col/periodos-academicos/query", async ({ request }) => {
    await delay(250)
    // Body plano UPPER_SNAKE (igual que el endpoint real); se revierte al shape
    // interno de filtros/orden que ya usan applyFilters/applySorting.
    const body = (await request.json()) as {
      FK_SEDE: number | null
      NOMBRE_SEDE: string | null
      ANO: string | null
      FK_ESTADO: number | null
      FK_JORNADA: number | null
      MODALIDAD: EnrollmentModality | null
      PAGEINDEX: number
      PAGESIZE: number
      SORT_BY: string | null
      SORT_DIR: "asc" | "desc" | null
    }
    const filters: AcademicPeriodsQueryRequest["filters"] = {
      sedeName: body.NOMBRE_SEDE ?? undefined,
      schoolYearId: body.ANO != null ? Number(body.ANO) : undefined,
      statusId: body.FK_ESTADO != null ? [body.FK_ESTADO] : undefined,
      sedeId: body.FK_SEDE ?? undefined,
      jornadaId: body.FK_JORNADA ?? undefined,
      enrollmentModality: body.MODALIDAD ?? undefined,
    }
    const sorting: AcademicPeriodsQueryRequest["sorting"] = body.SORT_BY
      ? [{ id: body.SORT_BY, desc: body.SORT_DIR === "desc" }]
      : []
    const pageIndex = body.PAGEINDEX
    const pageSize = body.PAGESIZE

    const filtered = applySorting(applyFilters(academicPeriodsDb, filters), sorting)
    const totalCount = filtered.length
    const start = pageIndex * pageSize
    // Devuelve el MISMO shape crudo que el endpoint real (snake_case, códigos y
    // `total_count` por fila, sin envelope); el front lo mapea/enveuelve.
    const rows = filtered.slice(start, start + pageSize).map((row) => {
      const config = academicPeriodConfigsDb.find(
        (c) => c.academicPeriodId === row.id
      )
      return {
        id: row.id,
        sede_id: Number(row.sedeId),
        sede_name: row.sedeName,
        school_year_id: row.schoolYearId,
        school_year_name: String(row.schoolYearId),
        status_id: row.statusId ?? null,
        status: row.status,
        status_name: row.statusName ?? row.status,
        start_date: row.startDate,
        end_date: row.endDate,
        enrollment_deadline: row.enrollmentDeadline,
        name: row.name,
        jornada_id: config?.jornadaId ?? null,
        jornada_name:
          jornadasDb.find((j) => j.id === config?.jornadaId)?.name ?? "",
        enrollment_modality: config?.enrollmentModality ?? "ANUAL",
        cycle: config?.cycle ?? 1,
        recesos: toRecesosBody(config?.breaks),
        reserva: config?.reservationEnabled ? "S" : "N",
        default_blocks_count: config?.defaultBlocksCount ?? 0,
        schedule_start_time: config?.scheduleStartTime ?? null,
        schedule_end_time: config?.scheduleEndTime ?? null,
        reopened_until: row.reopenedUntil ?? null,
        total_count: totalCount,
      }
    })

    return HttpResponse.json({ rows })
  }),

  http.post("/api/academic-periods/export", async ({ request }) => {
    await delay(600)
    const { ids, format } = (await request.json()) as {
      ids: number[]
      format: ExportFormat
    }
    return HttpResponse.json<ExportResult>({
      status: "ok",
      message: `${ids.length} periodo(s) exportado(s) a ${EXPORT_FORMAT_LABELS[format]}.`,
    })
  }),

  http.post("/api/academic-periods/export-all", async ({ request }) => {
    await delay(600)
    const { filters, format } = (await request.json()) as {
      filters: AcademicPeriodsQueryRequest["filters"]
      format: ExportFormat
    }
    const count = applyFilters(academicPeriodsDb, filters).length
    return HttpResponse.json<ExportResult>({
      status: "ok",
      message: `${count} periodo(s) exportado(s) a ${EXPORT_FORMAT_LABELS[format]}.`,
    })
  }),

  http.post("/api/eval-col/periodos-academicos", async ({ request }) => {
    await delay(400)
    const body = (await request.json()) as CreateAcademicPeriodBody
    const error = validatePeriod(body, null)
    if (error) return validationError(error)
    // Mismo rechazo que `fn_periodo_validar_inicializar_ciclo`.
    if ((body.GENERAR_GRADOS === "S" || body.COPIAR_CRITERIOS === "S") && !findPreviousCycle(body)) {
      return validationError(
        "El período no tiene un ciclo anterior en la misma Sede, Año, Jornada y Modalidad.",
      )
    }
    const { period: periodData, config } = fromCreateRequest(body)
    // `sedeId` viaja como string en el dominio de periodo académico
    // (`fromCreateRequest` hace `String(body.FK_SEDE)`) y las sedes tienen id
    // numérico: sin el cast la comparación nunca es cierta y `sede` queda
    // siempre `undefined`.
    const sede = sedesLookup.find((s) => s.id === Number(periodData.sedeId))
    const statusOption = statusByDates(periodData.startDate, periodData.endDate)
    // El back DERIVA el año lectivo (del año de inicio) y el nombre.
    const schoolYearId = periodData.startDate
      ? new Date(periodData.startDate).getFullYear()
      : new Date().getFullYear()

    const id =
      academicPeriodsDb.reduce((max, p) => Math.max(max, p.id), 0) + 1
    const newPeriod: AcademicPeriod = {
      id,
      sedeName: sede?.name ?? "—",
      status: statusOption.key,
      statusName: statusOption.label,
      schoolYearId,
      name: `Año lectivo ${schoolYearId}`,
      minAbsences: null,
      weeksCount: null,
      minFailedSubjects: null,
      isPrincipal: true,
      // Deriva de la config recién creada; mantenerlo sincronizado con el
      // toggle de la tabla.
      reservationEnabled: config.reservationEnabled,
      ...periodData,
      statusId: statusOption.id,
    }
    academicPeriodsDb.push(newPeriod)
    academicPeriodConfigsDb.push({ academicPeriodId: id, ...config })

    // Mismo shape que la respuesta real (`{rows: [{fn_periodo_crear: <id>}]}`)
    // — `create-academic-period.ts` lo desenvuelve con `extractWriteResultId`;
    // devolver el período completo acá (como antes) dejaba `created.id` en
    // `NaN` y rompía la navegación a la pantalla de edición tras crear.
    return HttpResponse.json({ rows: [{ fn_periodo_crear: id }] }, { status: 201 })
  }),

  // Candidatos a "periodo anterior" de una sede (activos, excluyendo el que se
  // edita) — `fn_periodo_anteriores_por_sede`.
  http.post("/api/eval-col/periodos-academicos/anterior", async ({ request }) => {
    await delay(200)
    const body = (await request.json()) as {
      FK_SEDE: number
      FK_PERIODO: number | null
    }
    const rows = academicPeriodsDb
      .filter((p) => String(p.sedeId) === String(body.FK_SEDE))
      .filter((p) =>
        body.FK_PERIODO ? p.id !== body.FK_PERIODO : true
      )
      .map((p) => ({ id: p.id, name: p.name }))
    return HttpResponse.json({ rows })
  }),

  // Período del ciclo anterior — `fn_periodo_ciclo_anterior_buscar` (Regla 96).
  http.post("/api/eval-col/periodos-academicos/ciclo-anterior", async ({ request }) => {
    await delay(200)
    const body = (await request.json()) as PreviousCycleRequest
    const previous = findPreviousCycle(body)
    return HttpResponse.json({ rows: previous ? [{ id: previous.id, name: previous.name }] : [] })
  }),

  // Años lectivos con al menos un periodo académico activo —
  // `fn_periodo_anos_lectivos_listar`. Alimenta el combobox "Año lectivo" del
  // filtro con datos reales en vez de un rango fijo.
  http.post("/api/eval-col/periodos-academicos/anos-lectivos", async () => {
    await delay(150)
    const years = Array.from(
      new Set(academicPeriodsDb.map((p) => p.schoolYearId))
    ).sort((a, b) => b - a)
    const rows = years.map((year) => ({ id: year, name: String(year) }))
    return HttpResponse.json({ rows })
  }),

  http.get("/api/eval-col/periodos-academicos/:id", async ({ params }) => {
    await delay(250)
    const period = academicPeriodsDb.find(
      (p) => String(p.id) === String(params.id)
    )
    if (!period) {
      return HttpResponse.json(
        { status: "error", message: "Periodo no encontrado." },
        { status: 404 }
      )
    }
    const config =
      academicPeriodConfigsDb.find((c) => c.academicPeriodId === period.id) ??
      ({
        academicPeriodId: period.id,
        jornadaId: 0,
        reservationEnabled: true,
        defaultBlocksCount: null,
        scheduleStartTime: null,
        scheduleEndTime: null,
        breaks: [],
        enrollmentModality: "ANUAL",
        cycle: 1,
      } satisfies AcademicPeriodConfig)
    const jornada = jornadasDb.find((j) => j.id === config.jornadaId)

    // Mismo shape que la respuesta real (`{rows: [...]}`, snake_case) — el
    // hook (`use-academic-period.ts`) lo desenvuelve con `raw.rows?.[0]` y
    // mapea campo por campo; devolver `AcademicPeriodDetail` plano acá (como
    // antes) hacía que `raw.rows?.[0]` fuera `undefined` y toda la pantalla
    // de edición cayera en el estado de error.
    return HttpResponse.json({
      rows: [
        {
          id: period.id,
          sede_id: Number(period.sedeId),
          sede_name: period.sedeName,
          school_year_id: period.schoolYearId,
          school_year_name: String(period.schoolYearId),
          status_id: period.statusId ?? 0,
          status: period.status,
          status_name: period.statusName,
          start_date: period.startDate,
          end_date: period.endDate,
          enrollment_deadline: period.enrollmentDeadline,
          name: period.name,
          jornada_id: config.jornadaId,
          jornada: jornada?.name ?? "",
          jornada_name: jornada?.name ?? "",
          reserva: config.reservationEnabled ? "S" : "N",
          default_blocks_count: config.defaultBlocksCount,
          schedule_start_time: config.scheduleStartTime,
          schedule_end_time: config.scheduleEndTime,
          recesos: toRecesosBody(config.breaks),
          enrollment_modality: config.enrollmentModality,
          cycle: config.cycle,
          previous_period_id: period.previousPeriodId,
          reopened_until: period.reopenedUntil ?? null,
        },
      ],
    })
  }),

  // `fn_periodo_actualizar` (id_query 105) — path/método reales (ver
  // `update-academic-period.ts`): `PUT .../editar/:ID`, no
  // `PATCH .../:ID`. Sin esto, guardar cambios en un periodo académico
  // caía al mismo bug de logout que Criterio de promoción — la request no
  // matcheaba ningún handler y pasaba de largo al backend real.
  http.put("/api/eval-col/periodos-academicos/editar/:id", async ({ params, request }) => {
    await delay(400)
    const index = academicPeriodsDb.findIndex(
      (p) => String(p.id) === String(params.id)
    )
    if (index === -1) {
      return HttpResponse.json(
        { status: "error", message: "Periodo no encontrado." },
        { status: 404 }
      )
    }

    const body = (await request.json()) as UpdateAcademicPeriodRequest
    const error = validatePeriod(body, academicPeriodsDb[index].id)
    if (error) return validationError(error)
    const { period: periodData, config } = fromCreateRequest(body)
    const previousReservationEnabled = academicPeriodsDb[index].reservationEnabled

    if (body.RESERVA === "S" && (!body.FECHA_INICIO || !body.FECHA_FIN)) {
      return HttpResponse.json(
        {
          status: "error",
          message: "Define una fecha de inicio y una fecha de finalización antes de activar el periodo.",
        },
        { status: 409 },
      )
    }

    // Regla de la HU: "desactivar reserva solo si está activo". El back real
    // debería rechazar `RESERVA: "N"` cuando la fila ya está en "N"; el mock
    // lo aplica acá para que la pantalla no pueda togglear dos veces sin
    // pasar por activar de nuevo.
    if (
      body.RESERVA === "N" &&
      academicPeriodsDb[index].reservationEnabled === false
    ) {
      return HttpResponse.json(
        {
          status: "error",
          message:
            "El periodo de reservas ya se encuentra inactivo.",
        },
        { status: 409 },
      )
    }
    const id = academicPeriodsDb[index].id
    // Mismo cast que en el alta: `sedeId` es string y las sedes tienen id
    // numérico, así que sin `Number(...)` la sede nunca se encuentra.
    const sede = sedesLookup.find((s) => s.id === Number(periodData.sedeId))
    const statusOption = statusByDates(periodData.startDate, periodData.endDate)
    // El back re-deriva año lectivo/nombre al cambiar la fecha de inicio.
    const schoolYearId = periodData.startDate
      ? new Date(periodData.startDate).getFullYear()
      : academicPeriodsDb[index].schoolYearId

    academicPeriodsDb[index] = {
      ...academicPeriodsDb[index],
      ...periodData,
      id,
      statusId: statusOption.id,
      status: statusOption.key,
      statusName: statusOption.label,
      schoolYearId,
      name: `Año lectivo ${schoolYearId}`,
      sedeName: sede?.name ?? academicPeriodsDb[index].sedeName,
      // Mantiene `reservationEnabled` en sync con la config persistida para
      // que el toggle de la tabla no muestre estado stale.
      reservationEnabled: config.reservationEnabled,
    }

    const configIndex = academicPeriodConfigsDb.findIndex(
      (c) => c.academicPeriodId === id
    )
    const nextConfig: AcademicPeriodConfig = { academicPeriodId: id, ...config }
    if (configIndex === -1) {
      academicPeriodConfigsDb.push(nextConfig)
    } else {
      academicPeriodConfigsDb[configIndex] = nextConfig
    }

    if (previousReservationEnabled !== config.reservationEnabled) {
      const operationId = `tperiodo-reservation-${id}-${Date.now()}`
      const statusLabel = config.reservationEnabled ? "Activo" : "Inactivo"
      const previousStatusLabel = previousReservationEnabled ? "Activo" : "Inactivo"
      const entityFields = {
        Código: String(id),
        Nombre: academicPeriodsDb[index].name,
        Estado: statusLabel,
        Descripción: "Estado de reserva de cupos",
      }
      const operation: TableOperation = {
        id: operationId,
        operation: "UPDATE",
        authorName: "Usuario del sistema",
        authorAvatarUrl: null,
        authorVerified: false,
        ip: "127.0.0.1",
        entityName: academicPeriodsDb[index].name,
        entityId: String(id),
        occurredAt: new Date().toISOString(),
        entityFields,
      }
      const changes: OperationChange[] = [
        {
          fieldIndex: 2,
          field: "Estado",
          before: previousStatusLabel,
          after: statusLabel,
          current: statusLabel,
        },
      ]
      const operations = tableOperationsDb.tperiodo ?? []
      operations.unshift(operation)
      tableOperationsDb.tperiodo = operations
      tableOperationChangesDb.tperiodo ??= {}
      tableOperationChangesDb.tperiodo[operationId] = changes
    }

    return HttpResponse.json({ status: "ok", message: "Periodo actualizado." })
  }),

  // Regla 16: Cerrado → Abierto hasta CERRAR_EL; y de vuelta a Cerrado.
  http.put("/api/eval-col/periodos-academicos/:id/reabrir", async ({ params, request }) => {
    await delay(300)
    const period = academicPeriodsDb.find((p) => String(p.id) === String(params.id))
    if (!period) return HttpResponse.json({ status: "error", message: "Periodo no encontrado." }, { status: 404 })
    const { CERRAR_EL } = (await request.json()) as { CERRAR_EL: string }
    const abierto = academicPeriodStatusesDb.find((s) => s.key === "A")!
    Object.assign(period, { status: abierto.key, statusId: abierto.id, statusName: abierto.label, reopenedUntil: CERRAR_EL })
    return HttpResponse.json({ status: "ok", message: "Periodo reabierto." })
  }),

  http.put("/api/eval-col/periodos-academicos/:id/cerrar", async ({ params }) => {
    await delay(300)
    const period = academicPeriodsDb.find((p) => String(p.id) === String(params.id))
    if (!period) return HttpResponse.json({ status: "error", message: "Periodo no encontrado." }, { status: 404 })
    const cerrado = academicPeriodStatusesDb.find((s) => s.key === "C")!
    Object.assign(period, { status: cerrado.key, statusId: cerrado.id, statusName: cerrado.label, reopenedUntil: null })
    return HttpResponse.json({ status: "ok", message: "Periodo cerrado." })
  }),

  // `fn_periodo_bulk_delete`, expuesto como PUT (no POST).
  http.put("/api/eval-col/periodos-academicos", async ({ request }) => {
    await delay(300)
    const { IDS } = (await request.json()) as { IDS: number[] }
    const set = new Set(IDS)
    const before = academicPeriodsDb.length
    for (let i = academicPeriodsDb.length - 1; i >= 0; i--) {
      if (set.has(academicPeriodsDb[i].id)) academicPeriodsDb.splice(i, 1)
    }
    return HttpResponse.json({
      status: "ok",
      message: "Periodos eliminados.",
      deleted: before - academicPeriodsDb.length,
    })
  }),

  // `fn_periodo_soft_delete` es un soft delete expuesto como PUT (no DELETE).
  http.put("/api/eval-col/periodos-academicos/:id", async ({ params }) => {
    await delay(300)
    const index = academicPeriodsDb.findIndex(
      (p) => String(p.id) === String(params.id)
    )
    if (index === -1) {
      return HttpResponse.json(
        { status: "error", message: "Periodo no encontrado." },
        { status: 404 }
      )
    }
    academicPeriodsDb.splice(index, 1)
    return HttpResponse.json({ status: "ok", message: "Periodo eliminado." })
  }),
]