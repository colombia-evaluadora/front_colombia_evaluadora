import { evaluationPeriodStatusesDb } from "@/mocks/db/academic-period/evaluation-period-statuses"
import { evaluationPeriodStatusByDates } from "@/features/establishment/academic-period/api/ui-mappings"
import { formatDateValue } from "@/lib/date-value"
import type { EvaluationPeriodRecord } from "@/features/establishment/academic-period/api/types/evaluation-period"

// Al menos un periodo "vigente" (hoy cae dentro de su rango) — sin esto, el
// paso "rango de fechas" del filtro en cascada de la Planilla de
// calificación (`FiltroPlanillaCascada`, que filtra por vigencia) queda
// siempre vacío en modo mock.
function seed(
  id: number,
  academicPeriodId: number,
  n: number,
  startDate: string,
  endDate: string,
  peso: number,
  // El prototipo mira desde mayo de 2027: ahí el Segundo período es Calificable. Fuera de eso, por fechas.
  estadoFijo?: EvaluationPeriodRecord["estado"],
): EvaluationPeriodRecord {
  const today = formatDateValue(new Date())
  const estado = estadoFijo ?? evaluationPeriodStatusByDates(startDate, endDate, today)
  const status = evaluationPeriodStatusesDb.find((s) => s.key === estado)!
  const nombres = ["Primer", "Segundo", "Tercer", "Cuarto"]
  return {
    id,
    codigo: `P${n}-${startDate.slice(0, 4)}`,
    nombre: `${nombres[n - 1]} período`,
    abreviacion: `PE${n}`,
    startDate,
    endDate,
    peso,
    estado,
    estadoId: status.id,
    estadoName: status.label,
    academicPeriodId,
  }
}

// Período 1 (IE Central · 2027 · Mañana · Anual · C1, E.4.EVA.1): suma 95 % para ver el aviso de la
// Regla 35. Período 3 (2026 · Mañana, cerrado, E.4.PER.CIE.3): suma 100 %. El 7 (2026 · Tarde,
// reabierto) llega hasta diciembre de 2026 para que haya uno vigente en la Planilla.
export const evaluationPeriodsDb: EvaluationPeriodRecord[] = [
  seed(1, 1, 1, "2027-01-20", "2027-04-04", 25),
  seed(2, 1, 2, "2027-04-05", "2027-06-20", 25, "1"),
  seed(3, 1, 3, "2027-07-13", "2027-09-12", 25),
  seed(4, 1, 4, "2027-09-13", "2027-11-30", 20),
  seed(5, 3, 1, "2026-01-20", "2026-04-05", 25),
  seed(6, 3, 2, "2026-04-06", "2026-06-21", 25),
  seed(7, 3, 3, "2026-07-13", "2026-09-13", 25),
  seed(8, 3, 4, "2026-09-14", "2026-11-30", 25),
  seed(9, 7, 1, "2026-01-20", "2026-04-05", 25),
  seed(10, 7, 2, "2026-04-06", "2026-06-21", 25),
  seed(11, 7, 3, "2026-07-13", "2026-09-13", 25),
  seed(12, 7, 4, "2026-09-14", "2026-12-18", 25),
]
