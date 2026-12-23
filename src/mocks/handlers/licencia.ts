import { env } from "@/config/env"
import { delay, http, HttpResponse } from "msw"

import {
  CUPO_ADICIONAL_MAX,
  MOTIVO_MAX,
  MOTIVO_MIN,
} from "@/features/administration/licencia/api/types"
import { escenarioLicencia, licenciaDb, solicitudesAmpliacionDb } from "@/mocks/db/licencia"

const SIN_CONEXION = "No hay conexión con el servicio de licencias. Intente de nuevo cuando se restablezca."
const CUPO = `/api/sso-admin/licencia/${env.NAME}`

const resultado = (data: unknown) => HttpResponse.json({ rows: [{ resultado: data }] })
const error = (status: number, message: string) => HttpResponse.json({ message }, { status })

export const licenciaHandlers = [
  http.get("/api/eval-col/licencia", async () => {
    await delay(200)
    return resultado(licenciaDb())
  }),

  http.post(`${CUPO}/reservas`, async () => {
    await delay(150)
    const { conectado, estado, cupoContratado, cupoUtilizado, cupoEnTramite } = licenciaDb()
    if (!conectado) return error(503, SIN_CONEXION)
    if (estado !== "VIGENTE") return error(409, "La licencia no está vigente: no se pueden crear establecimientos.")
    if (cupoUtilizado + cupoEnTramite >= cupoContratado) {
      return error(409, "El cupo de establecimientos de la licencia está completo.")
    }
    return HttpResponse.json({ exigida: true, id: crypto.randomUUID() })
  }),

  http.post(`${CUPO}/reservas/:id/abandonar`, () => new HttpResponse(null, { status: 204 })),

  http.post(`${CUPO}/ampliaciones`, async ({ request }) => {
    await delay(300)
    const body = (await request.json()) as { CUPO_ADICIONAL?: number; MOTIVO?: string }
    const cupo = Number(body.CUPO_ADICIONAL)
    const motivo = (body.MOTIVO ?? "").trim()
    if (!Number.isInteger(cupo) || cupo < 1 || cupo > CUPO_ADICIONAL_MAX) {
      return error(400, "El cupo adicional debe ser un número entero mayor que cero.")
    }
    if (motivo.length < MOTIVO_MIN || motivo.length > MOTIVO_MAX) {
      return error(400, `El motivo debe tener entre ${MOTIVO_MIN} y ${MOTIVO_MAX} caracteres.`)
    }
    if (escenarioLicencia() === "sin-conexion") {
      return error(503, SIN_CONEXION)
    }
    solicitudesAmpliacionDb.push({ cupoAdicional: cupo, motivo, fecha: new Date().toISOString() })
    return HttpResponse.json({ message: "Solicitud enviada." }, { status: 201 })
  }),
]
