import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest"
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
afterEach(() => {
  for (const pk of [1, 3, 4, 5, 8]) {
    delete ajustesDb[1]?.[pk]
    delete ajustesDetalleDb[1]?.[pk]
  }
})
afterAll(() => {
  server.close()
  vi.unstubAllGlobals()
})

const BASE = "http://localhost/api/eval-col/configuracion-reportes/documentos"
const leer = async (r: Response) => toDocumentoDetalle(((await r.json()) as { rows: DocumentoDetalleRow[] }).rows[0])
const guardar = (id: number, body: Record<string, unknown>) =>
  fetch(`${BASE}/${id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(conJsonbEnTexto(body)) })
const mensaje = async (r: Response) => ((await r.json()) as { message: string }).message

describe("mock de la numeración", () => {
  it("un libro trae libro en curso, siguiente folio, último folio y cuándo abre otro", async () => {
    const d = await leer(await fetch(`${BASE}/3`))
    expect(d.numeracion).toMatchObject({ tipo: "LIBRO", libroEnCurso: 5, siguienteFolio: 65, ultimoFolio: 64, libroNuevoCada: "PERIODO_ACADEMICO" })
  })

  it("el siguiente folio no puede ser menor que el último emitido, con el texto del back", async () => {
    const libro = { LIBRO_EN_CURSO: 5, LIBRO_NUEVO_CADA: "PERIODO_ACADEMICO" }
    const r = await guardar(3, { NUMERACION: { ...libro, SIGUIENTE_FOLIO: 64 } })
    expect(r.status).toBe(400)
    expect(await mensaje(r)).toBe("El siguiente folio debe ser mayor que 064, el último emitido en el Libro 5.")
  })

  it("rangos y obligatorios del libro", async () => {
    const folio = (extra: object) => guardar(3, { NUMERACION: { LIBRO_EN_CURSO: 5, SIGUIENTE_FOLIO: 70, LIBRO_NUEVO_CADA: "GRADO", ...extra } })
    expect(await mensaje(await folio({ LIBRO_EN_CURSO: 1000 }))).toBe("El libro en curso debe estar entre 1 y 999.")
    expect(await mensaje(await folio({ SIGUIENTE_FOLIO: 10000 }))).toBe("El siguiente folio debe estar entre 1 y 9999.")
    expect(await mensaje(await folio({ LIBRO_NUEVO_CADA: null }))).toBe("Elija cuándo se abre un libro nuevo.")
  })

  it("con otro libro en curso el folio mínimo no aplica y se guarda", async () => {
    const d = await leer(await guardar(3, { NUMERACION: { LIBRO_EN_CURSO: 6, SIGUIENTE_FOLIO: 1, LIBRO_NUEVO_CADA: "NUNCA" } }))
    expect(d.numeracion).toMatchObject({ libroEnCurso: 6, siguienteFolio: 1, ultimoFolio: null, libroNuevoCada: "NUNCA" })
    expect(d.estado).toBe("AJUSTADO")
  })

  it("un documento numerado valida el número mínimo y el prefijo", async () => {
    const numero = (extra: object) => guardar(1, { NUMERACION: { SIGUIENTE_NUMERO: 20, PREFIJO: "CE", REINICIO: "CADA_ANIO_LECTIVO", ...extra } })
    expect(await mensaje(await numero({ SIGUIENTE_NUMERO: 12 }))).toBe("El siguiente número debe ser mayor que 12, el último emitido (CE-2027-0012).")
    expect(await mensaje(await numero({ PREFIJO: "CE 2027" }))).toBe("El prefijo admite solo letras, números y guion, sin espacios, hasta 10 caracteres.")
    expect(await mensaje(await numero({ PREFIJO: "ABCDEFGHIJK" }))).toBe("El prefijo admite solo letras, números y guion, sin espacios, hasta 10 caracteres.")
    expect(await mensaje(await numero({ SIGUIENTE_NUMERO: 1000000 }))).toBe("El siguiente número debe estar entre 1 y 999999.")
    expect(await mensaje(await numero({ REINICIO: null }))).toBe("Elija cuándo se reinicia la numeración.")
    const d = await leer(await numero({ PREFIJO: "CE-A" }))
    expect(d.numeracion).toMatchObject({ siguienteNumero: 20, prefijo: "CE-A", reinicio: "CADA_ANIO_LECTIVO" })
  })

  it("el diploma sigue continuo y su último número también bloquea", async () => {
    const d = await leer(await fetch(`${BASE}/8`))
    expect(d.numeracion).toMatchObject({ tipo: "NUMERO", siguienteNumero: 128, ultimoNumero: 127, prefijo: null, reinicio: "CONTINUO" })
    expect(await mensaje(await guardar(8, { NUMERACION: { SIGUIENTE_NUMERO: 127, REINICIO: "CONTINUO" } }))).toBe(
      "El siguiente número debe ser mayor que 127, el último emitido (127).",
    )
  })

  it("no se mezclan los campos de un libro con los de un número", async () => {
    expect(await mensaje(await guardar(3, { NUMERACION: { SIGUIENTE_NUMERO: 5 } }))).toBe(
      '"Libro de registro de calificaciones finales" se numera por libro y folio: no lleva número, prefijo ni reinicio.',
    )
    expect(await mensaje(await guardar(1, { NUMERACION: { LIBRO_EN_CURSO: 1 } }))).toBe(
      '"Constancia de estudio" se numera con un número propio: no lleva libro ni folio.',
    )
  })
})

describe("mock de la presentación", () => {
  it("modelos-opciones devuelve solo los Activos, el predeterminado primero", async () => {
    const r = await fetch(`${BASE}/3/modelos-opciones`)
    const filas = ((await r.json()) as { rows: { nombre: string; predeterminado: boolean }[] }).rows
    expect(filas.map((f) => f.nombre)).toEqual(["Institucional", "Clásico"])
    expect(filas[0].predeterminado).toBe(true)
  })

  it("el carné no ofrece márgenes y el libro exige modelo", async () => {
    const carne = await leer(await fetch(`${BASE}/4`))
    expect(carne.presentacion).toMatchObject({ admiteMargenes: false, requiereModelo: true, margenMm: null })
    expect(await mensaje(await guardar(4, { PRESENTACION: { MARGEN_MM: 10, FK_MODELO: 1 } }))).toBe('"Carné estudiantil" no admite márgenes.')
    expect(await mensaje(await guardar(3, { PRESENTACION: { MARGEN_MM: 10 } }))).toBe("Elija el modelo gráfico del documento.")
  })

  it("márgenes de 5 a 40 y solo modelos activos", async () => {
    expect(await mensaje(await guardar(3, { PRESENTACION: { MARGEN_MM: 41, FK_MODELO: 1 } }))).toBe("El margen debe estar entre 5 y 40 mm.")
    expect(await mensaje(await guardar(3, { PRESENTACION: { MARGEN_MM: 4, FK_MODELO: 1 } }))).toBe("El margen debe estar entre 5 y 40 mm.")
    expect(await mensaje(await guardar(3, { PRESENTACION: { MARGEN_MM: 10, FK_MODELO: 3 } }))).toBe("Elija un modelo gráfico activo del documento.")
  })

  it("sube la marca de agua, la referencia al guardar y la devuelve con su nombre", async () => {
    const form = new FormData()
    form.append("ARCHIVO", new File(["png"], "escudo.png", { type: "image/png" }))
    const subida = await fetch("http://localhost/api/files/eval-col/configuracion-reportes/documentos/3/marca-agua", { method: "POST", body: form })
    const pk = ((await subida.json()) as { rows: { pk_tarchivo: number }[] }).rows[0].pk_tarchivo
    const d = await leer(await guardar(3, { PRESENTACION: { MARCA_AGUA: pk, MARGEN_MM: 12, FK_MODELO: 2 } }))
    expect(d.presentacion).toMatchObject({ marcaAgua: pk, marcaAguaNombre: "escudo.png", margenMm: 12, fkModelo: 2, modelo: "Clásico" })
  })

  it("rechaza una marca que no es PNG y una referencia a un archivo que no se subió", async () => {
    const form = new FormData()
    form.append("ARCHIVO", new File(["jpg"], "escudo.jpg", { type: "image/jpeg" }))
    const subida = await fetch("http://localhost/api/files/eval-col/configuracion-reportes/documentos/3/marca-agua", { method: "POST", body: form })
    expect(subida.status).toBe(400)
    expect(await mensaje(await guardar(3, { PRESENTACION: { MARCA_AGUA: 1, FK_MODELO: 1 } }))).toBe(
      "El archivo de la marca de agua no se encontró; vuelva a cargarlo.",
    )
  })
})

describe("mock de las opciones", () => {
  it("el boletín trae sus cuatro opciones con el valor de la base", async () => {
    const d = await leer(await fetch(`${BASE}/5`))
    expect(d.opciones.opciones.map((o) => [o.codigo, o.valor])).toEqual([
      ["FOTO_ESTUDIANTE", false],
      ["PUESTO", true],
      ["LISTADO_COMPORTAMIENTOS", true],
      ["RECONOCIMIENTOS", true],
    ])
  })

  it("el reporte de la unidad trae 14 opciones, Adaptaciones apagada y las de un enfoque marcadas", async () => {
    const { opciones } = (await leer(await fetch(`${BASE}/7`))).opciones
    expect(opciones).toHaveLength(14)
    expect(opciones.find((o) => o.codigo === "ADAPTACIONES")).toMatchObject({ valor: false, valorBase: false })
    expect(opciones.find((o) => o.codigo === "REGISTRO_NARRATIVO")?.enfoque).toBe("FORMATIVO")
  })

  it("guarda las opciones y las devuelve con el valor nuevo", async () => {
    const d = await leer(await guardar(5, { OPCIONES: [{ CODIGO: "FOTO_ESTUDIANTE", VALOR: true }] }))
    expect(d.opciones.opciones.find((o) => o.codigo === "FOTO_ESTUDIANTE")).toMatchObject({ valor: true, valorBase: false })
    expect(d.opciones.opciones.find((o) => o.codigo === "PUESTO")?.valor).toBe(true)
  })

  it("rechaza un código ajeno, un valor que no es Sí o No y una opción repetida", async () => {
    expect(await mensaje(await guardar(5, { OPCIONES: [{ CODIGO: "PORTAL", VALOR: true }] }))).toBe('La opción "PORTAL" no corresponde al documento.')
    expect(await mensaje(await guardar(5, { OPCIONES: [{ CODIGO: "PUESTO", VALOR: "S" }] }))).toBe('La opción "PUESTO" solo admite Sí o No.')
    expect(
      await mensaje(
        await guardar(5, {
          OPCIONES: [
            { CODIGO: "PUESTO", VALOR: true },
            { CODIGO: "PUESTO", VALOR: false },
          ],
        }),
      ),
    ).toBe("Una opción no puede repetirse.")
  })

  it("una pestaña que el documento no tiene se rechaza", async () => {
    expect(await mensaje(await guardar(4, { OPCIONES: [{ CODIGO: "PUESTO", VALOR: true }] }))).toBe('El documento "Carné estudiantil" no tiene la pestaña Opciones.')
  })
})
