import { afterAll, beforeAll, describe, expect, it, vi } from "vitest"
import { setupServer } from "msw/node"

import { toPlantillaDetalle, type PlantillaDetalleRow } from "@/features/configuracion-reportes/api/rows-plantillas"
import { conJsonbEnTexto } from "@/mocks/handlers/configuracion-reportes-helpers"
import { configuracionReportesPlantillasHandlers } from "@/mocks/handlers/configuracion-reportes-plantillas"

const server = setupServer(...configuracionReportesPlantillasHandlers)
beforeAll(() => {
  vi.stubGlobal("location", new URL("http://localhost/"))
  server.listen({ onUnhandledRequest: "error" })
})
afterAll(() => {
  server.close()
  vi.unstubAllGlobals()
})

const API = "http://localhost/api/eval-col/configuracion-reportes"
const enviar = (method: string, ruta: string, body: Record<string, unknown> = {}) =>
  fetch(`${API}/${ruta}`, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(conJsonbEnTexto(body)) })
const filas = async <T>(r: Response) => ((await r.json()) as { rows: T[] }).rows
const detalle = async (r: Response) => toPlantillaDetalle((await filas<PlantillaDetalleRow>(r))[0])
const rechazo = async (r: Response) => [r.status, ((await r.json()) as { message: string }).message]

describe("mock de los documentos de la base", () => {
  it("ordena y pagina en el servidor", async () => {
    const lista = await filas<{ nombre: string; ajustado_en: number; total_count: number }>(await fetch(`${API}/plantillas-base?ORDEN=AJUSTADO_EN&DESC=true&SIZE=2`))
    expect(lista.map((p) => p.ajustado_en)).toEqual([27, 12])
    expect(lista[0].total_count).toBeGreaterThan(2)
  })

  it("apagar un nivel ajustado da 409 y con CONFIRMAR lo descarta", async () => {
    expect(await rechazo(await enviar("PUT", "plantillas-base/2", { NIVELES: { TEXTO: false } }))).toEqual([
      409,
      "3 establecimientos ajustaron Texto de este documento. Al apagarla, sus ajustes se descartan y usarán la base.",
    ])
    const d = await detalle(await enviar("PUT", "plantillas-base/2", { NIVELES: { TEXTO: false }, CONFIRMAR: true }))
    expect(d.niveles.find((n) => n.codigo === "TEXTO")).toMatchObject({ encendido: false, ajustadoEn: 0 })
  })

  it("crear, nombre repetido, activar sin el campo y activar", async () => {
    const d = await detalle(await enviar("POST", "plantillas-base", { GENERAL: { NOMBRE: "Constancia de prueba", FUENTE: "MATRICULA" } }))
    expect(d).toMatchObject({ estado: "BORRADOR", origen: "CREADO", nombre: "Constancia de prueba" })
    expect((await enviar("POST", "plantillas-base", { GENERAL: { NOMBRE: "constancia de PRUEBA", FUENTE: "MATRICULA" } })).status).toBe(409)
    expect(await rechazo(await enviar("PUT", `plantillas-base/${d.id}`, { GENERAL: { ESTADO: "ACTIVO" } }))).toEqual([
      400,
      "Para activar el documento, el texto debe incluir el campo Estudiante.",
    ])
    const activo = await detalle(await enviar("PUT", `plantillas-base/${d.id}`, { GENERAL: { ESTADO: "ACTIVO" }, TEXTO: "Se certifica que [Estudiante] estudia." }))
    expect(activo.estado).toBe("ACTIVO")
    const creados = await filas<{ accion: string }>(await fetch(`${API}/documentos-creados?FUENTE=MATRICULA`))
    expect(creados.map((c) => c.accion)).toContain("Generar constancia de prueba")
    expect((await enviar("PATCH", `plantillas-base/${d.id}/eliminar`)).status).toBe(200)
  })
})

describe("mock de avisos y modelos", () => {
  it("un aviso con datos de la evaluación se rechaza; restablecer devuelve el original", async () => {
    const asunto = "Su evaluación [Año] está lista"
    expect(await rechazo(await enviar("PUT", "avisos-correo/4", { ASUNTO: asunto, TEXTO: "Quedó en el nivel [Nivel], con [Calificación]." }))).toEqual([
      400,
      "El texto no puede incluir datos de la evaluación.",
    ])
    const [guardado] = await filas<{ modificado: boolean }>(await enviar("PUT", "avisos-correo/4", { ASUNTO: asunto, TEXTO: "Consulte su evaluación en [Enlace]." }))
    expect(guardado.modificado).toBe(true)
    const [original] = await filas<{ modificado: boolean; asunto: string }>(await enviar("POST", "avisos-correo/4/restablecer"))
    expect(original).toMatchObject({ modificado: false, asunto: "Su evaluación de desempeño [Año] está disponible" })
  })

  it("el predeterminado no se inactiva ni se elimina, y marcar otro lo reemplaza", async () => {
    expect((await enviar("PUT", "modelos-graficos/1", { ESTADO: "INACTIVO" })).status).toBe(400)
    expect((await enviar("PATCH", "modelos-graficos/1/eliminar")).status).toBe(409)
    expect((await enviar("PUT", "modelos-graficos/2", { PREDETERMINADO: true })).status).toBe(200)
    const lista = await filas<{ pk: number }>(await fetch(`${API}/modelos-graficos?Q=diploma&PREDETERMINADO=true`))
    expect(lista.map((m) => m.pk)).toEqual([2])
  })
})
