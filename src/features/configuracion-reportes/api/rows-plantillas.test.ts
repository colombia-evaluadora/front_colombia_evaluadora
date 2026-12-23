import { describe, expect, it } from "vitest"

import {
  toDocumentoCreado,
  toGeneralBody,
  toGenerarFilters,
  toModelosQuery,
  toOpcionesPlantillas,
  toPlantillaBody,
  toPlantillaDetalle,
  toPlantillaResumen,
  toPlantillasQuery,
} from "@/features/configuracion-reportes/api/rows-plantillas"
import { toVistaPreviaFilters } from "@/features/configuracion-reportes/api/rows"
import { plantillasBaseSearchSchema } from "@/features/configuracion-reportes/api/schema-plantillas"
import { borradorPlantilla, firmanteBase } from "@/features/configuracion-reportes/lib/plantilla-borrador"
import { filaDetalle, filaOpcionesPlantillas, plantillasDb } from "@/mocks/db/configuracion-reportes/plantillas-base"

const fila = (pk: number) => filaDetalle(plantillasDb.find((p) => p.pk === pk)!)
const JSONB = ["GENERAL", "OBLIGATORIOS", "FIRMAS", "PRESENTACION", "OPCIONES", "NIVELES"]
const leido = (body: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(body).map(([clave, valor]) => [clave, JSONB.includes(clave) ? JSON.parse(valor as string) : valor]))

describe("filas de Plantillas base", () => {
  it("el resumen pasa ids y conteos a número y acepta niveles como texto", () => {
    const r = toPlantillaResumen({
      pk: "12",
      codigo: "X",
      nombre: "Constancia",
      modulo: "Cobertura Educativa",
      origen: "SISTEMA",
      estado: "ACTIVO",
      niveles: '["Texto","Firmas"]',
      firmas_fijas: false,
      ajustado_en: "3",
      ultima_modificacion: null,
      puede_activar: false,
      puede_eliminar: false,
    })
    expect(r).toMatchObject({ id: 12, ajustadoEn: 3, niveles: ["Texto", "Firmas"] })
  })

  it("el detalle llega igual con los JSONB como objeto o como texto", () => {
    const row = fila(1)
    const enTexto = Object.fromEntries(Object.entries(row).map(([k, v]) => [k, v != null && typeof v === "object" ? JSON.stringify(v) : v])) as unknown as typeof row
    expect(toPlantillaDetalle(enTexto)).toEqual(toPlantillaDetalle(row))
    expect(toPlantillaDetalle(row).niveles.find((n) => n.codigo === "TEXTO")).toMatchObject({ encendido: true, ajustadoEn: 12 })
  })

  it("una pestaña que no admite llega vacía y un firmante por origen conserva el origen", () => {
    const d = toPlantillaDetalle(fila(7))
    expect(d.texto).toMatchObject({ admite: false, texto: "", campos: [] })
    expect(d.firmas.firmantes).toEqual([])
    expect(d.opciones.opciones).toHaveLength(14)
  })

  it("las opciones traen cada fuente con sus campos, estados y roles", () => {
    const o = toOpcionesPlantillas(filaOpcionesPlantillas())
    expect(o.fuentes.map((f) => [f.valor, f.campos.find((c) => c.principal)?.etiqueta])).toEqual([
      ["MATRICULA", "Estudiante"],
      ["FUNCIONARIO", "Funcionario"],
    ])
    expect(o.tamaniosPapel).toContainEqual({ value: "a4", label: "A4" })
  })

  it("un documento creado acepta sus estados como texto", () => {
    expect(toDocumentoCreado({ pk: "9", nombre: "N", accion: "Generar n", dirigida_a: true, estados: '["1"]' })).toEqual({
      id: 9,
      nombre: "N",
      accion: "Generar n",
      dirigidaA: true,
      estados: ["1"],
    })
  })
})

describe("parámetros de consulta", () => {
  it("ordena por la columna del back y no manda lo vacío", () => {
    const base = { buscar: " ", modulo: "", origen: "" as const, estado: "" as const, orden: "" as const, desc: true, page: 0, pageSize: 10 }
    expect(toPlantillasQuery(base)).toBe("PAGE=0&SIZE=10")
    expect(toPlantillasQuery({ ...base, orden: "ajustadoEn", origen: "CREADO" })).toBe("ORIGEN=CREADO&ORDEN=AJUSTADO_EN&DESC=true&PAGE=0&SIZE=10")
  })

  it("los filtros Sí o No de los modelos viajan como booleano", () => {
    expect(toModelosQuery({ buscar: "", estado: "", predeterminado: "N", enUso: "S", page: 1, pageSize: 20 })).toBe("PREDETERMINADO=false&EN_USO=true&PAGE=1&SIZE=20")
  })

  it("una URL inválida cae a «sin filtro»", () => {
    expect(plantillasBaseSearchSchema.parse({ pestana: "OTRA", origen: "X", page: "-1", predeterminado: true })).toMatchObject({ page: 0, pageSize: 10 })
  })
})

describe("toPlantillaBody", () => {
  const creado = borradorPlantilla(toPlantillaDetalle(fila(101)))
  const sistema = borradorPlantilla(toPlantillaDetalle(fila(1)))
  const put = { nuevo: false, creado: true, confirmar: false }

  it("manda solo lo que cambió, con los JSONB como texto", () => {
    const actual = {
      ...creado,
      general: { ...creado.general, estado: "ACTIVO" as const },
      texto: "Se certifica que [Estudiante] estudia aquí.",
      obligatorios: ["Estudiante", "Grado"],
      firmas: creado.firmas.slice(0, 1),
      marcaAgua: { id: 5, nombre: "x.png" },
      niveles: { ...creado.niveles, TEXTO: false },
    }
    const body = toPlantillaBody({ ...put, confirmar: true }, creado, actual)
    for (const clave of Object.keys(body).filter((k) => JSONB.includes(k))) expect(typeof body[clave]).toBe("string")
    expect(leido(body)).toEqual({
      GENERAL: { ESTADO: "ACTIVO" },
      TEXTO: actual.texto,
      OBLIGATORIOS: ["Estudiante", "Grado"],
      FIRMAS: [{ CARGO: "RECTOR", CARGO_MOSTRADO: "Rector(a)", ORDEN: 1 }],
      PRESENTACION: { MARCA_AGUA: 5 },
      NIVELES: { TEXTO: false },
      CONFIRMAR: true,
    })
    expect(toPlantillaBody(put, creado, creado)).toEqual({})
  })

  it("un documento nuevo manda General completo", () => {
    const general = leido(toPlantillaBody({ ...put, nuevo: true }, creado, creado)).GENERAL as Record<string, unknown>
    expect(general).toMatchObject({ NOMBRE: "Certificado de conducta", FUENTE: "MATRICULA", ESTADOS: ["1"], MARGEN_MM: 20, SALIDAS: ["PDF"], DIRIGIDA_A: true })
  })

  it("al cambiar la fuente viajan también estados y roles aunque coincidan", () => {
    expect(toGeneralBody({ ...creado.general, fuente: "FUNCIONARIO" }, creado.general, true)).toEqual({
      FUENTE: "FUNCIONARIO",
      ESTADOS: creado.general.estados,
      ROLES: creado.general.roles,
    })
  })

  it("un documento del sistema no manda los campos de un creado y una tarjeta no manda orientación ni márgenes", () => {
    expect(toGeneralBody({ ...sistema.general, nombre: "Otro", pie: false }, sistema.general, false)).toEqual({ PIE: false })
    expect(toGeneralBody({ ...sistema.general, tamanioPapel: "tarjeta", orientacion: "HORIZONTAL", margenMm: "" }, sistema.general, false)).toEqual({ TAMANIO_PAPEL: "tarjeta" })
  })

  it("los firmantes de la base no llevan funcionario y los de un origen mandan ORIGEN", () => {
    const firmas = [
      firmanteBase({ cargo: "COORDINADOR", nombre: "Coordinador", origen: "ESTABLECIMIENTO", orden: 1 }),
      firmanteBase({ cargo: null, nombre: "Quien genera", origen: "QUIEN_GENERA", orden: 2 }),
    ]
    expect(leido(toPlantillaBody(put, creado, { ...creado, firmas })).FIRMAS).toEqual([
      { CARGO: "COORDINADOR", CARGO_MOSTRADO: "Coordinador", ORDEN: 1 },
      { ORIGEN: "QUIEN_GENERA", CARGO_MOSTRADO: "Quien genera", ORDEN: 2 },
    ])
  })
})

describe("filtros de los reportes: viajan como objeto", () => {
  it("la vista previa de la base manda BASE y el texto sin guardar", () => {
    expect(toVistaPreviaFilters({ id: 3, establecimiento: null, base: true, texto: "Hola" })).toEqual({ ID: 3, BASE: true, TEXTO: "Hola" })
  })

  it("generar manda la matrícula o el funcionario, y lo opcional solo si lo hay", () => {
    expect(toGenerarFilters({ documentoId: 7, registro: { fuente: "MATRICULA", id: 55 } })).toEqual({ ID: 7, MATRICULA: 55 })
    expect(toGenerarFilters({ documentoId: 7, registro: { fuente: "FUNCIONARIO", id: 8 }, dirigidaA: " ICBF ", establecimiento: 3 })).toEqual({
      ID: 7,
      FUNCIONARIO: 8,
      DIRIGIDA_A: "ICBF",
      ESTABLECIMIENTO: 3,
    })
  })
})
