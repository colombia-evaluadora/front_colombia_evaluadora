import { delay, http, HttpResponse } from "msw"

import { establishmentsRowsDb } from "@/mocks/db/establishments"
import { TEMAS_ORIENTACION_MOCK } from "@/mocks/db/temas-orientacion"

import type { OrientacionRecibidaDetalle } from "@/features/establishment/institution/api/types/orientacion"

/**
 * Pestaña Orientaciones de Establecimientos (sso V433, `/cobertura-academica/orientaciones-recibidas`).
 * IE Central trae las cuatro del prototipo (E.1.ORI.3): dos Enviadas, el «(2)» de la pestaña; IE San
 * José ninguna (E.1.ORI.5). Sin establecimiento (usuario del EE) se toma el primero.
 */
const BASE = "*/api/eval-col/cobertura-academica/orientaciones-recibidas"

const tema = (valor: string) => TEMAS_ORIENTACION_MOCK.find((t) => t.valor === valor) ?? TEMAS_ORIENTACION_MOCK[0]

function semilla(): OrientacionRecibidaDetalle[] {
  const ee = establishmentsRowsDb[0]
  if (!ee) return []
  const fila = (
    id: number,
    fechaEnvio: string,
    temaValor: string,
    orientacion: string,
    enviadaPor: string,
    fechaAtencion: string | null,
    respuesta: string | null = null,
  ): OrientacionRecibidaDetalle => ({
    id,
    establecimientoId: ee.id,
    establecimiento: ee.name,
    fechaEnvio,
    temaId: tema(temaValor).pk,
    tema: tema(temaValor).nombre,
    orientacion,
    enviadaPor,
    estado: fechaAtencion ? "ATENDIDA" : "ENVIADA",
    fechaAtencion,
    respuesta,
    respondidaPor: respuesta ? ee.rector : null,
    alerta: null,
  })
  return [
    fila(4, "2027-05-02", "EXTRAEDAD", "Priorizar la nivelación de los estudiantes con extraedad en Sexto y Séptimo durante el primer semestre.", "Supervisor territorial", null),
    fila(3, "2027-04-30", "INASISTENCIA", "Revisar los casos con inasistencia superior al 20 % y reportar las acciones de seguimiento.", "Supervisor territorial", null),
    fila(
      2,
      "2027-04-28",
      "INCLUSION",
      "Revisar los PIAR sin actualizar de los estudiantes con discapacidad matriculados en 2027.",
      "Administrador territorial",
      "2027-05-03",
      "Se actualizaron los PIAR pendientes con los docentes de apoyo.",
    ),
    fila(
      1,
      "2027-04-12",
      "MATRICULA",
      "Confirmar la proyección de cupos de Transición y Primero antes del cierre de la inscripción.",
      "Administrador territorial",
      "2027-04-15",
      "Proyección confirmada: 80 cupos en Transición y 120 en Primero.",
    ),
  ]
}

const orientacionesDb = semilla()

const conDatos = (datos: unknown) => HttpResponse.json({ rows: [{ datos }] })

export const orientacionesRecibidasHandlers = [
  http.post(`${BASE}/consulta`, async ({ request }) => {
    await delay(200)
    const body = (await request.json().catch(() => ({}))) as {
      FILTERS?: { FK_ESTABLECIMIENTO?: number | null; SEARCH?: string | null; ESTADO?: string | null; FK_TLV_TEMA?: number | null }
      PAGEINDEX?: number
      PAGESIZE?: number
    }
    const f = body.FILTERS ?? {}
    const eeId = f.FK_ESTABLECIMIENTO ?? establishmentsRowsDb[0]?.id
    const delEe = orientacionesDb.filter((o) => o.establecimientoId === eeId)
    const texto = (f.SEARCH ?? "").toLowerCase()
    const filas = delEe.filter(
      (o) =>
        (!texto || o.orientacion.toLowerCase().includes(texto) || o.tema.toLowerCase().includes(texto)) &&
        (!f.ESTADO || o.estado === f.ESTADO) &&
        (f.FK_TLV_TEMA == null || o.temaId === f.FK_TLV_TEMA),
    )
    const size = body.PAGESIZE || 10
    const page = body.PAGEINDEX ?? 0
    return conDatos({
      total: filas.length,
      pendientes: delEe.filter((o) => o.estado === "ENVIADA").length,
      filas: filas.slice(page * size, page * size + size).map(({ respuesta: _r, respondidaPor: _p, alerta: _a, ...fila }) => fila),
    })
  }),

  http.get(`${BASE}/:id`, async ({ params }) => {
    await delay(150)
    return conDatos(orientacionesDb.find((o) => o.id === Number(params.id)) ?? null)
  }),

  http.post(`${BASE}/:id/responder`, async ({ params, request }) => {
    await delay(300)
    const o = orientacionesDb.find((x) => x.id === Number(params.id))
    if (!o) return HttpResponse.json({ message: "No se encontró la orientación." }, { status: 404 })
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>
    o.respuesta = String(body.RESPUESTA ?? "")
    o.estado = "ATENDIDA"
    o.fechaAtencion = new Date().toISOString().slice(0, 10)
    o.respondidaPor = establishmentsRowsDb.find((e) => e.id === o.establecimientoId)?.rector ?? null
    return HttpResponse.json({ rows: [{ id: o.id }] })
  }),
]
