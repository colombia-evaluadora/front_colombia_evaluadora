import { describe, expect, it } from "vitest"

import {
  toDocumentoDetalle,
  toFuncionarioOpcion,
  toFuncionariosOpcionesQuery,
  toGuardarBody,
  toVistaPreviaFilters,
  type DocumentoDetalleRow,
} from "@/features/configuracion-reportes/api/rows"
import { documentoConfigurarSearchSchema } from "@/features/configuracion-reportes/api/schema"
import type { BorradorDocumento, Firmante } from "@/features/configuracion-reportes/api/types"
import { borradorInicial, hayCambios, seccionesModificadas } from "@/features/configuracion-reportes/lib/borrador"

const fila = (extra: Partial<DocumentoDetalleRow> = {}): DocumentoDetalleRow => ({
  pk: "1",
  codigo: "CONSTANCIA_ESTUDIO",
  nombre: "Constancia de estudio",
  modulo: "Cobertura Educativa",
  estado: "AJUSTADO",
  ultima_modificacion: "2027-10-12T09:30:00",
  solo_lectura: false,
  restablecible: true,
  puede_restablecer: true,
  fk_testablecimiento: "5",
  establecimiento: "IE Central",
  pestanas: ["TEXTO", "FIRMAS", "PRESENTACION", "OPCIONES"],
  texto: {
    admite: true,
    ajustable: true,
    texto: "[Estudiante] cursa el grado [Grado].",
    texto_base: "Base [Estudiante]",
    texto_provisional: true,
    campos: [
      { etiqueta: "Estudiante", obligatorio: true },
      { etiqueta: "Grado", obligatorio: false },
    ],
  },
  firmas: {
    admite: true,
    ajustable: true,
    solo_lectura: false,
    maximo: 3,
    firmantes: [
      {
        orden: 2,
        cargo: "SECRETARIO",
        cargo_nombre: "Secretario(a)",
        origen: null,
        protegido: true,
        fk_funcionario: "12",
        funcionario: "Gloria Inés Mantilla Ardila",
        cargo_mostrado: "Secretaria",
        sin_funcionario: false,
      },
      {
        orden: 1,
        cargo: "RECTOR",
        cargo_nombre: "Rector(a)",
        origen: null,
        protegido: true,
        fk_funcionario: 11,
        funcionario: "Martha Lucía Pardo Gómez",
        cargo_mostrado: "Rectora",
        sin_funcionario: false,
      },
    ],
    encargados: [
      {
        cargo: "RECTOR",
        cargo_nombre: "Rector(a)",
        fk_funcionario: 14,
        funcionario: "Carlos Pérez Ruiz",
        cargo_mostrado: "Rector encargado",
        desde: "2027-10-15T00:00:00",
        hasta: "2027-10-30",
      },
    ],
  },
  presentacion: { admite: true, ajustable: true },
  numeracion: { admite: false },
  opciones: { admite: true, ajustable: false },
  ...extra,
})

describe("toDocumentoDetalle", () => {
  it("pasa snake_case a camelCase, ids a número y fechas a YYYY-MM-DD", () => {
    const d = toDocumentoDetalle(fila())
    expect(d).toMatchObject({
      id: 1,
      establecimientoId: 5,
      establecimiento: "IE Central",
      estado: "AJUSTADO",
      soloLectura: false,
      puedeRestablecer: true,
      pestanas: ["TEXTO", "FIRMAS", "PRESENTACION", "OPCIONES"],
    })
    expect(d.texto).toEqual({
      admite: true,
      ajustable: true,
      texto: "[Estudiante] cursa el grado [Grado].",
      textoBase: "Base [Estudiante]",
      textoProvisional: true,
      campos: [
        { etiqueta: "Estudiante", obligatorio: true },
        { etiqueta: "Grado", obligatorio: false },
      ],
    })
    expect(d.firmas.encargados[0]).toMatchObject({
      cargo: "RECTOR",
      fkFuncionario: 14,
      desde: "2027-10-15",
      hasta: "2027-10-30",
    })
    expect(d.firmas.firmantes[0]).toMatchObject({
      orden: 2,
      cargo: "SECRETARIO",
      fkFuncionario: 12,
      protegido: true,
      cargoMostrado: "Secretaria",
    })
  })

  it("una pestaña que el documento no tiene llega solo como admite: false", () => {
    const d = toDocumentoDetalle(
      fila({
        pestanas: ["FIRMAS"],
        texto: { admite: false },
        firmas: { admite: true, ajustable: false, solo_lectura: true, maximo: 3, firmantes: [] },
      }),
    )
    expect(d.texto).toMatchObject({ admite: false, texto: "", campos: [] })
    expect(d.firmas).toMatchObject({
      admite: true,
      ajustable: false,
      soloLectura: true,
      encargados: [],
    })
    expect(d.numeracion).toEqual({ admite: false, ajustable: false })
  })

  it("acepta los JSONB como texto y descarta pestañas desconocidas", () => {
    const d = toDocumentoDetalle(
      fila({
        pestanas: '["TEXTO","OTRA"]',
        texto: JSON.stringify({ admite: true, ajustable: true, texto: "Hola", campos: [] }),
        presentacion: '{"admite":false}',
      }),
    )
    expect(d.pestanas).toEqual(["TEXTO"])
    expect(d.texto.texto).toBe("Hola")
    expect(d.presentacion.admite).toBe(false)
  })

  it("un firmante sin cargo (origen) y uno sin funcionario se conservan", () => {
    const d = toDocumentoDetalle(
      fila({
        firmas: {
          admite: true,
          ajustable: false,
          solo_lectura: true,
          firmantes: [
            {
              orden: 1,
              cargo: null,
              cargo_nombre: null,
              origen: "MATRICULA",
              protegido: false,
              fk_funcionario: null,
              funcionario: null,
              cargo_mostrado: "Acudiente",
              sin_funcionario: false,
            },
          ],
        },
      }),
    )
    expect(d.firmas.firmantes[0]).toMatchObject({
      cargo: null,
      origen: "MATRICULA",
      fkFuncionario: null,
      funcionario: null,
      cargoMostrado: "Acudiente",
    })
    expect(d.firmas.maximo).toBe(3)
  })
})

describe("borrador del documento", () => {
  it("arranca con el texto, los firmantes por orden y los encargados guardados", () => {
    const b = borradorInicial(toDocumentoDetalle(fila()))
    expect(b.texto).toBe("[Estudiante] cursa el grado [Grado].")
    expect(b.firmas.map((f) => f.orden)).toEqual([1, 2])
    expect(b.encargados).toHaveLength(1)
  })

  it("solo marca las secciones que cambiaron", () => {
    const inicial = borradorInicial(toDocumentoDetalle(fila()))
    expect(hayCambios(seccionesModificadas(inicial, inicial))).toBe(false)
    expect(seccionesModificadas(inicial, { ...inicial, texto: "Otro [Estudiante]" })).toEqual({
      texto: true,
      firmas: false,
      encargados: false,
    })
    const sinRector: Firmante[] = inicial.firmas.slice(1)
    expect(seccionesModificadas(inicial, { ...inicial, firmas: sinRector })).toEqual({
      texto: false,
      firmas: true,
      encargados: false,
    })
    expect(seccionesModificadas(inicial, { ...inicial, encargados: [] })).toEqual({
      texto: false,
      firmas: false,
      encargados: true,
    })
  })
})

describe("toGuardarBody", () => {
  const borrador: BorradorDocumento = borradorInicial(toDocumentoDetalle(fila()))
  const ref = { id: 1, establecimiento: null }

  it("manda solo las secciones modificadas: lo que no se manda no se toca", () => {
    expect(toGuardarBody(ref, borrador, { texto: true, firmas: false, encargados: false })).toEqual({ TEXTO: borrador.texto })
  })

  it("el establecimiento viaja cuando el documento se abre para uno elegido", () => {
    expect(
      toGuardarBody({ id: 1, establecimiento: 5 }, borrador, {
        texto: true,
        firmas: false,
        encargados: false,
      }).ESTABLECIMIENTO,
    ).toBe(5)
  })

  it("las firmas llevan cargo, orden y cargo que se muestra; el funcionario solo con Coordinador u Otro funcionario", () => {
    const coordinador: Firmante = {
      orden: 3,
      cargo: "COORDINADOR",
      cargoNombre: "Coordinador",
      origen: null,
      protegido: false,
      fkFuncionario: 13,
      funcionario: "Sandra Rojas Gil",
      cargoMostrado: "  Coordinadora académica ",
      sinFuncionario: false,
    }
    const body = toGuardarBody(ref, { ...borrador, firmas: [...borrador.firmas, coordinador] }, { texto: false, firmas: true, encargados: false })
    expect(body.FIRMAS).toEqual([
      { CARGO: "RECTOR", CARGO_MOSTRADO: "Rectora", ORDEN: 1 },
      { CARGO: "SECRETARIO", CARGO_MOSTRADO: "Secretaria", ORDEN: 2 },
      {
        CARGO: "COORDINADOR",
        FK_FUNCIONARIO: 13,
        CARGO_MOSTRADO: "Coordinadora académica",
        ORDEN: 3,
      },
    ])
    expect(body).not.toHaveProperty("TEXTO")
    expect(body).not.toHaveProperty("ENCARGADOS")
  })

  it("un firmante por origen manda el origen y no el cargo", () => {
    const porOrigen: Firmante = {
      ...borrador.firmas[0],
      cargo: null,
      origen: "QUIEN_GENERA",
      cargoMostrado: "Quien genera",
    }
    const body = toGuardarBody(ref, { ...borrador, firmas: [porOrigen] }, { texto: false, firmas: true, encargados: false })
    expect(body.FIRMAS).toEqual([{ ORIGEN: "QUIEN_GENERA", CARGO_MOSTRADO: "Quien genera", ORDEN: 1 }])
  })

  it("los encargados llevan reemplazo, funcionario, cargo que se muestra y vigencia", () => {
    expect(toGuardarBody(ref, borrador, { texto: false, firmas: false, encargados: true }).ENCARGADOS).toEqual([
      {
        CARGO: "RECTOR",
        FK_FUNCIONARIO: 14,
        CARGO_MOSTRADO: "Rector encargado",
        DESDE: "2027-10-15",
        HASTA: "2027-10-30",
      },
    ])
  })
})

describe("funcionarios-opciones y vista previa", () => {
  it("el query string manda cargo, búsqueda, establecimiento y límite; lo vacío no", () => {
    expect(toFuncionariosOpcionesQuery({ id: 1, establecimiento: null, cargo: "", buscar: "" })).toBe("LIMIT=50")
    expect(toFuncionariosOpcionesQuery({ id: 1, establecimiento: 5, cargo: "COORDINADOR", buscar: " sandra " }, 20)).toBe(
      "CARGO=COORDINADOR&Q=sandra&ESTABLECIMIENTO=5&LIMIT=20",
    )
  })

  it("mapea la fila del funcionario", () => {
    expect(
      toFuncionarioOpcion({
        fk_tfuncionario: "11",
        nombre: "Martha",
        documento: null,
        protegido: true,
      }),
    ).toEqual({
      id: 11,
      nombre: "Martha",
      documento: "",
      protegido: true,
    })
  })

  it("la vista previa manda el texto solo si hay texto sin guardar", () => {
    expect(toVistaPreviaFilters({ id: 1, establecimiento: null })).toEqual({ ID: 1 })
    expect(toVistaPreviaFilters({ id: 1, establecimiento: 5, texto: "Nuevo [Estudiante]" })).toEqual({
      ID: 1,
      ESTABLECIMIENTO: 5,
      TEXTO: "Nuevo [Estudiante]",
    })
  })
})

describe("documentoConfigurarSearchSchema", () => {
  it("la pestaña viaja en la URL y una inválida cae a «sin pestaña»", () => {
    expect(documentoConfigurarSearchSchema.parse({ pestana: "FIRMAS" }).pestana).toBe("FIRMAS")
    expect(documentoConfigurarSearchSchema.parse({ pestana: "OTRA" }).pestana).toBeUndefined()
    expect(documentoConfigurarSearchSchema.parse({}).pestana).toBeUndefined()
  })
})
