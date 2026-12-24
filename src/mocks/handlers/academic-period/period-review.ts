import { http, HttpResponse, delay } from "msw"

import { academicPeriodConfigsDb, academicPeriodsDb } from "@/mocks/db/academic-period/academic-periods"
import { academicAssignmentsDb } from "@/mocks/db/academic-period/academic-assignments"
import { gradeGroupsDb } from "@/mocks/db/academic-period/grade-groups"
import { gradesDb } from "@/mocks/db/academic-period/grades"
import { jornadasDb } from "@/mocks/db/academic-period/jornadas"
import { studyPlansDb } from "@/mocks/db/academic-period/study-plans"
import { campusesDb } from "@/mocks/db/campuses"
import { findUserByToken } from "@/mocks/db/auth"

/**
 * Previas y permisos del período académico que el back resuelve con funciones
 * propias (Reglas 29, 56, 98, 114 y Sección 8). Los datos salen de las DB mock
 * del período para que cada caso del DCU se pueda revisar:
 *
 * - Calendario de cobertura publicado (Regla 29): IE Central con Fecha límite
 *   28/02 (ciclo 1) o 31/07 (ciclo 2), distinta de la de sus períodos sembrados
 *   (20/02 y 20/07); Sede 2 con 20/02, igual a la suya; las demás sin calendario.
 * - Período del año anterior (Regla 114): el período sembrado del año anterior
 *   con la misma Sede, Jornada, Modalidad y Ciclo. IE Central + Mañana o Tarde,
 *   Anual, ciclo 1, Inicio en 2027 lo tienen (períodos 3 y 7); las demás no.
 * - Permiso de guardado (Sección 8): el Supervisor territorial (CEVAL-SUP_TER)
 *   solo consulta; el Rector (administrador del establecimiento, no
 *   superadministrador) solo tiene asignada IE Central · Mañana, así que en
 *   cualquier otra Sede o Jornada no puede guardar.
 */

interface PeriodContextBody {
  FK_SEDE?: number | string | null
  FK_JORNADA?: number | string | null
  FECHA_INICIO?: string | null
  MODALIDAD_MATRICULA?: string | null
  CICLO?: number | string | null
  ID?: number | string | null
}

// Calendario de cobertura publicado por sede: fecha límite según el ciclo.
const COBERTURA_POR_SEDE: Partial<Record<number, (anio: number, ciclo: number) => string>> = {
  1: (anio, ciclo) => (ciclo >= 2 ? `${anio}-07-31` : `${anio}-02-28`),
  2: (anio, ciclo) => (ciclo >= 2 ? `${anio}-07-20` : `${anio}-02-20`),
}

function periodoAnioAnterior(body: PeriodContextBody) {
  const anio = Number(body.FECHA_INICIO?.slice(0, 4))
  if (!Number.isFinite(anio)) return null
  return (
    academicPeriodsDb.find((p) => {
      if (p.schoolYearId !== anio - 1 || String(p.sedeId) !== String(body.FK_SEDE)) return false
      const config = academicPeriodConfigsDb.find((c) => c.academicPeriodId === p.id)
      return (
        config != null &&
        config.jornadaId === Number(body.FK_JORNADA) &&
        config.enrollmentModality === body.MODALIDAD_MATRICULA &&
        Number(config.cycle) === Number(body.CICLO)
      )
    }) ?? null
  )
}

function nombrePeriodo(periodId: number) {
  const period = academicPeriodsDb.find((p) => p.id === periodId)
  const config = academicPeriodConfigsDb.find((c) => c.academicPeriodId === periodId)
  const jornada = jornadasDb.find((j) => j.id === config?.jornadaId)?.name
  return [period?.schoolYearId, period?.sedeName, jornada].filter(Boolean).join(" · ")
}

// Máximo de estudiantes por grupo de la entidad territorial (Administración 6.3),
// por nivel de enseñanza y zona. Sin fila para el nivel = no lo ha definido.
const MAXIMO_POR_NIVEL: Record<string, Record<number, number>> = {
  URBANA: { 1: 25, 2: 32, 3: 33, 4: 35 },
  RURAL: { 1: 20, 2: 25, 3: 30, 4: 30 },
}

function estudiantesCursando(gradeId: number) {
  // 28 estudiantes Cursando por grupo del grado.
  return gradeGroupsDb.filter((g) => g.gradeId === gradeId).length * 28
}

// Asignaturas del plan con estudiantes que ya la tienen matriculada (no se quitan).
const ASIGNATURAS_CON_MATRICULADOS = new Set(["Matemáticas", "Lengua castellana"])

function usuarioDe(request: Request) {
  const token = request.headers.get("Authorization")?.replace(/^Bearer /i, "") ?? ""
  return findUserByToken(token)
}

export const periodReviewHandlers = [
  // Regla 29 y 114: calendario de cobertura y período del año anterior que se puede copiar.
  http.post("/api/eval-col/periodos-academicos/contexto", async ({ request }) => {
    await delay(150)
    const body = (await request.json()) as PeriodContextBody
    const anio = Number(body.FECHA_INICIO?.slice(0, 4))
    const cobertura = COBERTURA_POR_SEDE[Number(body.FK_SEDE)]
    const anterior = periodoAnioAnterior(body)
    return HttpResponse.json({
      rows: [
        {
          fecha_limite_cobertura: cobertura && Number.isFinite(anio) ? cobertura(anio, Number(body.CICLO) || 1) : null,
          periodo_anio_anterior_id: anterior?.id ?? null,
          periodo_anio_anterior: anterior ? nombrePeriodo(anterior.id) : null,
        },
      ],
    })
  }),

  // Regla 114: al crear con período del año anterior, adscritos que continúan sin
  // un grupo con cupo que dicte su especialidad. Al editar ya no se avisa.
  http.post("/api/eval-col/periodos-academicos/continuan-sin-grupo", async ({ request }) => {
    await delay(200)
    const body = (await request.json()) as PeriodContextBody
    if (body.ID != null || !periodoAnioAnterior(body)) return HttpResponse.json({ rows: [] })
    return HttpResponse.json({
      rows: [
        { especialidad: "Sistemas", grado: "Décimo", cantidad: 4 },
        { especialidad: "Contabilidad", grado: "Undécimo", cantidad: 2 },
      ],
    })
  }),

  // Sección 8: permiso de guardado según el rol y la asignación por Sede y Jornada.
  http.get("/api/eval-col/periodos-academicos/:id/permiso-guardado", async ({ params, request }) => {
    await delay(100)
    const user = usuarioDe(request)
    const roles = user?.roles ?? []
    if (roles.includes("CEVAL-SUP_TER")) {
      return HttpResponse.json({ rows: [{ puede_guardar: false, motivo: "ROL" }] })
    }
    const period = academicPeriodsDb.find((p) => p.id === Number(params.id))
    const config = academicPeriodConfigsDb.find((c) => c.academicPeriodId === Number(params.id))
    const esRector = roles.includes("CEVAL-RECTOR") && !roles.includes("CEVAL-SUPER_ADMINISTRADOR")
    const asignada = String(period?.sedeId) === "1" && config?.jornadaId === 1
    if (esRector && period && !asignada) {
      return HttpResponse.json({ rows: [{ puede_guardar: false, motivo: "SEDE_JORNADA" }] })
    }
    return HttpResponse.json({ rows: [{ puede_guardar: true, motivo: null }] })
  }),

  // Regla 56: máximo por grupo para el nivel del grado y la zona de su Sede.
  http.get("/api/eval-col/grados/:id/maximo-grupo", async ({ params }) => {
    await delay(100)
    const grade = gradesDb.find((g) => g.id === Number(params.id))
    const period = academicPeriodsDb.find((p) => p.id === grade?.academicPeriodId)
    const zone = campusesDb.find((c) => String(c.id) === String(period?.sedeId))?.zone
    const maximo = zone && grade ? MAXIMO_POR_NIVEL[zone.code]?.[grade.teachingLevelId] : undefined
    if (!grade || !zone || maximo == null) return HttpResponse.json({ rows: [] })
    return HttpResponse.json({ rows: [{ maximo, nivel: grade.teachingLevelName, zona: zone.name }] })
  }),

  // Regla 98: estudiantes Cursando del grado que se matriculan en la asignatura obligatoria.
  http.get("/api/eval-col/grados/:id/estudiantes-cursando", async ({ params }) => {
    await delay(100)
    return HttpResponse.json({ rows: [{ cursando: estudiantesCursando(Number(params.id)) }] })
  }),

  // Reglas 98 y 105: previa de quitar una asignatura del plan.
  http.get("/api/eval-col/plan-asignaturas/:id/quitar-previa", async ({ params }) => {
    await delay(150)
    const item = studyPlansDb.find((p) => p.codigo === Number(params.id))
    if (!item) return HttpResponse.json({ rows: [] })
    const grade = gradesDb.find((g) => g.id === item.gradeId)
    const grupos = new Set(gradeGroupsDb.filter((g) => g.gradeId === item.gradeId).map((g) => g.id))
    // Sin asignaciones sembradas todavía, una por grupo del grado (la del Responsable de grupo).
    const registradas = academicAssignmentsDb.filter(
      (a) => a.subjectId === item.asignaturaId && grupos.has(a.groupId),
    ).length
    const asignaciones = registradas || grupos.size
    const matriculados = ASIGNATURAS_CON_MATRICULADOS.has(item.asignatura)
      ? estudiantesCursando(item.gradeId)
      : 0
    return HttpResponse.json({
      rows: [{ asignatura: item.asignatura, grado: grade?.nombre ?? "", matriculados, asignaciones }],
    })
  }),
]
