import { delay, http, HttpResponse } from "msw"

import { ENCUESTAS_PORTAL, encuestasRespondidas, RESPUESTAS_ENCUESTA } from "@/mocks/db/portal/encuestas"

const BASE = "*/api/eval-col/portal/encuestas"

const conflicto = (message: string, status = 409) => HttpResponse.json({ message }, { status })

export const portalEncuestasHandlers = [
  // Antes que el genérico de /select/:categoria.
  http.get("*/api/eval-col/select/RESPUESTA_ENCUESTA", () => HttpResponse.json({ rows: RESPUESTAS_ENCUESTA })),

  http.get(`${BASE}/:id`, async ({ params, request }) => {
    await delay(200)
    const encuesta = ENCUESTAS_PORTAL.find((e) => e.pk_encuesta === Number(params.id))
    const matricula = new URL(request.url).searchParams.get("MATRICULA")
    if (!encuesta || !matricula) return conflicto("La encuesta no existe o no es para este estudiante.", 404)
    return HttpResponse.json({
      rows: [{ ...encuesta, ya_respondio: encuestasRespondidas.has(`${encuesta.pk_encuesta}:${matricula}`) }],
    })
  }),

  http.post(`${BASE}/:id/respuestas`, async ({ params, request }) => {
    await delay(300)
    const encuesta = ENCUESTAS_PORTAL.find((e) => e.pk_encuesta === Number(params.id))
    const body = (await request.json()) as {
      MATRICULA: number
      RESPUESTAS: { AFIRMACION: number; FK_TLV_RESPUESTA: number }[]
      COMENTARIOS: string | null
    }
    if (!encuesta) return conflicto("La encuesta no existe o no es para este estudiante.", 404)
    if (!encuesta.abierta) return conflicto("La encuesta ya cerró.")
    const clave = `${encuesta.pk_encuesta}:${body.MATRICULA}`
    if (encuestasRespondidas.has(clave)) return conflicto("Ya respondió esta encuesta.")
    const respondidas = new Set(body.RESPUESTAS.map((r) => r.AFIRMACION))
    if (encuesta.afirmaciones.some((a) => !respondidas.has(a.id))) {
      return conflicto("Responda todas las afirmaciones.", 400)
    }
    if ((body.COMENTARIOS ?? "").length > 500) return conflicto("Los comentarios admiten hasta 500 caracteres.", 400)
    encuestasRespondidas.add(clave)
    return HttpResponse.json({ rows: [{ fn_portal_encuesta_responder: encuesta.pk_encuesta }] })
  }),
]
