import { http, HttpResponse, delay } from "msw"

import {
  CORRECTAS,
  cuestionarioEstudianteMock as c,
  intentosEstudiante,
  nuevoIntento,
} from "@/mocks/db/cuestionario-estudiante"

const BASE = "/api/eval-col/planeador/estudiante"
const filas = (rows: unknown[]) => HttpResponse.json({ rows })
const error = (message: string, status = 409) => HttpResponse.json({ message }, { status })

/** Cierra por tiempo, como `fn_cuestionario_cerrar_vencidos_interno` al leer. */
function vigente(pk: number) {
  const i = intentosEstudiante.get(pk)
  if (!i) return null
  if (i.estado === "EN_CURSO") {
    const resta = Math.round((new Date(i.cierreEfectivo).getTime() - Date.now()) / 1000)
    if (resta <= 0) finalizar(pk)
    else i.segundosRestantes = resta
  }
  return i
}

function finalizar(pk: number) {
  const i = intentosEstudiante.get(pk)
  if (!i || i.estado === "FINALIZADO") return i
  i.estado = "FINALIZADO"
  i.segundosRestantes = null
  c.intentoEnCurso = null
  c.ultimoIntento = pk
  c.resultado = { numero: i.numero, finalizadoEn: new Date().toISOString(), publicado: false, porcentaje: null, nota: null, comentarios: null }
  return i
}

function conSoluciones(pk: number) {
  const i = intentosEstudiante.get(pk)
  if (!i || !c.solucionesDisponibles || i.estado !== "FINALIZADO") return i
  return {
    ...i,
    preguntas: i.preguntas.map((p) => ({
      ...p,
      opciones: p.opciones.map((o) => ({ ...o, esCorrecta: (CORRECTAS[p.pkPregunta] ?? []).includes(o.pkOpcion) })),
    })),
  }
}

export const cuestionarioEstudianteHandlers = [
  http.get(`${BASE}/actividades/:id/cuestionario`, async () => {
    await delay(120)
    if (c.intentoEnCurso) vigente(c.intentoEnCurso)
    return filas([{ cuestionario: c }])
  }),
  http.post(`${BASE}/actividades/:id/cuestionario/intentos`, async () => {
    await delay(150)
    if (c.intentoEnCurso) return error("Ya tiene un intento en curso: reanúdelo.")
    if (c.estado !== "DISPONIBLE") return error("El cuestionario no está disponible.")
    if (c.intentosUsados >= c.intentosPermitidos) return error("Ya usó todos sus intentos.")
    const i = nuevoIntento()
    c.intentosUsados += 1
    c.intentoEnCurso = i.pkIntento
    return filas([{ intento: { pkIntento: i.pkIntento, numero: i.numero, inicio: i.inicio, cierreEfectivo: i.cierreEfectivo } }])
  }),
  http.get(`${BASE}/cuestionario/intentos/:id`, async ({ params }) => {
    await delay(120)
    const pk = Number(params.id)
    if (!vigente(pk)) return error("El intento no existe.", 404)
    return filas([{ intento: conSoluciones(pk) }])
  }),
  http.put(`${BASE}/cuestionario/intentos/:id/respuestas/:pregunta`, async ({ params, request }) => {
    await delay(100)
    const i = vigente(Number(params.id))
    if (!i) return error("El intento no existe.", 404)
    if (i.estado !== "EN_CURSO") return error("El intento ya finalizó: no se pueden cambiar las respuestas.")
    const b = (await request.json()) as { OPCIONES: number[]; TEXTO: string | null }
    const p = i.preguntas.find((x) => x.pkPregunta === Number(params.pregunta))
    if (!p) return error("La pregunta no pertenece a este intento", 404)
    p.respuestaOpciones = b.OPCIONES
    p.respuestaTexto = b.TEXTO
    i.guardadoEn = new Date().toISOString()
    return filas([{ respuesta: { guardadoEn: i.guardadoEn } }])
  }),
  http.post(`${BASE}/cuestionario/intentos/:id/finalizar`, async ({ params }) => {
    await delay(150)
    const i = finalizar(Number(params.id))
    if (!i) return error("El intento no existe.", 404)
    return filas([{ intento: i }])
  }),
]
