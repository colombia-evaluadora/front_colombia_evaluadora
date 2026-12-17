import { describe, expect, it } from "vitest"

import { cabeceraReporteSchema, columnaSchema, errorCalidad } from "@/features/configuracion-reportes/api/schema-reportes-externos"
import type { CalidadValores } from "@/features/configuracion-reportes/api/types-calidad"
import { diaExisteEnMes, diasDelMes, nombreMes, textoActivarCalidad, textoNuevaVersionCalidad } from "@/features/configuracion-reportes/lib/calidad"

const cabecera = { nombre: "SIMAT", sistemaDestino: "SIMAT", unidad: "1", formato: "2", periodicidad: "", vigenteDesde: "" }
const mensajes = (r: { success: boolean; error?: { issues: { message: string }[] } }) => r.error?.issues.map((i) => i.message) ?? []

describe("cabeceraReporteSchema", () => {
  it("acepta lo mínimo y deja la vigencia opcional", () => {
    expect(cabeceraReporteSchema.safeParse(cabecera).success).toBe(true)
  })

  it("nombre y sistema de 3 a 100; unidad y formato obligatorios", () => {
    const r = cabeceraReporteSchema.safeParse({ ...cabecera, nombre: "ab", sistemaDestino: "x".repeat(101), unidad: "", formato: "" })
    expect(r.success).toBe(false)
    expect(mensajes(r)).toEqual(expect.arrayContaining(["Elija la unidad de reporte.", "Elija el formato del archivo."]))
    expect(mensajes(r)).toHaveLength(4)
  })

  it("periodicidad hasta 100", () => {
    expect(cabeceraReporteSchema.safeParse({ ...cabecera, periodicidad: "x".repeat(101) }).success).toBe(false)
    expect(cabeceraReporteSchema.safeParse({ ...cabecera, periodicidad: "x".repeat(100) }).success).toBe(true)
  })
})

describe("columnaSchema", () => {
  const columna = { orden: "2", encabezado: "NUM_DOC", dato: "5", formato: "", obligatorio: true }

  it("acepta una columna válida", () => {
    expect(columnaSchema([1]).safeParse(columna).success).toBe(true)
  })

  it("orden de 1 a 40 y sin repetir", () => {
    expect(mensajes(columnaSchema([]).safeParse({ ...columna, orden: "0" }))).toEqual(["El orden debe estar entre 1 y 40."])
    expect(mensajes(columnaSchema([]).safeParse({ ...columna, orden: "41" }))).toEqual(["El orden debe estar entre 1 y 40."])
    expect(mensajes(columnaSchema([2]).safeParse(columna))).toEqual(["Ya hay una columna con el orden 2."])
  })

  it("encabezado de 1 a 60, dato elegido y formato hasta 30", () => {
    const r = columnaSchema([]).safeParse({ ...columna, encabezado: " ", dato: "", formato: "x".repeat(31) })
    expect(mensajes(r)).toHaveLength(3)
    expect(columnaSchema([]).safeParse({ ...columna, encabezado: "x".repeat(61) }).success).toBe(false)
  })
})

describe("errorCalidad", () => {
  const valido: CalidadValores = {
    vigenteDesde: "2027-01-01",
    umbral: "5",
    cortes: [{ nombre: "Corte de abril", mes: "4", dia: "30" }],
    edades: [{ grado: "1", edadMinima: "5", edadMaxima: "9" }],
    ciclos: [{ grado: "21", edadMinima: "18" }],
  }

  it("un borrador completo se puede guardar", () => {
    expect(errorCalidad(valido)).toBeNull()
  })

  it("vigencia y umbral de 2 a 999", () => {
    expect(errorCalidad({ ...valido, vigenteDesde: "" })).toBe("Indique la fecha de vigencia.")
    expect(errorCalidad({ ...valido, umbral: "1" })).toBe("El umbral de dirección repetida debe estar entre 2 y 999.")
    expect(errorCalidad({ ...valido, umbral: "1000" })).toBe("El umbral de dirección repetida debe estar entre 2 y 999.")
    expect(errorCalidad({ ...valido, umbral: "" })).toBe("El umbral de dirección repetida debe estar entre 2 y 999.")
  })

  it("el día debe existir en el mes elegido y el nombre no se repite", () => {
    expect(errorCalidad({ ...valido, cortes: [{ nombre: "Corte de abril", mes: "4", dia: "31" }] })).toBe("El día no existe en el mes elegido.")
    expect(errorCalidad({ ...valido, cortes: [{ nombre: "Corte de abril", mes: "2", dia: "29" }] })).toBeNull()
    expect(errorCalidad({ ...valido, cortes: [valido.cortes[0], { nombre: "corte de ABRIL", mes: "7", dia: "1" }] })).toBe("Ya hay un corte con ese nombre.")
    expect(errorCalidad({ ...valido, cortes: [{ nombre: "ab", mes: "4", dia: "1" }] })).toBe("El nombre del corte debe tener entre 3 y 60 caracteres.")
  })

  it("exige al menos un corte, un límite y un ciclo", () => {
    expect(errorCalidad({ ...valido, cortes: [] })).toBe("Agregue al menos un corte.")
    expect(errorCalidad({ ...valido, edades: [] })).toBe("Agregue al menos un límite de edad.")
    expect(errorCalidad({ ...valido, ciclos: [] })).toBe("Agregue al menos un ciclo de adultos.")
  })

  it("edades de 0 a 99, mínima no mayor que la máxima y un grado por límite", () => {
    expect(errorCalidad({ ...valido, edades: [{ grado: "1", edadMinima: "5", edadMaxima: "100" }] })).toBe("Las edades deben estar entre 0 y 99.")
    expect(errorCalidad({ ...valido, edades: [{ grado: "1", edadMinima: "10", edadMaxima: "9" }] })).toBe("La edad mínima no puede ser mayor que la máxima.")
    expect(errorCalidad({ ...valido, edades: [valido.edades[0], valido.edades[0]] })).toBe("El grado ya tiene un límite.")
    expect(errorCalidad({ ...valido, ciclos: [valido.ciclos[0], valido.ciclos[0]] })).toBe("El ciclo ya tiene una edad mínima.")
  })
})

describe("calendario y textos de calidad", () => {
  it("febrero admite 29 y los meses de 30 días no admiten 31", () => {
    expect(diasDelMes(2)).toBe(29)
    expect(diaExisteEnMes(4, 31)).toBe(false)
    expect(diaExisteEnMes(12, 31)).toBe(true)
    expect(diaExisteEnMes(13, 1)).toBe(false)
    expect(nombreMes(4)).toBe("Abril")
  })

  it("los textos de confirmación nombran la versión Activa", () => {
    const base = {
      cortes: 3,
      vigenteDesde: null,
      versionActiva: "2027.1",
      siguienteVersion: "2027.2",
      puedeModificar: false,
      puedeActivar: false,
      puedeEliminar: false,
      puedeNuevaVersion: false,
    }
    const versiones = [
      { ...base, id: 2, version: "2027.2", estado: "BORRADOR" as const },
      { ...base, id: 1, version: "2027.1", estado: "ACTIVO" as const },
    ]
    expect(textoActivarCalidad(versiones[0])).toBe("Activar la versión 2027.2: la 2027.1 pasará a Inactivo.")
    expect(textoActivarCalidad({ ...versiones[0], versionActiva: null })).toBe("Activar la versión 2027.2.")
    expect(textoNuevaVersionCalidad(versiones)).toBe(
      "Se creará la versión 2027.2 en Borrador, copiada de la 2027.1. La 2027.1 sigue vigente hasta que se active la nueva.",
    )
    const sinActiva = [{ ...versiones[0], versionActiva: null, siguienteVersion: "2027.1" }]
    expect(textoNuevaVersionCalidad(sinActiva)).toBe("Se creará la versión 2027.1 en Borrador, vacía: aún no hay una versión Activa.")
    expect(textoNuevaVersionCalidad([])).toBe("Se creará una versión en Borrador, vacía: aún no hay una versión Activa.")
  })
})
