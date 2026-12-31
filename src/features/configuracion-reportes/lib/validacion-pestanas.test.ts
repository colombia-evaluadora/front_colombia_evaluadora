import { describe, expect, it } from "vitest"

import type { BorradorNumeracion, BorradorPresentacion, NumeracionDocumento, PresentacionDocumento } from "@/features/configuracion-reportes/api/types"
import { campoDelError, formatoFolio, validarNumeracion, validarPresentacion } from "@/features/configuracion-reportes/lib/validacion-pestanas"

const presentacion = (extra: Partial<PresentacionDocumento> = {}): PresentacionDocumento => ({
  admite: true,
  ajustable: true,
  admiteMargenes: true,
  requiereModelo: false,
  marcaAgua: null,
  marcaAguaNombre: null,
  margenMm: 20,
  margenBaseMm: 20,
  fkModelo: null,
  modelo: null,
  modelos: [],
  tamanioPapel: "Carta",
  orientacion: "Vertical",
  ...extra,
})

const borradorPresentacion = (extra: Partial<BorradorPresentacion> = {}): BorradorPresentacion => ({
  marcaAgua: null,
  marcaAguaNombre: "",
  margenMm: "",
  fkModelo: null,
  ...extra,
})

const libro: NumeracionDocumento = {
  admite: true,
  ajustable: true,
  tipo: "LIBRO",
  libroEnCurso: 5,
  siguienteFolio: 65,
  ultimoFolio: 64,
  libroNuevoCada: "PERIODO_ACADEMICO",
  siguienteNumero: null,
  ultimoNumero: null,
  ultimoTexto: null,
  prefijo: null,
  reinicio: null,
}

const numerado: NumeracionDocumento = {
  ...libro,
  tipo: "NUMERO",
  libroEnCurso: null,
  siguienteFolio: null,
  ultimoFolio: null,
  libroNuevoCada: null,
  siguienteNumero: 13,
  ultimoNumero: 12,
  ultimoTexto: "CE-2027-0012",
  prefijo: "CE",
  reinicio: "CADA_ANIO_LECTIVO",
}

const borradorLibro = (extra: Partial<BorradorNumeracion> = {}): BorradorNumeracion => ({
  tipo: "LIBRO",
  libroEnCurso: "5",
  siguienteFolio: "65",
  libroNuevoCada: "PERIODO_ACADEMICO",
  siguienteNumero: "",
  prefijo: "",
  reinicio: "",
  ...extra,
})

const borradorNumero = (extra: Partial<BorradorNumeracion> = {}): BorradorNumeracion => ({
  tipo: "NUMERO",
  libroEnCurso: "",
  siguienteFolio: "",
  libroNuevoCada: "",
  siguienteNumero: "13",
  prefijo: "CE",
  reinicio: "CADA_ANIO_LECTIVO",
  ...extra,
})

describe("formatoFolio", () => {
  it("lleva tres cifras hasta 999 y el número tal cual desde 1000", () => {
    expect(formatoFolio(64)).toBe("064")
    expect(formatoFolio(7)).toBe("007")
    expect(formatoFolio(1000)).toBe("1000")
  })
})

describe("validarPresentacion", () => {
  it("un margen vacío usa los de la base y de 5 a 40 es válido", () => {
    expect(validarPresentacion(presentacion(), borradorPresentacion())).toEqual({})
    expect(validarPresentacion(presentacion(), borradorPresentacion({ margenMm: "5" }))).toEqual({})
    for (const margenMm of ["7.5", "-8"]) {
      expect(validarPresentacion(presentacion(), borradorPresentacion({ margenMm })).margenMm).toBe("El margen debe ser un número entero de milímetros.")
    }
    expect(validarPresentacion(presentacion(), borradorPresentacion({ margenMm: "40" }))).toEqual({})
  })

  it("fuera de 5 a 40 se rechaza con el texto del back", () => {
    for (const margenMm of ["4", "41", "0"]) {
      expect(validarPresentacion(presentacion(), borradorPresentacion({ margenMm })).margenMm).toBe("El margen debe estar entre 5 y 40 mm.")
    }
  })

  it("donde no se ofrecen márgenes (carné) no se valida el margen", () => {
    expect(validarPresentacion(presentacion({ admiteMargenes: false }), borradorPresentacion({ margenMm: "99" }))).toEqual({})
  })

  it("el modelo es obligatorio solo en los documentos que lo exigen", () => {
    expect(validarPresentacion(presentacion({ requiereModelo: true }), borradorPresentacion()).fkModelo).toBe("Elija el modelo gráfico del documento.")
    expect(validarPresentacion(presentacion({ requiereModelo: true }), borradorPresentacion({ fkModelo: 2 }))).toEqual({})
    expect(validarPresentacion(presentacion(), borradorPresentacion())).toEqual({})
  })
})

describe("validarNumeracion de un libro", () => {
  it("los valores guardados son válidos", () => {
    expect(validarNumeracion(libro, borradorLibro())).toEqual({})
  })

  it("el siguiente folio debe ser mayor que el último emitido en el libro en curso", () => {
    expect(validarNumeracion(libro, borradorLibro({ siguienteFolio: "64" })).siguienteFolio).toBe(
      "El siguiente folio debe ser mayor que 064, el último emitido en el Libro 5.",
    )
    expect(validarNumeracion(libro, borradorLibro({ siguienteFolio: "10" })).siguienteFolio).toContain("mayor que 064")
  })

  it("con otro libro el mínimo lo decide el back", () => {
    expect(validarNumeracion(libro, borradorLibro({ libroEnCurso: "6", siguienteFolio: "1" }))).toEqual({})
  })

  it("rangos y obligatorios con los textos del back", () => {
    expect(validarNumeracion(libro, borradorLibro({ libroEnCurso: "" })).libroEnCurso).toBe("Indique el libro en curso.")
    expect(validarNumeracion(libro, borradorLibro({ libroEnCurso: "1000" })).libroEnCurso).toBe("El libro en curso debe estar entre 1 y 999.")
    expect(validarNumeracion(libro, borradorLibro({ libroEnCurso: "0" })).libroEnCurso).toBe("El libro en curso debe estar entre 1 y 999.")
    expect(validarNumeracion(libro, borradorLibro({ siguienteFolio: "" })).siguienteFolio).toBe("Indique el siguiente folio.")
    expect(validarNumeracion(libro, borradorLibro({ siguienteFolio: "10000" })).siguienteFolio).toBe("El siguiente folio debe estar entre 1 y 9999.")
    expect(validarNumeracion(libro, borradorLibro({ libroNuevoCada: "" })).libroNuevoCada).toBe("Elija cuándo se abre un libro nuevo.")
  })

  it("sin folio emitido todavía solo rige el rango", () => {
    expect(validarNumeracion({ ...libro, ultimoFolio: null }, borradorLibro({ siguienteFolio: "1" }))).toEqual({})
  })
})

describe("validarNumeracion de un documento numerado", () => {
  it("los valores guardados son válidos", () => {
    expect(validarNumeracion(numerado, borradorNumero())).toEqual({})
  })

  it("el número debe ser mayor que el último emitido, que se cita como lo formateó el back", () => {
    expect(validarNumeracion(numerado, borradorNumero({ siguienteNumero: "12" })).siguienteNumero).toBe(
      "El siguiente número debe ser mayor que 12, el último emitido (CE-2027-0012).",
    )
  })

  it("lo que no es un entero se avisa, no se convierte en otro número", () => {
    for (const siguienteNumero of ["12.5", "-13", "1e3"]) {
      expect(validarNumeracion(numerado, borradorNumero({ siguienteNumero })).siguienteNumero).toBe("El siguiente número debe ser un número entero.")
    }
  })

  it("si cambia el reinicio el mínimo lo decide el back", () => {
    expect(validarNumeracion(numerado, borradorNumero({ siguienteNumero: "1", reinicio: "CONTINUO" }))).toEqual({})
  })

  it("rango del número, prefijo opcional de hasta 10 con letras, números y guion, y reinicio obligatorio", () => {
    expect(validarNumeracion(numerado, borradorNumero({ siguienteNumero: "" })).siguienteNumero).toBe("Indique el siguiente número.")
    expect(validarNumeracion(numerado, borradorNumero({ siguienteNumero: "1000000" })).siguienteNumero).toBe("El siguiente número debe estar entre 1 y 999999.")
    const mensajePrefijo = "El prefijo admite solo letras, números y guion, sin espacios, hasta 10 caracteres."
    expect(validarNumeracion(numerado, borradorNumero({ prefijo: "" }))).toEqual({})
    expect(validarNumeracion(numerado, borradorNumero({ prefijo: "CE-2027" }))).toEqual({})
    expect(validarNumeracion(numerado, borradorNumero({ prefijo: "CE 27" })).prefijo).toBe(mensajePrefijo)
    expect(validarNumeracion(numerado, borradorNumero({ prefijo: "CE_27" })).prefijo).toBe(mensajePrefijo)
    expect(validarNumeracion(numerado, borradorNumero({ prefijo: "ABCDEFGHIJK" })).prefijo).toBe(mensajePrefijo)
    expect(validarNumeracion(numerado, borradorNumero({ reinicio: "" })).reinicio).toBe("Elija cuándo se reinicia la numeración.")
  })

  it("un documento sin numeración no se valida", () => {
    expect(validarNumeracion(numerado, { ...borradorNumero({ siguienteNumero: "" }), tipo: null })).toEqual({})
  })
})

describe("campoDelError", () => {
  it("lleva cada rechazo del back al campo del que habla", () => {
    expect(campoDelError("El margen debe estar entre 5 y 40 mm.")).toEqual({ pestana: "PRESENTACION", campo: "margenMm" })
    expect(campoDelError("Elija el modelo gráfico del documento.")).toEqual({ pestana: "PRESENTACION", campo: "fkModelo" })
    expect(campoDelError("El archivo de la marca de agua no se encontró; vuelva a cargarlo.")).toEqual({ pestana: "PRESENTACION", campo: "marcaAgua" })
    expect(campoDelError("El siguiente folio debe ser mayor que 064, el último emitido en el Libro 5.")).toEqual({
      pestana: "NUMERACION",
      campo: "siguienteFolio",
    })
    expect(campoDelError("Elija cuándo se abre un libro nuevo.")).toEqual({ pestana: "NUMERACION", campo: "libroNuevoCada" })
    expect(campoDelError("El libro en curso debe estar entre 1 y 999.")).toEqual({ pestana: "NUMERACION", campo: "libroEnCurso" })
    expect(campoDelError("El siguiente número debe ser mayor que 12, el último emitido (12).")).toEqual({ pestana: "NUMERACION", campo: "siguienteNumero" })
    expect(campoDelError("El prefijo admite solo letras, números y guion, sin espacios, hasta 10 caracteres.")).toEqual({
      pestana: "NUMERACION",
      campo: "prefijo",
    })
    expect(campoDelError("Elija cuándo se reinicia la numeración.")).toEqual({ pestana: "NUMERACION", campo: "reinicio" })
  })

  it("lo que no habla de un campo no se asigna a ninguno", () => {
    expect(campoDelError("El texto debe tener entre 20 y 2000 caracteres.")).toBeNull()
    expect(campoDelError(null)).toBeNull()
  })
})
