import { http, HttpResponse, delay } from "msw"

import { cuestionarioMock, intentoMock, revisionMock } from "@/mocks/db/cuestionario"

const BASE = "/api/eval-col/planeador"

/** Id de actividad con cada estado: ver `mocks/db/cuestionario.ts`. */
export const planeadorCuestionarioHandlers = [
  http.get(`${BASE}/actividades/:id/cuestionario`, async ({ params }) => {
    await delay(120)
    return HttpResponse.json({ cuestionario: cuestionarioMock(Number(params.id)) })
  }),

  http.get(`${BASE}/actividades/:id/cuestionario/estudiantes`, async ({ params, request }) => {
    await delay(120)
    const url = new URL(request.url)
    const buscar = url.searchParams.get("search")?.toLowerCase() ?? ""
    const estadoRevision = url.searchParams.get("estado_revision")
    const estadoPublicacion = url.searchParams.get("estado_publicacion")
    const rows = revisionMock(Number(params.id)).filter(
      (r) =>
        r.estudiante.toLowerCase().includes(buscar) &&
        (!estadoRevision || r.estadoRevision === estadoRevision) &&
        (!estadoPublicacion || r.estadoPublicacion === estadoPublicacion),
    )
    return HttpResponse.json({ rows: rows.map((r) => ({ ...r, totalCount: rows.length })) })
  }),

  http.get(`${BASE}/cuestionario/intentos/:id`, async ({ params }) => {
    await delay(120)
    return HttpResponse.json({ intento: intentoMock(Number(params.id)) })
  }),

  http.put(`${BASE}/actividades/:id/cuestionario`, async ({ params }) => {
    await delay(150)
    return HttpResponse.json({ fn_cuestionario_guardar: 500 + Number(params.id) })
  }),

  http.post(`${BASE}/actividades/:id/cuestionario/habilitar`, async () => {
    await delay(150)
    return HttpResponse.json({ rows: [] })
  }),

  http.post(`${BASE}/actividades/:id/cuestionario/retirar`, async () => {
    await delay(150)
    return HttpResponse.json({ rows: [] })
  }),

  http.put(`${BASE}/actividades/:id/cuestionario/estudiantes/:estudiante/adaptacion`, async ({ params }) => {
    await delay(150)
    return HttpResponse.json({ fn_cuestionario_adaptacion_guardar: Number(params.estudiante) })
  }),

  http.patch(`${BASE}/actividades/:id/cuestionario/estudiantes/:estudiante/adaptacion/eliminar`, async () => {
    await delay(150)
    return HttpResponse.json({ rows: [] })
  }),

  http.put(`${BASE}/cuestionario/intentos/:id/calificacion`, async ({ params }) => {
    await delay(150)
    return HttpResponse.json({
      calificacion: {
        pkIntento: Number(params.id),
        puntos: 10,
        puntosPosibles: 10,
        porcentaje: 100,
        estadoRevision: "CALIFICADO",
        respuestasSinCalificar: 0,
      },
    })
  }),

  http.post(`${BASE}/actividades/:id/cuestionario/publicar`, async ({ request }) => {
    await delay(200)
    const body = (await request.json()) as { ESTUDIANTES?: number[] }
    const resultado = (body.ESTUDIANTES ?? []).map((pk) => ({
      pkTactividadEstudiante: pk,
      porcentaje: 80,
      estado: "PUBLICADO",
      pkSolicitud: null,
    }))
    return HttpResponse.json({ publicacion: resultado })
  }),

  http.post(`${BASE}/actividades/:id/cuestionario/estudiantes/:estudiante/valoracion-alternativa`, async ({ params }) => {
    await delay(150)
    return HttpResponse.json({ fn_cuestionario_valoracion_alternativa: Number(params.estudiante) })
  }),
]
