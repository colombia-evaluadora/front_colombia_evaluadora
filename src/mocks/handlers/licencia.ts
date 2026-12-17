import { delay, http, HttpResponse } from "msw"

import {
  CUPO_ADICIONAL_MAX,
  MOTIVO_MAX,
  MOTIVO_MIN,
} from "@/features/administration/licencia/api/types"
import { escenarioLicencia, licenciaDb, solicitudesAmpliacionDb } from "@/mocks/db/licencia"

// Forma pedida al back (docs/licencia/pendientes-back.md): `{ rows: [{ resultado }] }`.
const resultado = (data: unknown) => HttpResponse.json({ rows: [{ resultado: data }] })
const error = (status: number, message: string) => HttpResponse.json({ message }, { status })

export const licenciaHandlers = [
  http.get("/api/eval-col/licencia", async () => {
    await delay(200)
    return resultado(licenciaDb())
  }),

  http.post("/api/eval-col/licencia/solicitudes-ampliacion", async ({ request }) => {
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
      return error(503, "No hay conexión con el servicio de licencias. Intente enviar la solicitud cuando se restablezca.")
    }
    solicitudesAmpliacionDb.push({ cupoAdicional: cupo, motivo, fecha: new Date().toISOString() })
    return HttpResponse.json({ rows: [{ status: "success", message: "Solicitud enviada." }] }, { status: 201 })
  }),
]
