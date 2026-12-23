import { addDays, format } from "date-fns"
import { delay, http, HttpResponse } from "msw"

import {
  actividadesDe,
  ARCHIVOS_ACADEMICO,
  asistenciaPorMatricula,
  claveRegistro,
  contextoAcademico,
  HORARIO_ANA,
  HORARIO_LUIS,
  INFORMES_DISPONIBLES,
  MATRICULAS_ACADEMICO,
  PERFIL_ANA,
  PERIODOS_ACADEMICO,
  porInformar,
} from "@/mocks/db/portal/academico"

// Portal › Académico (W.1 a W.4): contrato en docs/portal/contrato-academico.md. Mismas formas y errores que el back.

const PORTAL = "*/api/eval-col/portal"
const hoy = () => format(new Date(), "yyyy-MM-dd")

const rows = (filas: unknown[]) => HttpResponse.json({ rows: filas })
const error = (message: string, status = 400) => HttpResponse.json({ message }, { status })
const ajena = () => error("El estudiante no está a su cargo.", 403)

/** Matrícula del query string, o `null` si no es una que la sesión acompañe. */
function matriculaDe(request: Request) {
  const matricula = Number(new URL(request.url).searchParams.get("MATRICULA"))
  return MATRICULAS_ACADEMICO.some((m) => m === matricula) ? matricula : null
}

const PDF =
  "%PDF-1.1\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Kids[]/Count 0>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF"
let siguienteArchivo = 99000
let siguienteAviso = 100

export const portalAcademicoHandlers = [
  // Antes que el de planeador: solo responde los archivos de este mock.
  http.post("*/api/files/view-token/:archivoId", async ({ params }) => {
    if (!ARCHIVOS_ACADEMICO.has(Number(params.archivoId))) return undefined
    await delay(100)
    return HttpResponse.json({
      token: "mock",
      url: `data:application/pdf;base64,${btoa(PDF)}`,
      expiresIn: 300,
    })
  }),

  http.get(`${PORTAL}/academico/contexto`, async ({ request }) => {
    await delay(150)
    const matricula = matriculaDe(request)
    return matricula ? rows([contextoAcademico(matricula)]) : ajena()
  }),

  http.get(`${PORTAL}/agenda/proximas`, async ({ request }) => {
    await delay(150)
    const matricula = matriculaDe(request)
    if (!matricula) return ajena()
    const limite = format(addDays(new Date(), 14), "yyyy-MM-dd")
    return rows(
      actividadesDe(matricula)
        .filter((a) => a.cierre >= hoy() && a.cierre <= limite)
        .sort((a, b) => a.cierre.localeCompare(b.cierre))
        .map((a) => ({
          id: a.id,
          titulo: a.titulo,
          descripcion: a.descripcion,
          asignatura: a.asignatura,
          fecha_inicio: a.inicio,
          fecha_cierre: a.cierre,
          recursos: a.recursos,
        })),
    )
  }),

  http.get(`${PORTAL}/agenda/resultados`, async ({ request }) => {
    await delay(150)
    const matricula = matriculaDe(request)
    if (!matricula) return ajena()
    const formativo = matricula === 7002
    return rows(
      actividadesDe(matricula)
        .filter((a) => a.resultado)
        .sort((a, b) => b.cierre.localeCompare(a.cierre))
        .map((a) => ({
          id: a.id,
          titulo: a.titulo,
          asignatura: a.asignatura,
          fecha_cierre: a.cierre,
          resultado: formativo ? null : a.resultado!.nota,
          resultado_original: formativo ? null : (a.resultado!.nota_original ?? null),
          valoracion: formativo ? null : a.resultado!.valoracion,
          momento: formativo ? (a.resultado!.momento ?? null) : null,
          registrado_at: formativo ? a.resultado!.registrado : null,
        })),
    )
  }),

  http.get(`${PORTAL}/agenda/actividades/:id`, async ({ params, request }) => {
    await delay(150)
    const matricula = matriculaDe(request)
    if (!matricula) return ajena()
    const a = actividadesDe(matricula).find((x) => x.id === Number(params.id))
    if (!a) return error("La actividad no existe o no está asignada al estudiante.", 404)
    const formativo = matricula === 7002
    const r = a.resultado
    return rows([
      {
        id: a.id,
        titulo: a.titulo,
        descripcion: a.descripcion,
        asignatura: a.asignatura,
        fecha_inicio: a.inicio,
        fecha_cierre: a.cierre,
        recursos: a.recursos,
        formativo,
        resultado: r
          ? {
              nota: formativo ? null : r.nota,
              nota_original: formativo ? null : (r.nota_original ?? null),
              valoracion: formativo ? null : r.valoracion,
              momento: formativo ? (r.momento ?? null) : null,
              registrado_at: r.registrado,
              enlace: r.enlace ?? null,
              evidencias: r.evidencias ?? [],
            }
          : null,
      },
    ])
  }),

  http.get(`${PORTAL}/agenda`, async ({ request }) => {
    await delay(150)
    const matricula = matriculaDe(request)
    if (!matricula) return ajena()
    const consulta = new URL(request.url).searchParams
    const desde = consulta.get("DESDE") ?? ""
    const hasta = consulta.get("HASTA") ?? ""
    if (!desde || !hasta) return error("Indique el rango de fechas.")
    return rows(
      actividadesDe(matricula)
        .filter((a) => a.inicio <= hasta && a.cierre >= desde)
        .map((a) => ({
          id: a.id,
          titulo: a.titulo,
          asignatura: a.asignatura,
          fecha_inicio: a.inicio,
          fecha_cierre: a.cierre,
          con_resultado: a.resultado != null,
        })),
    )
  }),

  http.get(`${PORTAL}/asistencia/por-informar`, async ({ request }) => {
    await delay(150)
    const matricula = matriculaDe(request)
    return matricula ? rows(porInformar(matricula)) : ajena()
  }),

  http.get(`${PORTAL}/asistencia`, async ({ request }) => {
    await delay(200)
    const matricula = matriculaDe(request)
    if (!matricula) return ajena()
    const pedido = Number(new URL(request.url).searchParams.get("PERIODO"))
    const periodo =
      PERIODOS_ACADEMICO.find((p) => p.id === pedido) ?? PERIODOS_ACADEMICO.find((p) => p.actual)!
    return rows(
      (asistenciaPorMatricula.get(matricula) ?? [])
        .filter((r) => r.fecha >= periodo.desde && r.fecha <= periodo.hasta)
        .sort((a, b) => b.fecha.localeCompare(a.fecha)),
    )
  }),

  http.post("*/api/files/eval-col/portal/asistencia/soporte", async ({ request }) => {
    await delay(300)
    const datos = await request.formData()
    if (!MATRICULAS_ACADEMICO.some((m) => String(m) === datos.get("MATRICULA"))) return ajena()
    const soporte = datos.get("SOPORTE")
    if (!(soporte instanceof File)) return error("Cargue el archivo de la excusa.")
    if (soporte.size > 10 * 1024 * 1024) return error("La excusa no puede superar 10 MB.")
    if (!["application/pdf", "image/jpeg", "image/png"].includes(soporte.type))
      return error("La excusa debe ser un PDF, JPG o PNG.")
    siguienteArchivo += 1
    return HttpResponse.json({ pk_tarchivo: siguienteArchivo })
  }),

  http.post("*/api/eval-col/asistencias/avisos", async ({ request }) => {
    await delay(300)
    const b = (await request.json()) as {
      MATRICULA: number
      FECHA: string
      ASIGNATURA?: number
      EXPLICACION?: string
      SOPORTE_ARCHIVO?: number
    }
    const matricula = Number(b.MATRICULA)
    if (!MATRICULAS_ACADEMICO.some((m) => m === matricula)) return ajena()
    const texto = (b.EXPLICACION ?? "").trim()
    if (!texto && b.SOPORTE_ARCHIVO == null) return error("Escriba una explicación o cargue una excusa.")
    if (texto && (texto.length < 5 || texto.length > 200))
      return error("La explicación debe tener entre 5 y 200 caracteres.")
    const filas = asistenciaPorMatricula.get(matricula) ?? []
    const i = filas.findIndex(
      (r) => r.registro === "FALLA" && claveRegistro(r) === `${b.FECHA}|${b.ASIGNATURA ?? ""}`,
    )
    if (i < 0) return error("No hay una falla registrada en esa fecha.")
    if (filas[i].aviso_id != null) return error("La ausencia ya fue informada.")
    if (filas[i].justificada) return error("La ausencia ya está justificada.")
    const vigente = porInformar(matricula).some(
      (p) => p.fecha === b.FECHA && p.asignatura_id === (b.ASIGNATURA ?? null),
    )
    if (!vigente) return error("El plazo para informar esta ausencia venció.")
    siguienteAviso += 1
    filas[i] = { ...filas[i], aviso_id: siguienteAviso, aviso_estado: "POR_REVISAR", aviso_motivo: null }
    return HttpResponse.json({ rows: [{ id: siguienteAviso }] })
  }),

  http.get(`${PORTAL}/horario`, async ({ request }) => {
    await delay(150)
    const matricula = matriculaDe(request)
    if (!matricula) return ajena()
    return rows(matricula === 7002 ? HORARIO_LUIS : HORARIO_ANA)
  }),

  http.get(`${PORTAL}/informes/perfil`, async ({ request }) => {
    await delay(150)
    const matricula = matriculaDe(request)
    if (!matricula) return ajena()
    if (matricula === 7002) return error("El perfil por tipo de actividad no aplica al enfoque formativo.")
    const periodo = Number(new URL(request.url).searchParams.get("PERIODO"))
    return rows(PERFIL_ANA[periodo] ?? [])
  }),

  http.get(`${PORTAL}/informes`, async ({ request }) => {
    await delay(150)
    const matricula = matriculaDe(request)
    if (!matricula) return ajena()
    const formativo = matricula === 7002
    return rows([
      ...PERIODOS_ACADEMICO.map((p) => ({
        tipo: "PERIODO",
        periodo_id: p.id,
        nombre: p.nombre,
        desde: p.desde,
        hasta: p.hasta,
        disponible: INFORMES_DISPONIBLES.has(p.id),
        reporte: formativo ? "informes-narrativo-periodo" : "boletin",
        nivel: formativo ? null : "SECUNDARIA",
      })),
      {
        tipo: "FINAL",
        periodo_id: null,
        nombre: `Año ${contextoAcademico(matricula).anio}`,
        desde: null,
        hasta: null,
        disponible: false,
        reporte: formativo ? "informes-narrativo-final" : "informes-final-documento",
        nivel: null,
      },
    ])
  }),
]
