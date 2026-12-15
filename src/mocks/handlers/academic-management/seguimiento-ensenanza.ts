import { delay, http, HttpResponse } from "msw"

import {
  agendaMock,
  parametrosEficienciaDb,
  seguimientoDb,
  seguimientoOpciones,
} from "@/mocks/db/academic-management/seguimiento-ensenanza"
import { usuarioDe } from "@/mocks/handlers/comunicaciones-elecciones"

const ROLES_VEN = ["CEVAL-RECTOR", "CEVAL-COORDINADOR", "CEVAL-ADM_TER", "CEVAL-SUP_TER", "CEVAL-SUPER_ADMINISTRADOR"]
// El back real solo deja guardar al Rector; el Superadministrador del mock lo hace para poder probar la pantalla.
const ROLES_GUARDAN = ["CEVAL-RECTOR", "CEVAL-SUPER_ADMINISTRADOR"]

const tieneRol = (request: Request, roles: string[]) => (usuarioDe(request)?.roles ?? []).some((r) => roles.includes(r))
const sinPermiso = () => HttpResponse.json({ status: "error", message: "No tiene permiso para esta operación." }, { status: 403 })
const errorDeParametro = (message: string) => HttpResponse.json({ status: "error", message }, { status: 400 })

const FECHA = /^\d{4}-\d{2}-\d{2}$/

const MAX_DIAS_AGENDA = 62

/** Agenda del docente `:id` en el rango pedido; sin fechas válidas o con más de 62 días, el backend real responde 400. */
function agendaDe(request: Request, id: unknown) {
  const q = new URL(request.url).searchParams
  const [desde, hasta] = [q.get("FECHA_DESDE") ?? "", q.get("FECHA_HASTA") ?? ""]
  if (!FECHA.test(desde) || !FECHA.test(hasta)) return { error: "Las fechas desde y hasta son obligatorias." }
  if ((Date.parse(hasta) - Date.parse(desde)) / 86_400_000 > MAX_DIAS_AGENDA) {
    return { error: `El rango de la agenda no puede pasar de ${MAX_DIAS_AGENDA} días.` }
  }
  return { agenda: agendaMock(Number(id), desde, hasta, q.get("PERIODO") ? Number(q.get("PERIODO")) : undefined) }
}

const sinTildes =(texto: string) =>
  texto
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()

export const seguimientoEnsenanzaHandlers = [
  http.get("*/api/eval-col/seguimiento-ensenanza/opciones", async ({ request }) => {
    await delay(150)
    if (!tieneRol(request, ROLES_VEN)) return sinPermiso()
    return HttpResponse.json({ rows: seguimientoOpciones })
  }),

  http.get("*/api/eval-col/seguimiento-ensenanza/parametros", async ({ request }) => {
    await delay(150)
    if (!tieneRol(request, ROLES_VEN)) return sinPermiso()
    return HttpResponse.json({ rows: [parametrosEficienciaDb] })
  }),

  http.put("*/api/eval-col/seguimiento-ensenanza/parametros", async ({ request }) => {
    await delay(200)
    if (!tieneRol(request, ROLES_GUARDAN)) return sinPermiso()
    const body = (await request.json()) as { DIAS_ASISTENCIA?: unknown; DIAS_EVALUACIONES?: unknown }
    const asistencia = Number(body.DIAS_ASISTENCIA)
    const evaluaciones = Number(body.DIAS_EVALUACIONES)
    const entero = (n: number) => Number.isInteger(n) && n >= 1 && n <= 10
    if (!entero(asistencia)) return errorDeParametro("Los días para registrar la asistencia deben ser un entero de 1 a 10.")
    if (!entero(evaluaciones)) return errorDeParametro("Los días para registrar las evaluaciones deben ser un entero de 1 a 10.")
    parametrosEficienciaDb.dias_asistencia = asistencia
    parametrosEficienciaDb.dias_evaluaciones = evaluaciones
    return HttpResponse.json({ rows: [parametrosEficienciaDb] })
  }),

  ...(["", "/clases", "/resumen"] as const).map((sufijo) =>
    http.get(`*/api/eval-col/seguimiento-ensenanza/docentes/:id/agenda${sufijo}`, async ({ request, params }) => {
      await delay(200)
      if (!tieneRol(request, ROLES_VEN)) return sinPermiso()
      const { agenda, error } = agendaDe(request, params.id)
      if (!agenda) return errorDeParametro(error)
      const rows = sufijo === "" ? agenda.actividades : sufijo === "/clases" ? agenda.clases : [agenda.resumen]
      return HttpResponse.json({ rows })
    }),
  ),

  http.get("*/api/eval-col/seguimiento-ensenanza", async ({ request }) => {
    await delay(200)
    if (!tieneRol(request, ROLES_VEN)) return sinPermiso()
    const q = new URL(request.url).searchParams
    const texto = sinTildes(q.get("SEARCH") ?? "")
    const num = (clave: string) => (q.get(clave) ? Number(q.get(clave)) : null)
    const [sede, jornada, grupo, asignatura] = [num("SEDE"), num("JORNADA"), num("GRUPO"), num("ASIGNATURA")]

    const filtradas = seguimientoDb
      .filter((f) => !texto || sinTildes(f.docente_nombre).includes(texto))
      .filter((f) => sede == null || f.fk_tsede === sede)
      .filter((f) => jornada == null || f.fk_tlv_jornada === jornada)
      .filter((f) => {
        const carga = Array.isArray(f.carga) ? f.carga : []
        return (grupo == null || carga.some((c) => c.fk_tgrupo === grupo)) && (asignatura == null || carga.some((c) => c.fk_tasignatura === asignatura))
      })
      .sort((a, b) => b.retrasadas - a.retrasadas || b.asistencias_pendientes - a.asistencias_pendientes)

    const limit = num("LIMIT") ?? 10
    const offset = num("OFFSET") ?? 0
    const total = filtradas.length
    return HttpResponse.json({ rows: filtradas.slice(offset, offset + limit).map((f) => ({ ...f, total_count: total })) })
  }),
]
