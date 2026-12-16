import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest"
import { setupServer } from "msw/node"

import { toEncabezadoPie, type EncabezadoPieRow } from "@/features/configuracion-reportes/api/rows-encabezado"
import { createMockAccessToken, findUserByEmail } from "@/mocks/db/auth"
import { archivosMembreteDb, encabezadosDb } from "@/mocks/db/configuracion-reportes/encabezado-pie"
import { configuracionReportesEncabezadoHandlers } from "@/mocks/handlers/configuracion-reportes-encabezado"

const server = setupServer(...configuracionReportesEncabezadoHandlers)
const inicial = structuredClone(encabezadosDb)
beforeAll(() => {
  vi.stubGlobal("location", new URL("http://localhost/"))
  server.listen({ onUnhandledRequest: "error" })
})
afterEach(() => {
  for (const k of Object.keys(encabezadosDb)) delete encabezadosDb[Number(k)]
  Object.assign(encabezadosDb, structuredClone(inicial))
})
afterAll(() => {
  server.close()
  vi.unstubAllGlobals()
})

const URL_ENCABEZADO = "http://localhost/api/eval-col/configuracion-reportes/encabezado-pie"
const URL_MEMBRETE = "http://localhost/api/files/eval-col/configuracion-reportes/encabezado-pie/membrete"
const leer = async (r: Response) => toEncabezadoPie(((await r.json()) as { rows: EncabezadoPieRow[] }).rows[0])
const mensaje = async (r: Response) => ((await r.json()) as { message: string }).message
const guardar = (body: unknown, headers: Record<string, string> = {}) =>
  fetch(URL_ENCABEZADO, { method: "PUT", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body) })
const superadministrador = () => ({ Authorization: `Bearer ${createMockAccessToken(findUserByEmail("admin@example.com")!)}` })
const subir = (nombre: string, bytes = 10, headers: Record<string, string> = {}) => {
  const form = new FormData()
  form.append("ARCHIVO", new File([new Uint8Array(bytes)], nombre))
  return fetch(URL_MEMBRETE, { method: "POST", body: form, headers })
}

describe("mock del encabezado y pie", () => {
  it("el GET trae lo guardado con los datos del establecimiento", async () => {
    const e = await leer(await fetch(URL_ENCABEZADO))
    expect(e).toMatchObject({ establecimientoId: 1, tipo: "ESTANDAR", lema: "Formamos con excelencia", ajustado: true, soloLectura: false })
    expect(e.establecimiento).toMatchObject({ codigoDane: "168001000123", nit: "890.200.123-4" })
  })

  it("un establecimiento sin fila trae los valores por defecto", async () => {
    const e = await leer(await fetch(`${URL_ENCABEZADO}?ESTABLECIMIENTO=2`, { headers: superadministrador() }))
    expect(e).toMatchObject({ establecimientoId: 2, tipo: "ESTANDAR", encMunicipio: false, piePaginaWeb: false, ajustado: false, soloLectura: true, lema: "" })
  })

  it("el Superadministrador debe elegir el establecimiento y no puede guardar ni subir", async () => {
    const r = await fetch(URL_ENCABEZADO, { headers: superadministrador() })
    expect(r.status).toBe(400)
    expect(await mensaje(r)).toBe("Elija el establecimiento.")
    expect((await guardar({ TIPO: "ESTANDAR" }, superadministrador())).status).toBe(403)
    expect((await subir("membrete.png", 10, superadministrador())).status).toBe(403)
  })

  it("el PUT guarda y devuelve el encabezado como el GET; las banderas NULL conservan", async () => {
    const r = await guardar({ TIPO: "ESTANDAR", ENC_MUNICIPIO: true, ENC_NIT: null, LEMA: "  Nuevo lema ", TEXTO_PIE: "Aviso", FK_MEMBRETE: null })
    const e = await leer(r)
    expect(e).toMatchObject({ encMunicipio: true, encNit: true, lema: "Nuevo lema", textoPie: "Aviso" })
    expect((await leer(await fetch(URL_ENCABEZADO))).lema).toBe("Nuevo lema")
  })

  it("rechaza con el texto del back el tipo, el lema y el texto del pie", async () => {
    expect(await mensaje(await guardar({ TIPO: "OTRO" }))).toBe('Elija el tipo de encabezado: el valor "OTRO" no es válido.')
    expect(await mensaje(await guardar({ TIPO: "ESTANDAR", LEMA: "a".repeat(151) }))).toBe("El lema no puede superar 150 caracteres.")
    expect(await mensaje(await guardar({ TIPO: "ESTANDAR", TEXTO_PIE: "a".repeat(201) }))).toBe("El texto adicional del pie no puede superar 200 caracteres.")
  })

  it("con Membrete propio el membrete es obligatorio y debe existir", async () => {
    const sin = await guardar({ TIPO: "MEMBRETE_PROPIO", FK_MEMBRETE: null })
    expect(sin.status).toBe(400)
    expect(await mensaje(sin)).toBe("Cargue el membrete del establecimiento.")
    expect(await mensaje(await guardar({ TIPO: "MEMBRETE_PROPIO", FK_MEMBRETE: 1 }))).toBe("El archivo de el membrete no se encontró; vuelva a cargarlo.")
    const e = await leer(await guardar({ TIPO: "MEMBRETE_PROPIO", FK_MEMBRETE: 9500 }))
    expect(e).toMatchObject({ tipo: "MEMBRETE_PROPIO", fkMembrete: 9500, membreteNombre: "membrete-iecentral.png" })
  })

  it("la subida devuelve el pk del archivo, que luego se referencia al guardar", async () => {
    const r = await subir("mi-membrete.svg")
    const { rows } = (await r.json()) as { rows: { pk_tarchivo: number }[] }
    expect(archivosMembreteDb[rows[0].pk_tarchivo]).toBe("mi-membrete.svg")
    const e = await leer(await guardar({ TIPO: "MEMBRETE_PROPIO", FK_MEMBRETE: rows[0].pk_tarchivo }))
    expect(e.membreteNombre).toBe("mi-membrete.svg")
  })

  it("la subida rechaza el formato y el peso", async () => {
    expect(await mensaje(await subir("membrete.pdf"))).toBe("El membrete debe ser un archivo PNG, JPG o SVG.")
    expect(await mensaje(await subir("membrete.png", 2 * 1024 * 1024 + 1))).toBe("El archivo del membrete no puede pesar más de 2 MB.")
  })
})
