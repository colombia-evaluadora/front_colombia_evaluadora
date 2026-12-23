import { describe, expect, it } from "vitest"

import { modeloFormSchema } from "@/features/configuracion-reportes/api/schema-plantillas"
import { toAviso, toOpcionesPlantillas, toPlantillaDetalle } from "@/features/configuracion-reportes/api/rows-plantillas"
import { campoDelErrorAviso, ordenarAvisos, validarAviso } from "@/features/configuracion-reportes/lib/avisos"
import { generablesEn } from "@/features/configuracion-reportes/lib/generar"
import {
  agruparCampos,
  alCambiarFuente,
  borradorPlantilla,
  camposDelTexto,
  fuenteDe,
  hayCambiosPlantilla,
  nivelesPorDescartar,
  pestanasDePlantilla,
  plantillaNueva,
  resumenOrigenes,
} from "@/features/configuracion-reportes/lib/plantilla-borrador"
import { avisoGuardada, campoDelErrorPlantilla, esErrorDeApagar, textoDeApagar, validarPlantilla } from "@/features/configuracion-reportes/lib/plantilla-validacion"
import { avisosDb, filaAviso, filaDetalle, filaOpcionesPlantillas, plantillasDb } from "@/mocks/db/configuracion-reportes/plantillas-base"

const opciones = toOpcionesPlantillas(filaOpcionesPlantillas())
const detalle = (pk: number) => toPlantillaDetalle(filaDetalle(plantillasDb.find((p) => p.pk === pk)!))
const matricula = fuenteDe(opciones, "MATRICULA")

describe("documento nuevo", () => {
  it("nace en Borrador, Cursando, con todos los roles, Rector y Secretario, y tres niveles", () => {
    const b = borradorPlantilla(plantillaNueva(opciones))
    expect(b.general).toMatchObject({ estado: "BORRADOR", fuente: "MATRICULA", estados: ["1"], roles: [7, 8, 9], dirigidaA: true, codigoQr: true, margenMm: "20" })
    expect(b.obligatorios).toEqual(["Estudiante"])
    expect(b.firmas.map((f) => f.cargo)).toEqual(["RECTOR", "SECRETARIO"])
    expect(b.niveles).toEqual({ TEXTO: true, FIRMAS: true, PRESENTACION: true, NUMERACION: false, OPCIONES: false })
    expect(hayCambiosPlantilla(b, borradorPlantilla(plantillaNueva(opciones)))).toBe(false)
  })

  it("cambiar la fuente reinicia estados, roles, obligatorios y campos", () => {
    expect(alCambiarFuente(opciones, "FUNCIONARIO")).toEqual({
      general: { fuente: "FUNCIONARIO", estados: ["ACTIVO"], roles: [7, 8] },
      obligatorios: ["Funcionario"],
    })
    const d = detalle(101)
    expect(camposDelTexto(d, matricula)).toBe(d.texto.campos)
    expect(camposDelTexto(d, fuenteDe(opciones, "FUNCIONARIO")).map((c) => c.etiqueta)).toContain("Roles")
  })
})

describe("campos y pestañas", () => {
  it("Insertar campo separa los de la fuente de los Comunes; sin fuente va una sola lista", () => {
    const campos = matricula!.campos.map((c) => c.etiqueta)
    const [propios, comunes] = agruparCampos(campos, opciones, "MATRICULA")
    expect(propios).toMatchObject({ titulo: "Matrícula" })
    expect(propios.campos).toContain("Sede")
    expect(comunes).toEqual({ titulo: "Comunes", campos: ["Establecimiento", "Código DANE", "Municipio", "Rector(a)", "Secretario(a)", "Fecha de expedición", "Dirigida a"] })
    expect(agruparCampos(["Estudiante"], opciones, "")).toEqual([{ titulo: null, campos: ["Estudiante"] }])
  })

  it("solo se ven las pestañas que el documento tiene y Firmas depende de General", () => {
    const d = detalle(7)
    expect(pestanasDePlantilla(d, borradorPlantilla(d))).toEqual(["GENERAL", "OPCIONES", "NIVELES"])
    const c = detalle(101)
    const b = borradorPlantilla(c)
    expect(pestanasDePlantilla(c, b)).toEqual(["GENERAL", "TEXTO", "FIRMAS", "PRESENTACION", "NIVELES"])
    expect(pestanasDePlantilla(c, { ...b, general: { ...b.general, firmas: false } })).not.toContain("FIRMAS")
  })

  it("resume de dónde sale cada firmante", () => {
    const b = borradorPlantilla(detalle(101))
    expect(resumenOrigenes(b.firmas, opciones)).toBe("Rector(a) y Secretario(a): Establecimiento")
  })
})

describe("niveles", () => {
  it("apagar uno ajustado pide confirmar; sin ajustes o sin cambio, no", () => {
    const d = detalle(1)
    const b = borradorPlantilla(d)
    expect(nivelesPorDescartar(d, b)).toEqual([])
    expect(nivelesPorDescartar(d, { ...b, niveles: { ...b.niveles, TEXTO: false, PRESENTACION: false } }).map((n) => n.codigo)).toEqual(["TEXTO"])
    expect(nivelesPorDescartar(d, { ...b, general: { ...b.general, firmas: false } }).map((n) => n.codigo)).toEqual(["FIRMAS"])
  })

  it("los textos del diálogo, del aviso y del 409", () => {
    expect(textoDeApagar("Texto", 3)).toEqual({ cantidad: "3 establecimientos", resto: "ajustaron Texto de este documento. Al apagarla, sus ajustes se descartan y usarán la base." })
    expect(textoDeApagar("Texto", 1).resto).toContain("ajustó Texto")
    expect(avisoGuardada({ aplicaA: 38, conservan: 12 })).toBe("Plantilla base guardada. Se aplica a 38 establecimientos; 12 que ajustaron este documento conservan su versión.")
    expect(avisoGuardada({ aplicaA: 38, conservan: 0 })).toBe("Plantilla base guardada. Se aplica a 38 establecimientos.")
    expect(esErrorDeApagar("3 establecimientos ajustaron Texto de este documento. Al apagarla, sus ajustes se descartan y usarán la base.")).toBe(true)
    expect(esErrorDeApagar('Ya existe un documento llamado "X".')).toBe(false)
  })
})

describe("validarPlantilla", () => {
  const d = detalle(101)
  const inicial = borradorPlantilla(d)
  const con = (general: Partial<typeof inicial.general>, resto: Partial<typeof inicial> = {}) =>
    validarPlantilla(d, inicial, { ...inicial, ...resto, general: { ...inicial.general, ...general } }, matricula)

  it("un Borrador sin texto se guarda; activarlo exige el campo principal en el texto y entre los obligatorios", () => {
    expect(con({})).toEqual({})
    const mensaje = "Para activar el documento, el texto debe incluir el campo Estudiante."
    expect(con({ estado: "ACTIVO" })).toEqual({ estado: mensaje })
    const texto = "Se certifica que [Estudiante] cursa estudios."
    expect(con({ estado: "ACTIVO" }, { texto, obligatorios: [] })).toEqual({ estado: mensaje })
    expect(con({ estado: "ACTIVO" }, { texto })).toEqual({})
    expect(con({ estado: "ACTIVO" }, { texto, obligatorios: ["Estudiante", "Grado"] })).toEqual({ texto: "El texto debe incluir el campo [Grado]." })
  })

  it("nombre, estados, roles, salidas y márgenes con los mensajes del back", () => {
    expect(con({ nombre: "ab", estados: [], roles: [], salidas: [], margenMm: "41" })).toEqual({
      nombre: "El nombre debe tener entre 3 y 80 caracteres.",
      estados: "Elija al menos un estado en que se genera el documento.",
      roles: "Elija al menos un rol que genera el documento.",
      salidas: "Elija al menos una salida.",
      margenMm: "El margen debe estar entre 5 y 40 mm.",
    })
    expect(con({ tamanioPapel: "tarjeta", margenMm: "" })).toEqual({})
  })

  it("un campo de la otra fuente en el texto se rechaza, también al cambiar solo la fuente", () => {
    expect(con({}, { texto: "Hace constar que [Funcionario] labora aquí." }).texto).toBe("El campo [Funcionario] no está disponible en este documento.")
    const guardado = { ...inicial, texto: "Se certifica que [Estudiante] cursa estudios." }
    const cambiado = { ...guardado, general: { ...guardado.general, ...alCambiarFuente(opciones, "FUNCIONARIO").general }, obligatorios: ["Funcionario"] }
    expect(validarPlantilla(d, guardado, cambiado, fuenteDe(opciones, "FUNCIONARIO")).texto).toBe("El campo [Estudiante] no está disponible en este documento.")
  })

  it("ubica los rechazos del back en su campo", () => {
    expect(campoDelErrorPlantilla('Ya existe un documento llamado "X".')).toBe("nombre")
    expect(campoDelErrorPlantilla("Para activar el documento, el texto debe incluir el campo Estudiante.")).toBe("estado")
    expect(campoDelErrorPlantilla("El texto debe incluir el campo [Grado].")).toBe("texto")
    expect(campoDelErrorPlantilla("Excel solo se admite en listados y reportes de datos.")).toBe("salidas")
    expect(campoDelErrorPlantilla("Otro error.")).toBeNull()
  })
})

describe("avisos por correo", () => {
  const campos = ["Año", "Destinatario", "Enlace"]
  const valido = { asunto: "Su evaluación [Año]", texto: "Estimado(a) [Destinatario]: consulte en [Enlace]." }

  it("acepta los campos del aviso y rechaza los datos de la evaluación y los ajenos", () => {
    expect(validarAviso(valido, campos)).toEqual({ asunto: undefined, texto: undefined })
    expect(validarAviso({ ...valido, texto: "Quedó en el nivel [Nivel], con [Lugar]." }, campos).texto).toBe("El texto no puede incluir datos de la evaluación.")
    expect(validarAviso({ ...valido, asunto: "Su [Calificación]" }, campos).asunto).toBe("El texto no puede incluir datos de la evaluación.")
    expect(validarAviso({ ...valido, texto: "Lo esperamos en [Lugar], por favor." }, campos).texto).toBe("El campo [Lugar] no está disponible en este aviso.")
    expect(validarAviso({ asunto: "Hola", texto: "Corto" }, campos)).toEqual({
      asunto: "El asunto debe tener entre 5 y 120 caracteres.",
      texto: "El texto debe tener entre 20 y 1000 caracteres.",
    })
  })

  it("ubica el error del back y ordena por columna", () => {
    expect(campoDelErrorAviso("El asunto debe tener entre 5 y 120 caracteres.")).toBe("asunto")
    expect(campoDelErrorAviso("El texto no puede incluir datos de la evaluación.")).toBe("texto")
    expect(campoDelErrorAviso("El aviso no existe")).toBeNull()
    const avisos = avisosDb.map(filaAviso).map(toAviso)
    expect(ordenarAvisos(avisos, undefined, false).map((a) => a.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
    expect(ordenarAvisos(avisos, "nombre", false)[0].nombre).toBe("Apertura del ciclo")
    expect(ordenarAvisos(avisos, "nombre", true)[0].nombre).toBe("Solicitud sobre el evaluador")
  })
})

describe("modelos y documentos creados", () => {
  const modelo = { documentoId: "8", nombre: "Minimalista", diseno: new File(["x"], "m.png"), predeterminado: false, estado: "ACTIVO" as const }
  const mensajes = (conDiseno: boolean, cambio: object) => modeloFormSchema(conDiseno).safeParse({ ...modelo, ...cambio }).error?.issues.map((i) => i.message)

  it("el diseño es obligatorio al crear y debe ser PNG; el predeterminado va Activo", () => {
    expect(mensajes(false, {})).toBeUndefined()
    expect(mensajes(false, { diseno: null })).toEqual(["Cargue el diseño del modelo."])
    expect(mensajes(true, { diseno: null })).toBeUndefined()
    expect(mensajes(false, { diseno: new File(["x"], "m.jpg") })).toHaveLength(1)
    expect(mensajes(false, { predeterminado: true, estado: "INACTIVO" })?.[0]).toContain("debe estar Activo")
  })

  it("la fila ofrece los documentos de su estado y ninguno si el estado no llega", () => {
    const creado = { id: 1, nombre: "N", accion: "Generar n", dirigidaA: false, estados: ["1", "4"] }
    expect(generablesEn([creado], "4")).toEqual([creado])
    expect(generablesEn([creado], "2")).toEqual([])
    expect(generablesEn([creado], null)).toEqual([])
    expect(generablesEn(undefined, "1")).toEqual([])
  })
})
