import { format } from "date-fns"
import { delay, http, HttpResponse } from "msw"

import {
  aplicarGuardado,
  escenarioFamilia,
  familiaMock,
  opcionesFamiliaMock,
  validarGuardado,
} from "@/mocks/db/portal/familia"
import {
  actividadesDe,
  anotacionesDe,
  ARCHIVOS_SEGUIMIENTO,
  citacionesConfirmadas,
  citacionesDe,
  compromisosAceptados,
  compromisosDe,
  ESTUDIANTE_PROPIO,
  ESTUDIANTES_SEGUIMIENTO,
  estrategiasDe,
  matriculaValida,
  notificacionesConfirmadas,
  observacionesDe,
  piarDe,
  planDe,
  planesAceptados,
  procesosDe,
} from "@/mocks/db/portal/seguimiento"

// Portal › Seguimiento (W.8 a W.15): contrato en docs/portal/contrato-seguimiento.md. Mismas formas y errores que el back.

const PORTAL = "*/api/eval-col/portal"
const PDF =
  "%PDF-1.1\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Kids[]/Count 0>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF"

const rows = (filas: unknown[]) => HttpResponse.json({ rows: filas })
const error = (message: string, status = 400) => HttpResponse.json({ message }, { status })
const ajena = () => error("El estudiante no está a su cargo.", 403)

const matriculaDe = (request: Request, parametro = "MATRICULA") => {
  const matricula = Number(new URL(request.url).searchParams.get(parametro))
  return matriculaValida(matricula) ? matricula : null
}

/** Lectura de una pantalla: 403 si la matrícula no es de la sesión, si no sus filas. */
const lectura = (ruta: string, filas: (matricula: number) => unknown[], parametro = "MATRICULA") =>
  http.get(`${PORTAL}/${ruta}`, async ({ request }) => {
    await delay(150)
    const matricula = matriculaDe(request, parametro)
    return matricula == null ? ajena() : rows(filas(matricula))
  })

const nombreDe = (matricula: number) =>
  [...ESTUDIANTES_SEGUIMIENTO, ESTUDIANTE_PROPIO].find((e) => e.fk_tmatricula === matricula)?.estudiante_nombre ??
  (matricula === 7002 ? "Luis Felipe Díaz Ruiz" : "Ana Sofía Pérez Gómez")

const SOLO_ACUDIENTE = () => error("Solo el acudiente puede hacerlo.", 403)
const familiaGuardada = new Map<number, Record<string, unknown>>()

const familiaDe = (matricula: number) => {
  const base = familiaMock(matricula, escenarioFamilia())
  const guardada = familiaGuardada.get(matricula)
  return guardada ? aplicarGuardado(base, guardada) : base
}

export const portalSeguimientoHandlers = [
  http.post("*/api/files/view-token/:archivoId", async ({ params }) => {
    if (!ARCHIVOS_SEGUIMIENTO.has(Number(params.archivoId))) return undefined
    await delay(100)
    return HttpResponse.json({ token: "mock", url: `data:application/pdf;base64,${btoa(PDF)}`, expiresIn: 300 })
  }),

  // Las matrículas nuevas (7003 a 7005) las conoce solo este mock: el resto del contexto sigue en portal-academico.
  http.get(`${PORTAL}/academico/contexto`, async ({ request }) => {
    const matricula = matriculaDe(request)
    const estudiante = [...ESTUDIANTES_SEGUIMIENTO, ESTUDIANTE_PROPIO].find((e) => e.fk_tmatricula === matricula)
    if (!estudiante) return undefined
    await delay(100)
    const [grado, grupo] = estudiante.grado_grupo.startsWith("9") ? ["Noveno", "9°A"] : ["Undécimo", "11°A"]
    return rows([
      {
        estudiante: estudiante.estudiante_nombre,
        establecimiento: estudiante.establecimiento_nombre,
        grado,
        grupo,
        grupo_id: 90 + (matricula ?? 0) - 7000,
        jornada: "Mañana",
        anio: new Date().getFullYear(),
        formativo: false,
        nota_maxima: 10,
        decimales: 1,
        asignaturas_plan: 10,
        modo_asistencia: "CLASE",
        periodos: [],
      },
    ])
  }),

  lectura("seguimiento/anotaciones", anotacionesDe),
  lectura("observaciones-sugerencias", observacionesDe, "FK_TMATRICULA"),
  lectura("seguimiento/citaciones", citacionesDe),
  lectura("seguimiento/compromisos", compromisosDe),
  lectura("seguimiento/procesos", procesosDe),
  lectura("seguimiento/piar", (m) => [piarDe(m)]),
  lectura("seguimiento/actividades", (m) => [actividadesDe(m)]),
  http.get(`${PORTAL}/seguimiento/familia/opciones`, async () => {
    await delay(150)
    return rows(opcionesFamiliaMock)
  }),
  http.get(`${PORTAL}/seguimiento/familia`, async ({ request }) => {
    await delay(200)
    const matricula = matriculaDe(request)
    if (matricula == null) return ajena()
    if (matricula === ESTUDIANTE_PROPIO.fk_tmatricula) return SOLO_ACUDIENTE()
    return rows([{ datos: familiaDe(matricula) }])
  }),
  http.put(`${PORTAL}/seguimiento/familia`, async ({ request }) => {
    await delay(400)
    const { MATRICULA, DATOS } = (await request.json()) as { MATRICULA?: number; DATOS?: unknown }
    if (MATRICULA == null) return error("El estudiante es obligatorio.")
    if (!matriculaValida(MATRICULA)) return ajena()
    if (MATRICULA === ESTUDIANTE_PROPIO.fk_tmatricula) return SOLO_ACUDIENTE()
    const e = escenarioFamilia()
    if (e === "no-modificable") return error("Una de las matrículas seleccionadas no está Cursando")
    if (e === "error-validacion") return error("Indique por qué no vive con sus padres (puede escribir Sin información)")
    if (typeof DATOS !== "string") return error("El parámetro 'BODY.DATOS' es obligatorio (tipo JSONB)")
    const datos = JSON.parse(DATOS) as Record<string, unknown>
    const invalido = validarGuardado(datos)
    if (invalido) return error(invalido)
    familiaGuardada.set(MATRICULA, datos)
    return rows([{ id: 55, estado: "CONFIRMADA" }])
  }),
  lectura("prevencion/plan", (m) => [planDe(m, nombreDe(m))]),
  lectura("prevencion/estrategias", (m) => [{ datos: estrategiasDe(m) }]),

  http.post(`${PORTAL}/seguimiento/citaciones/:id/confirmar`, async ({ params }) => {
    await delay(300)
    const id = Number(params.id)
    const citacion = citacionesDe(7001).find((c) => c.id === id)
    if (!citacion) return ajena()
    if (citacion.estado !== "PROGRAMADA") return error("La citación no se puede confirmar.")
    citacionesConfirmadas.add(id)
    return rows([{ id, estado: "CONFIRMADA" }])
  }),

  http.post(`${PORTAL}/seguimiento/compromisos/:id/aceptar`, async ({ params }) => {
    await delay(300)
    const id = Number(params.id)
    const compromiso = compromisosDe(7001).find((c) => c.id === id)
    if (!compromiso) return ajena()
    if (compromiso.estado !== "PENDIENTE_ACEPTACION") return error("El compromiso no está pendiente de aceptación.")
    compromisosAceptados.add(id)
    return rows([{ id, estado: "VIGENTE" }])
  }),

  http.post(`${PORTAL}/seguimiento/procesos/notificaciones/:id/confirmar`, async ({ params }) => {
    await delay(300)
    const id = Number(params.id)
    if (![501, 502, 503].includes(id)) return ajena()
    const confirmadoEn = notificacionesConfirmadas.get(id) ?? format(new Date(), "yyyy-MM-dd")
    notificacionesConfirmadas.set(id, confirmadoEn)
    return rows([{ id, confirmado_en: confirmadoEn }])
  }),

  http.post(`${PORTAL}/prevencion/planes/:id/aceptar`, async ({ params }) => {
    await delay(300)
    const id = Number(params.id)
    const plan = planDe(7001, "").datos.plan
    if (!plan || plan.id !== id) return ajena()
    if (plan.estado !== "PROPUESTO") return error("Solo un plan Propuesto se acepta")
    planesAceptados.add(id)
    return rows([{ id }])
  }),
]
