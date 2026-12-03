import { describe, expect, it } from "vitest"

import { pesoEnMb, problemaArchivo } from "@/features/establishment/employees/utils/archivo"

const reglas = { extensions: ["pdf", "png"], maxMb: 10, tipos: "PDF o PNG" }
const MB = 1024 * 1024

function archivo(nombre: string, bytes: number): File {
  const file = new File([], nombre)
  Object.defineProperty(file, "size", { value: bytes })
  return file
}

describe("pesoEnMb", () => {
  it("escribe un decimal con coma y quita el ,0", () => {
    expect(pesoEnMb(12.4 * MB)).toBe("12,4 MB")
    expect(pesoEnMb(10 * MB)).toBe("10 MB")
  })
})

describe("problemaArchivo (E.3.DOC.2a)", () => {
  it("sin archivo no hay problema: eso lo dice el obligatorio", () => {
    expect(problemaArchivo(null, reglas)).toBeNull()
  })

  it("rechaza el archivo vacío", () => {
    expect(problemaArchivo(archivo("acta.pdf", 0), reglas)).toBe("El archivo está vacío.")
  })

  it("rechaza el tipo no permitido", () => {
    expect(problemaArchivo(archivo("acta.exe", 100), reglas)).toBe(
      "Formato no permitido. Usa PDF o PNG.",
    )
  })

  it("dice el peso real y el máximo", () => {
    expect(problemaArchivo(archivo("titulo.pdf", 12.4 * MB), reglas)).toBe(
      "El archivo pesa 12,4 MB; el máximo es 10 MB.",
    )
  })

  it("acepta un archivo válido, también en el límite", () => {
    expect(problemaArchivo(archivo("titulo.PDF", 10 * MB), reglas)).toBeNull()
  })
})
