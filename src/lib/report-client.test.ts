// @vitest-environment jsdom
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest"
import { http, HttpResponse } from "msw"
import { setupServer } from "msw/node"

import { downloadReport, fetchReportPdf } from "@/lib/report-client"

const NO_CONFIGURADO = "Planilla auxiliar no está configurado. Pida al Superadministrador que lo registre y lo active en Configuración de Reportes."

const server = setupServer()
beforeAll(() => {
  server.listen({ onUnhandledRequest: "error" })
  // jsdom no trae `Blob.text()`, con el que se lee el error que llega como binario.
  Blob.prototype.text = function (this: Blob) {
    return new Promise((resolve) => {
      const lector = new FileReader()
      lector.onload = () => resolve(String(lector.result))
      lector.readAsText(this)
    })
  }
})
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

const responder = (status: number, cuerpo: object) => server.use(http.post("*/reportes/:clave", () => HttpResponse.json(cuerpo, { status })))

describe("mensaje de error de los reportes", () => {
  it("un reporte sin registrar (409, Regla 13) muestra el mensaje del back", async () => {
    responder(409, { status: 409, error: "Conflict", message: NO_CONFIGURADO })
    expect(await downloadReport("planilla-auxiliar", { format: "pdf" })).toEqual({ status: "error", message: NO_CONFIGURADO, codigo: 409 })
    await expect(fetchReportPdf("documento-vista-previa", {})).rejects.toThrow(NO_CONFIGURADO)
  })

  it("también si viene como ProblemDetail, y genérico solo si el back no dice nada", async () => {
    responder(409, { detail: NO_CONFIGURADO })
    expect((await downloadReport("planilla-auxiliar", { format: "pdf" })).message).toBe(NO_CONFIGURADO)
    responder(500, {})
    expect((await downloadReport("planilla-auxiliar", { format: "pdf" })).message).toBe("No se pudo generar el reporte.")
  })
})
