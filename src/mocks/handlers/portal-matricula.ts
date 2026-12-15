import { delay, http, HttpResponse } from "msw"

import {
  cambiosPostulacion,
  constanciaDe,
  cupoPorId,
  MATRICULAS_POSTULACION,
  MOTIVOS_ANULACION_POSTULACION,
  postulacionDe,
} from "@/mocks/db/portal/matricula"

// Portal › Matrícula (W.6 y W.7): contrato en docs/portal/contrato-matricula.md. Mismas formas y errores que el back.

const PORTAL = "*/api/eval-col/portal/matricula"

const rows = (filas: unknown[]) => HttpResponse.json({ rows: filas })
const error = (message: string, status = 400) => HttpResponse.json({ message }, { status })
const ajena = () => error("El estudiante no está a su cargo.", 403)

const matriculaValida = (matricula: number) => MATRICULAS_POSTULACION.some((m) => m === matricula)

/** La postulación de la matrícula de la sesión a la que apunta `:id`; las demás son ajenas. */
function postulacionAjena(id: number) {
  return MATRICULAS_POSTULACION.find((m) => (postulacionDe(m).postulacion as { id?: number } | null)?.id === id)
}

export const portalMatriculaHandlers = [
  http.get("*/api/eval-col/select/MOTIVO_ANULACION_POSTULACION", () =>
    HttpResponse.json({ rows: MOTIVOS_ANULACION_POSTULACION }),
  ),

  http.get(`${PORTAL}/postulacion`, async ({ request }) => {
    await delay(150)
    const matricula = Number(new URL(request.url).searchParams.get("MATRICULA"))
    return matriculaValida(matricula) ? rows([{ datos: postulacionDe(matricula) }]) : ajena()
  }),

  http.post(`${PORTAL}/postulacion`, async ({ request }) => {
    await delay(300)
    const { MATRICULA, CUPO } = (await request.json()) as { MATRICULA: number; CUPO: number }
    if (!matriculaValida(MATRICULA)) return ajena()
    const actual = postulacionDe(MATRICULA)
    if (actual.convocatoria && (actual.convocatoria as { forma: string }).forma === "ORIGEN")
      return error("La postulación la hace su establecimiento.")
    if (!actual.puede_postular) {
      return actual.postulacion
        ? error("El estudiante ya tiene una postulación vigente.")
        : error("La postulación ya no está abierta.")
    }
    if (!cupoPorId(Number(CUPO))) return error("El cupo no es de su grado, jornada o convenio.")
    cambiosPostulacion.set(MATRICULA, { cupoId: Number(CUPO) })
    return rows([{ pk_postulacion: 47, numero: "0047", estado: "INSCRITO" }])
  }),

  http.put(`${PORTAL}/postulacion/:id/cupo`, async ({ params, request }) => {
    await delay(300)
    const matricula = postulacionAjena(Number(params.id))
    if (!matricula) return ajena()
    const { CUPO } = (await request.json()) as { CUPO: number }
    if (!postulacionDe(matricula).puede_modificar) return error("La postulación ya no está abierta.")
    if (!cupoPorId(Number(CUPO))) return error("El cupo no es de su grado, jornada o convenio.")
    cambiosPostulacion.set(matricula, { cupoId: Number(CUPO) })
    return rows([{ pk_postulacion: Number(params.id), estado: "INSCRITO" }])
  }),

  http.put(`${PORTAL}/postulacion/:id/anular`, async ({ params, request }) => {
    await delay(300)
    const matricula = postulacionAjena(Number(params.id))
    if (!matricula) return ajena()
    const { MOTIVO } = (await request.json()) as { MOTIVO: number }
    if (!MOTIVOS_ANULACION_POSTULACION.some((m) => m.pk_lista_valor === Number(MOTIVO)))
      return error("Elija el motivo de anulación.")
    if (!postulacionDe(matricula).puede_anular) return error("La postulación ya no está abierta.")
    cambiosPostulacion.set(matricula, { cupoId: null })
    return rows([{ pk_postulacion: Number(params.id), estado: "ANULADA" }])
  }),

  http.get(`${PORTAL}/constancia`, async ({ request }) => {
    await delay(150)
    const matricula = Number(new URL(request.url).searchParams.get("MATRICULA"))
    return matriculaValida(matricula) ? rows([constanciaDe(matricula)]) : ajena()
  }),
]
