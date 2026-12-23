import { afterAll, beforeAll, describe, expect, it, vi } from "vitest"
import { setupServer } from "msw/node"

import { toDocumentoDetalle, type DocumentoDetalleRow } from "@/features/configuracion-reportes/api/rows"
import { ajustesDetalleDb } from "@/mocks/db/configuracion-reportes/detalle-documentos"
import { ajustesDb } from "@/mocks/db/configuracion-reportes/documentos"
import { configuracionReportesDetalleHandlers } from "@/mocks/handlers/configuracion-reportes-detalle"
import { conJsonbEnTexto } from "@/mocks/handlers/configuracion-reportes-helpers"

const server = setupServer(...configuracionReportesDetalleHandlers)
beforeAll(() => {
  vi.stubGlobal("location", new URL("http://localhost/"))
  server.listen({ onUnhandledRequest: "error" })
})
afterAll(() => {
  server.close()
  vi.unstubAllGlobals()
})

const BASE = "http://localhost/api/eval-col/configuracion-reportes/documentos"
const leer = async (r: Response) => toDocumentoDetalle(((await r.json()) as { rows: DocumentoDetalleRow[] }).rows[0])
const enviar = (id: number, body: unknown) =>
  fetch(`${BASE}/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  })
const guardar = (id: number, body: Record<string, unknown>) => enviar(id, conJsonbEnTexto(body))
const mensaje = async (r: Response) => ((await r.json()) as { message: string }).message

describe("mock del detalle de un documento", () => {
  it("la constancia: texto y firmas editables, con Numeración por número y Opciones", async () => {
    const d = await leer(await fetch(`${BASE}/1`))
    expect(d.pestanas).toEqual(["TEXTO", "FIRMAS", "PRESENTACION", "NUMERACION", "OPCIONES"])
    expect(d.texto.campos.filter((c) => c.obligatorio).map((c) => c.etiqueta)).toEqual(["Estudiante", "Documento del estudiante"])
    expect(d.firmas).toMatchObject({ ajustable: true, soloLectura: false, maximo: 3 })
    expect(d.firmas.firmantes.map((f) => [f.cargo, f.protegido])).toEqual([
      ["RECTOR", true],
      ["SECRETARIO", true],
    ])
    expect(d.numeracion).toMatchObject({ admite: true, tipo: "NUMERO", siguienteNumero: 13, ultimoTexto: "CE-2027-0012", prefijo: "CE", reinicio: "CADA_ANIO_LECTIVO" })
    expect(d.opciones.opciones).toEqual([expect.objectContaining({ codigo: "PORTAL", valor: false, valorBase: false })])
  })

  it("el diploma tiene firmas fijas y sin encargados", async () => {
    const d = await leer(await fetch(`${BASE}/8`))
    expect(d.firmas).toMatchObject({ soloLectura: true, ajustable: false, encargados: [] })
  })

  it("el informe de período admite Texto, Firmas y Opciones, sin Numeración", async () => {
    const d = await leer(await fetch(`${BASE}/5`))
    expect(d.pestanas).toEqual(["TEXTO", "FIRMAS", "PRESENTACION", "OPCIONES"])
    expect(d.texto.admite).toBe(true)
    expect(d.numeracion.admite).toBe(false)
  })

  it("el informe final admite Opciones con Foto del estudiante No y Puesto Sí", async () => {
    const d = await leer(await fetch(`${BASE}/6`))
    expect(d.pestanas).toContain("OPCIONES")
    expect(d.opciones.opciones.map((o) => [o.codigo, o.valor])).toEqual([
      ["FOTO_ESTUDIANTE", false],
      ["PUESTO", true],
    ])
  })

  it("el reporte de la unidad no admite Presentación", async () => {
    const d = await leer(await fetch(`${BASE}/7`))
    expect(d.pestanas).toEqual(["OPCIONES"])
    expect(d.presentacion.admite).toBe(false)
  })

  it("404 con un documento que no existe", async () => {
    expect((await fetch(`${BASE}/999`)).status).toBe(404)
  })
})

describe("mock de guardar", () => {
  it("rechaza un texto sin el campo obligatorio, con el mensaje del back", async () => {
    const r = await guardar(1, {
      TEXTO: "[Establecimiento] certifica que [Estudiante] cursa el grado [Grado].",
    })
    expect(r.status).toBe(400)
    expect(await mensaje(r)).toBe("El texto debe incluir el campo [Documento del estudiante].")
  })

  it("rechaza un texto corto", async () => {
    expect(await mensaje(await guardar(1, { TEXTO: "Muy corto" }))).toBe("El texto debe tener entre 20 y 2000 caracteres.")
  })

  it("las firmas fijas no se cambian y el diploma no admite encargado", async () => {
    const firmas = [{ CARGO: "RECTOR", CARGO_MOSTRADO: "Rectora", ORDEN: 1 }]
    expect(await mensaje(await guardar(8, { FIRMAS: firmas }))).toContain("las fija la plantilla base")
    const encargados = [
      {
        CARGO: "RECTOR",
        FK_FUNCIONARIO: 14,
        CARGO_MOSTRADO: "Rector encargado",
        DESDE: "2027-10-15",
        HASTA: "2027-10-30",
      },
    ]
    expect(await mensaje(await guardar(8, { ENCARGADOS: encargados }))).toContain("no admite firmante encargado")
  })

  it("quitar un cargo con encargado es 409", async () => {
    const r = await guardar(1, {
      FIRMAS: [{ CARGO: "SECRETARIO", CARGO_MOSTRADO: "Secretaria", ORDEN: 2 }],
    })
    expect(r.status).toBe(409)
    expect(await mensaje(r)).toBe("No se puede quitar el cargo Rector(a): tiene un firmante encargado registrado.")
  })

  it("cuatro firmantes, un orden repetido y un coordinador sin funcionario se rechazan", async () => {
    const f = (CARGO: string, ORDEN: number, extra = {}) => ({
      CARGO,
      CARGO_MOSTRADO: "Cargo",
      ORDEN,
      ...extra,
    })
    expect(
      await mensaje(
        await guardar(2, {
          FIRMAS: [f("RECTOR", 1), f("SECRETARIO", 2), f("COORDINADOR", 3), f("OTRO_FUNCIONARIO", 3)],
        }),
      ),
    ).toBe("Un documento admite hasta 3 firmantes.")
    expect(await mensaje(await guardar(2, { FIRMAS: [f("RECTOR", 1), f("SECRETARIO", 1)] }))).toBe("Dos firmantes no pueden tener el mismo orden.")
    expect(await mensaje(await guardar(2, { FIRMAS: [f("COORDINADOR", 1)] }))).toBe("Elija el funcionario que firma.")
  })

  it("guarda el texto y devuelve el documento Ajustado con lo nuevo", async () => {
    const texto = "[Establecimiento] certifica que [Estudiante], con documento [Documento del estudiante], cursa [Grado]."
    const d = await leer(await guardar(2, { TEXTO: texto }))
    expect(d.estado).toBe("AJUSTADO")
    expect(d.texto.texto).toBe(texto)
    expect(d.ultimaModificacion).not.toBeNull()
    delete ajustesDb[1][2]
    delete ajustesDetalleDb[1][2]
  })

  it("sin ninguna sección no hay nada que guardar", async () => {
    expect(await mensaje(await guardar(1, {}))).toBe("No hay cambios para guardar.")
  })

  it("un JSONB que llega como objeto anidado queda vacío, como en query-service", async () => {
    const firmas = [{ CARGO: "RECTOR", CARGO_MOSTRADO: "Rectora", ORDEN: 1 }]
    expect(await mensaje(await enviar(2, { FIRMAS: firmas }))).toBe("No hay cambios para guardar.")
  })
})

describe("mock de funcionarios-opciones", () => {
  const lista = async (query: string) =>
    (
      (await (await fetch(`${BASE}/1/funcionarios-opciones?${query}`)).json()) as {
        rows: { nombre: string; protegido: boolean }[]
      }
    ).rows

  it("Rector(a) devuelve el de Establecimiento, protegido; Responsable de grupo, ninguno", async () => {
    expect(await lista("CARGO=RECTOR")).toEqual([expect.objectContaining({ nombre: "Martha Lucía Pardo Gómez", protegido: true })])
    expect(await lista("CARGO=RESPONSABLE_GRUPO")).toEqual([])
  })

  it("Coordinador filtra por la búsqueda sin tildes ni mayúsculas", async () => {
    expect((await lista("CARGO=COORDINADOR&Q=maria")).map((f) => f.nombre)).toEqual(["Ana María Cifuentes"])
    expect((await lista("CARGO=COORDINADOR&LIMIT=2")).length).toBe(2)
  })
})
