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
  presentacion: {
    admite: true,
    ajustable: true,
    admite_margenes: true,
    requiere_modelo: false,
    marca_agua: "40",
    marca_agua_nombre: "escudo.png",
    margen_mm: "20",
    fk_modelo: null,
    modelos: [],
  },
  numeracion: { admite: false },
  opciones: {
    admite: true,
    ajustable: false,
    opciones: [{ codigo: "PORTAL", etiqueta: "Constancia de estudio en el portal", enfoque: null, valor_base: false, valor: true }],
  },
  ...extra,
})

const ninguna = { texto: false, firmas: false, encargados: false, presentacion: false, numeracion: false, opciones: false }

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
    expect(d.numeracion).toMatchObject({ admite: false, ajustable: false, tipo: null, libroEnCurso: null, ultimoNumero: null })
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
    expect(seccionesModificadas(inicial, { ...inicial, texto: "Otro [Estudiante]" })).toEqual({ ...ninguna, texto: true })
    const sinRector: Firmante[] = inicial.firmas.slice(1)
    expect(seccionesModificadas(inicial, { ...inicial, firmas: sinRector })).toEqual({ ...ninguna, firmas: true })
    expect(seccionesModificadas(inicial, { ...inicial, encargados: [] })).toEqual({ ...ninguna, encargados: true })
  })

  it("Presentación, Numeración y Opciones también son secciones propias del borrador", () => {
    const inicial = borradorInicial(toDocumentoDetalle(fila()))
    expect(inicial.presentacion).toEqual({ marcaAgua: 40, marcaAguaNombre: "escudo.png", margenMm: "20", fkModelo: null })
    expect(inicial.opciones).toEqual([{ codigo: "PORTAL", valor: true }])
    expect(seccionesModificadas(inicial, { ...inicial, presentacion: { ...inicial.presentacion, margenMm: "25" } })).toEqual({
      ...ninguna,
      presentacion: true,
    })
    expect(seccionesModificadas(inicial, { ...inicial, numeracion: { ...inicial.numeracion, prefijo: "CE" } })).toEqual({ ...ninguna, numeracion: true })
    expect(seccionesModificadas(inicial, { ...inicial, opciones: [{ codigo: "PORTAL", valor: false }] })).toEqual({ ...ninguna, opciones: true })
    expect(hayCambios({ ...ninguna, opciones: true })).toBe(true)
  })
})

describe("toGuardarBody", () => {
  const borrador: BorradorDocumento = borradorInicial(toDocumentoDetalle(fila()))
  const ref = { id: 1, establecimiento: null }
  const JSONB = ["FIRMAS", "ENCARGADOS", "PRESENTACION", "NUMERACION", "OPCIONES"]
  /** El cuerpo con sus JSONB leídos, como los ve el back. */
  const cuerpo = (...args: Parameters<typeof toGuardarBody>): Record<string, unknown> =>
    Object.fromEntries(Object.entries(toGuardarBody(...args)).map(([clave, valor]) => [clave, JSONB.includes(clave) ? JSON.parse(valor as string) : valor]))

  it("los JSONB viajan como texto: un objeto anidado llega vacío al back y no se guarda", () => {
    const todas = { texto: true, firmas: true, encargados: true, presentacion: true, numeracion: true, opciones: true }
    const body = toGuardarBody({ id: 1, establecimiento: 5 }, borrador, todas) as Record<string, unknown>
    expect(Object.keys(body).sort()).toEqual(["ESTABLECIMIENTO", "TEXTO", ...JSONB].sort())
    for (const clave of JSONB) expect(typeof body[clave]).toBe("string")
    expect(body.OPCIONES).toBe('[{"CODIGO":"PORTAL","VALOR":true}]')
  })

  it("manda solo las secciones modificadas: lo que no se manda no se toca", () => {
    expect(cuerpo(ref,borrador, { ...ninguna, texto: true })).toEqual({ TEXTO: borrador.texto })
  })

  it("el establecimiento viaja cuando el documento se abre para uno elegido", () => {
    expect(toGuardarBody({ id: 1, establecimiento: 5 }, borrador, { ...ninguna, texto: true }).ESTABLECIMIENTO).toBe(5)
  })

  it("la presentación manda marca, márgenes y modelo; un margen vacío va como null (los de la base)", () => {
    const presentacion = { marcaAgua: 41, marcaAguaNombre: "nueva.png", margenMm: "", fkModelo: 2 }
    expect(cuerpo(ref,{ ...borrador, presentacion }, { ...ninguna, presentacion: true })).toEqual({
      PRESENTACION: { MARCA_AGUA: 41, MARGEN_MM: null, FK_MODELO: 2 },
    })
    expect(cuerpo(ref,{ ...borrador, presentacion: { ...presentacion, marcaAgua: null, margenMm: "25" } }, { ...ninguna, presentacion: true }).PRESENTACION).toEqual({
      MARCA_AGUA: null,
      MARGEN_MM: 25,
      FK_MODELO: 2,
    })
  })

  it("la numeración de un libro manda libro, folio y cuándo abre otro; la de un número, número, prefijo y reinicio", () => {
    const base = { tipo: "LIBRO" as const, libroEnCurso: "5", siguienteFolio: "65", libroNuevoCada: "PERIODO_ACADEMICO", siguienteNumero: "", prefijo: "", reinicio: "" }
    expect(cuerpo(ref,{ ...borrador, numeracion: base }, { ...ninguna, numeracion: true }).NUMERACION).toEqual({
      LIBRO_EN_CURSO: 5,
      SIGUIENTE_FOLIO: 65,
      LIBRO_NUEVO_CADA: "PERIODO_ACADEMICO",
    })
    const numerada = { tipo: "NUMERO" as const, libroEnCurso: "", siguienteFolio: "", libroNuevoCada: "", siguienteNumero: "13", prefijo: " CE ", reinicio: "CADA_ANIO_LECTIVO" }
    expect(cuerpo(ref,{ ...borrador, numeracion: numerada }, { ...ninguna, numeracion: true }).NUMERACION).toEqual({
      SIGUIENTE_NUMERO: 13,
      PREFIJO: "CE",
      REINICIO: "CADA_ANIO_LECTIVO",
    })
    expect(cuerpo(ref,{ ...borrador, numeracion: { ...numerada, prefijo: "" } }, { ...ninguna, numeracion: true }).NUMERACION).toEqual({ SIGUIENTE_NUMERO: 13, PREFIJO: null, REINICIO: "CADA_ANIO_LECTIVO" })
  })

  it("las opciones viajan completas como CODIGO y VALOR", () => {
    expect(cuerpo(ref,{ ...borrador, opciones: [{ codigo: "PORTAL", valor: false }] }, { ...ninguna, opciones: true }).OPCIONES).toEqual([
      { CODIGO: "PORTAL", VALOR: false },
    ])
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
    const body = cuerpo(ref,{ ...borrador, firmas: [...borrador.firmas, coordinador] }, { ...ninguna, firmas: true })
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
    const body = cuerpo(ref,{ ...borrador, firmas: [porOrigen] }, { ...ninguna, firmas: true })
    expect(body.FIRMAS).toEqual([{ ORIGEN: "QUIEN_GENERA", CARGO_MOSTRADO: "Quien genera", ORDEN: 1 }])
  })

  it("los encargados llevan reemplazo, funcionario, cargo que se muestra y vigencia", () => {
    expect(cuerpo(ref,borrador, { ...ninguna, encargados: true }).ENCARGADOS).toEqual([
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

describe("presentación, numeración y opciones del detalle", () => {
  it("la presentación pasa a camelCase con ids y márgenes numéricos y sus modelos", () => {
    const d = toDocumentoDetalle(
      fila({
        presentacion: {
          admite: true,
          ajustable: true,
          admite_margenes: false,
          requiere_modelo: true,
          marca_agua: null,
          fk_modelo: "2",
          modelo: "Clásico",
          modelos: [
            { id: "1", nombre: "Institucional", predeterminado: true },
            { id: 2, nombre: "Clásico", predeterminado: false, fk_archivo: "9" },
          ],
          tamanio_papel: "Carta",
          orientacion: "Vertical",
        },
      }),
    )
    expect(d.presentacion).toMatchObject({
      admiteMargenes: false,
      requiereModelo: true,
      marcaAgua: null,
      margenMm: null,
      fkModelo: 2,
      modelo: "Clásico",
      tamanioPapel: "Carta",
    })
    expect(d.presentacion.modelos).toEqual([
      { id: 1, nombre: "Institucional", predeterminado: true, fkArchivo: null },
      { id: 2, nombre: "Clásico", predeterminado: false, fkArchivo: 9 },
    ])
  })

  it("la numeración de un libro y la de un documento numerado", () => {
    const libro = toDocumentoDetalle(
      fila({
        numeracion: { admite: true, ajustable: true, tipo: "LIBRO", libro_en_curso: 5, siguiente_folio: "65", ultimo_folio: 64, libro_nuevo_cada: "PERIODO_ACADEMICO" },
      }),
    ).numeracion
    expect(libro).toMatchObject({ tipo: "LIBRO", libroEnCurso: 5, siguienteFolio: 65, ultimoFolio: 64, libroNuevoCada: "PERIODO_ACADEMICO", siguienteNumero: null })

    const numerado = toDocumentoDetalle(
      fila({
        numeracion: {
          admite: true,
          ajustable: true,
          tipo: "NUMERO",
          siguiente_numero: 13,
          ultimo_numero: 12,
          ultimo_texto: "CE-2027-0012",
          prefijo: "CE",
          reinicio: "CADA_ANIO_LECTIVO",
        },
      }),
    ).numeracion
    expect(numerado).toMatchObject({ tipo: "NUMERO", siguienteNumero: 13, ultimoNumero: 12, ultimoTexto: "CE-2027-0012", prefijo: "CE", reinicio: "CADA_ANIO_LECTIVO", libroEnCurso: null })
  })

  it("las opciones conservan el orden, el enfoque y el valor de la base", () => {
    const d = toDocumentoDetalle(
      fila({
        opciones: {
          admite: true,
          ajustable: true,
          opciones: [
            { codigo: "RUBRICAS", etiqueta: "Rúbricas", enfoque: "EVALUATIVO", valor_base: true, valor: false },
            { codigo: "OBSERVACIONES", etiqueta: "Observaciones", enfoque: null, valor_base: true, valor: true },
          ],
        },
      }),
    )
    expect(d.opciones.opciones).toEqual([
      { codigo: "RUBRICAS", etiqueta: "Rúbricas", enfoque: "EVALUATIVO", valorBase: true, valor: false },
      { codigo: "OBSERVACIONES", etiqueta: "Observaciones", enfoque: null, valorBase: true, valor: true },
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
