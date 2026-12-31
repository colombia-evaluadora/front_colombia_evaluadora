import { describe, expect, it } from "vitest"

import type { CampoDocumento } from "@/features/configuracion-reportes/api/types"
import {
  camposFaltantes,
  esErrorDeTexto,
  etiquetasObligatorias,
  partirTexto,
  unirEtiquetas,
  validarTexto,
} from "@/features/configuracion-reportes/lib/texto-campos"

const campos: CampoDocumento[] = [
  { etiqueta: "Establecimiento", obligatorio: false },
  { etiqueta: "Estudiante", obligatorio: true },
  { etiqueta: "Documento del estudiante", obligatorio: true },
  { etiqueta: "Grado", obligatorio: false },
]

const COMPLETO = "[Establecimiento] certifica que [Estudiante], con documento [Documento del estudiante], cursa [Grado]."

describe("partirTexto", () => {
  it("separa el texto y las etiquetas que el documento ofrece", () => {
    expect(partirTexto("Hola [Estudiante], bienvenido", campos)).toEqual([
      { tipo: "texto", valor: "Hola " },
      { tipo: "campo", valor: "Estudiante" },
      { tipo: "texto", valor: ", bienvenido" },
    ])
  })

  it("un corchete que no es campo del documento queda como texto", () => {
    expect(partirTexto("Ver [Anexo] y [Grado]", campos)).toEqual([
      { tipo: "texto", valor: "Ver [Anexo] y " },
      { tipo: "campo", valor: "Grado" },
    ])
  })

  it("dos etiquetas seguidas y un texto vacío", () => {
    expect(partirTexto("[Grado][Estudiante]", campos).map((t) => t.valor)).toEqual(["Grado", "Estudiante"])
    expect(partirTexto("", campos)).toEqual([])
  })
})

describe("campos obligatorios", () => {
  it("lista los obligatorios en el orden de la plantilla base", () => {
    expect(etiquetasObligatorias(campos)).toEqual(["Estudiante", "Documento del estudiante"])
  })

  it("dice cuáles faltan", () => {
    expect(camposFaltantes("Solo [Estudiante] y [Grado] en este texto largo", campos)).toEqual(["Documento del estudiante"])
    expect(camposFaltantes(COMPLETO, campos)).toEqual([])
  })
})

describe("campos que no existen y conteo como la base", () => {
  const conocidos = [{ etiqueta: "Estudiante", obligatorio: false }]

  it("nombra lo que va entre corchetes y no es un campo, sin repetir", () => {
    expect(validarTexto("El estudiante [Estudiante] firma [Foo].", conocidos)).toBe("El campo [Foo] no existe en este documento.")
    const dos = validarTexto("El estudiante [Estudiante] firma [Foo], [Bar] y [Foo].", conocidos)
    expect(dos).toBe("Estos campos no existen en el documento: [Foo], [Bar].")
    expect(esErrorDeTexto(dos)).toBe(true)
    expect(esErrorDeTexto("El campo [Foo] no existe en este documento.")).toBe(true)
  })

  it("un emoji cuenta como un carácter y los saltos no completan el mínimo", () => {
    expect(validarTexto(`${"x".repeat(1990)}${"😀".repeat(10)}`, [])).toBeNull()
    expect(validarTexto(`${"x".repeat(19)}\n\n\n`, [])).toBe("El texto debe tener entre 20 y 2000 caracteres.")
  })
})

describe("validarTexto", () => {
  it("acepta un texto con todos los obligatorios", () => {
    expect(validarTexto(COMPLETO, campos)).toBeNull()
  })

  it("rechaza menos de 20 caracteres (sin contar los espacios de los bordes) y más de 2000", () => {
    const largo = "El texto debe tener entre 20 y 2000 caracteres."
    expect(validarTexto("   [Estudiante]   ", campos)).toBe(largo)
    expect(validarTexto("x".repeat(2001), campos)).toBe(largo)
    expect(validarTexto(`${COMPLETO}${"x".repeat(2000 - COMPLETO.length)}`, campos)).toBeNull()
  })

  it("nombra el primer campo obligatorio que falta, como el back", () => {
    const sinDocumento = "[Establecimiento] certifica que [Estudiante] cursa el grado [Grado]."
    expect(validarTexto(sinDocumento, campos)).toBe("El texto debe incluir el campo [Documento del estudiante].")
    const sinNinguno = "[Establecimiento] certifica que alguien cursa el grado [Grado]."
    expect(validarTexto(sinNinguno, campos)).toBe("El texto debe incluir el campo [Estudiante].")
  })

  it("un documento sin campos obligatorios solo exige el largo", () => {
    expect(validarTexto("Un texto libre de más de veinte caracteres", [])).toBeNull()
  })
})

describe("mensajes del back sobre el texto", () => {
  it("reconoce los rechazos del texto para mostrarlos en el campo", () => {
    expect(esErrorDeTexto("El texto debe incluir el campo [Grado].")).toBe(true)
    expect(esErrorDeTexto("El texto debe tener entre 20 y 2000 caracteres.")).toBe(true)
    expect(esErrorDeTexto("Un documento admite hasta 3 firmantes.")).toBe(false)
    expect(esErrorDeTexto(null)).toBe(false)
  })

  it("une las etiquetas para la nota bajo el editor", () => {
    expect(unirEtiquetas(["Estudiante"])).toBe("Estudiante")
    expect(unirEtiquetas(["Estudiante", "Documento del estudiante"])).toBe("Estudiante y Documento del estudiante")
    expect(unirEtiquetas(["A", "B", "C"])).toBe("A, B y C")
  })
})
