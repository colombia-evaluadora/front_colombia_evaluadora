import { describe, expect, it } from "vitest"

import type { AsignaturaInforme, FilaInforme } from "@/features/academic-management/reports/api/types"
import type { AdscripcionNota, FilaPlanillaExterna } from "@/features/academic-management/reports/api/types/externa"
import {
  BORRADOR_VACIO,
  agruparAdscripcion,
  agruparExternas,
  celdaAdscripcion,
  errorNotaExterna,
  erroresBorrador,
  errorTextoExterno,
  institucionDeEtiqueta,
  notaAdscripcion,
  validarArchivoSoporte,
} from "@/features/academic-management/reports/utils/formato-externa"

const MB = 1024 * 1024

function adscripcion(parcial: Partial<AdscripcionNota>): AdscripcionNota {
  return {
    matriculaId: 100,
    matriculaComplementariaId: 1,
    establecimientoId: 1,
    establecimiento: "Colegio B",
    titulo: "Áreas en adscripción — Colegio B",
    asignaturaId: 7,
    asignatura: "Artes",
    periodoId: 10,
    periodoNombre: "Período 1",
    periodoComplementariaId: 20,
    estadoNota: "Definitiva",
    notaPorcentaje: 80,
    notaHomologada: 4,
    valoracionNombre: "Alto",
    resultadoFinal: null,
    ...parcial,
  }
}

describe("validarArchivoSoporte", () => {
  it("acepta PDF e imagen dentro del límite", () => {
    expect(validarArchivoSoporte({ name: "a.pdf", size: MB, type: "application/pdf" })).toBeNull()
    expect(validarArchivoSoporte({ name: "a.png", size: 10 * MB, type: "image/png" })).toBeNull()
  })

  it("rechaza otro tipo y lo que pesa más de 10 MB", () => {
    expect(validarArchivoSoporte({ name: "a.docx", size: MB, type: "application/msword" })).toMatch(/PDF o una imagen/)
    expect(validarArchivoSoporte({ name: "a.pdf", size: 10 * MB + 1, type: "application/pdf" })).toMatch(/10 MB/)
  })
})

describe("errorTextoExterno", () => {
  it("la observación es opcional pero, si se escribe, va de 10 a 500", () => {
    expect(errorTextoExterno("", { obligatorio: false })).toBeNull()
    expect(errorTextoExterno("corta", { obligatorio: false })).toMatch(/entre 10 y 500/)
    expect(errorTextoExterno("x".repeat(501), { obligatorio: false })).toMatch(/entre 10 y 500/)
    expect(errorTextoExterno("x".repeat(10), { obligatorio: false })).toBeNull()
  })

  it("el motivo es obligatorio", () => {
    expect(errorTextoExterno("  ", { obligatorio: true })).toBe("Es obligatorio.")
  })
})

describe("errorNotaExterna", () => {
  const formato = { notaMaxima: 10, decimales: 1 }

  it("valida vacío, número, rango y decimales", () => {
    expect(errorNotaExterna("", formato)).toBe("Es obligatoria.")
    expect(errorNotaExterna("abc", formato)).toBe("Escriba un número.")
    expect(errorNotaExterna("11", formato)).toBe("No puede superar 10.")
    expect(errorNotaExterna("7,55", formato)).toBe("Máximo 1 decimal.")
    expect(errorNotaExterna("7,5", formato)).toBeNull()
  })
})

describe("erroresBorrador", () => {
  const formato = { notaMaxima: 10, decimales: 1 }

  it("exige nota y soporte; la observación es opcional", () => {
    expect(erroresBorrador(formato, BORRADOR_VACIO)).toEqual({
      nota: "Es obligatoria.",
      soporte: "El soporte es obligatorio.",
    })
    const archivo = new File(["x"], "a.pdf", { type: "application/pdf" })
    expect(erroresBorrador(formato, { ...BORRADOR_VACIO, nota: "8", archivo })).toEqual({})
  })

  it("en un área cualitativa exige la valoración, no la nota", () => {
    const cualitativo = { ...formato, esNumerico: false }
    const archivo = new File(["x"], "a.pdf", { type: "application/pdf" })
    expect(erroresBorrador(cualitativo, { ...BORRADOR_VACIO, archivo })).toEqual({ valoracion: "Seleccione una valoración." })
    expect(erroresBorrador(cualitativo, { ...BORRADOR_VACIO, valoracionId: "3", archivo })).toEqual({})
  })

  it("respeta la nota mínima del formato", () => {
    expect(errorNotaExterna("1", { notaMaxima: 10, notaMinima: 2, decimales: 1 })).toBe("No puede ser menor a 2.")
  })
})

describe("institucionDeEtiqueta", () => {
  it("quita el prefijo «Externa —»", () => {
    expect(institucionDeEtiqueta("Externa — SENA")).toBe("SENA")
    expect(institucionDeEtiqueta("SENA")).toBe("SENA")
  })
})

describe("celdaAdscripcion", () => {
  it("valoración · nota, pendiente y vacía", () => {
    expect(celdaAdscripcion(adscripcion({}))).toEqual({ tipo: "nota", texto: "Alto · 4,0" })
    expect(
      celdaAdscripcion(
        adscripcion({ notaHomologada: null, valoracionNombre: null, estadoNota: "Pendiente de notas de adscripción" }),
      ),
    ).toEqual({ tipo: "pendiente", texto: "Pendiente de notas de adscripción" })
    expect(celdaAdscripcion(undefined)).toEqual({ tipo: "vacia", texto: "—" })
  })

  it("en la fila Final muestra el resultado", () => {
    expect(celdaAdscripcion(adscripcion({ resultadoFinal: "Aprobado" }), true).texto).toBe("Aprobado")
  })
})

describe("agruparAdscripcion y notaAdscripcion", () => {
  const notas = [adscripcion({ asignaturaId: 8, asignatura: "Música" }), adscripcion({ resultadoFinal: "Aprobado" })]

  it("agrupa por título y ordena las áreas por nombre", () => {
    const grupos = agruparAdscripcion([notas, undefined])
    expect(grupos).toHaveLength(1)
    expect(grupos[0].columnas.map((c) => c.nombre)).toEqual(["Artes", "Música"])
  })

  it("elige la nota del período de la fila o el resultado anual en el Final", () => {
    expect(notaAdscripcion(notas, 7, { modoPeriodo: "real", periodoId: 10 })?.valoracionNombre).toBe("Alto")
    expect(notaAdscripcion(notas, 7, { modoPeriodo: "real", periodoId: 99 })).toBeUndefined()
    expect(notaAdscripcion(notas, 7, { modoPeriodo: "final", periodoId: -1 })?.resultadoFinal).toBe("Aprobado")
  })
})

describe("agruparExternas", () => {
  const asignatura = (parcial: Partial<AsignaturaInforme>) => ({ asignaturaId: 1, nombre: "Inglés", abreviacion: "ING", orden: 2, externa: null, ...parcial }) as AsignaturaInforme
  const filas = [{ asignaturas: [asignatura({ externa: "Externa — SENA" }), asignatura({ asignaturaId: 2, nombre: "Arte" })] }] as FilaInforme[]
  const planilla = [
    { asignaturaId: 3, asignatura: "Técnica", abreviacion: "TEC", institucion: "SENA" },
  ] as FilaPlanillaExterna[]

  it("une la planilla y las marcas de las celdas por institución", () => {
    const grupos = agruparExternas(filas, planilla)
    expect(grupos).toHaveLength(1)
    expect(grupos[0].institucion).toBe("SENA")
    expect(grupos[0].columnas.map((c) => c.id).sort()).toEqual([1, 3])
  })
})
