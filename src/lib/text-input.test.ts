import { describe, expect, it } from "vitest"
import {
  ADDRESS_PATTERN,
  PERSON_NAME_PATTERN,
  PHONE_PATTERN,
  toAddressInput,
  toLongTextInput,
  toAlphanumericDocInput,
  toPersonNameInput,
  toPhoneInput,
} from "@/lib/text-input"

describe("toPersonNameInput", () => {
  it("deja letras con tilde, ñ, espacios, apóstrofo y guion", () => {
    expect(toPersonNameInput("María-José O'Neil Peñaloza")).toBe("María-José O'Neil Peñaloza")
  })
  it("quita dígitos, emojis y signos", () => {
    expect(toPersonNameInput("Ana3 😀#Ruiz!")).toBe("Ana Ruiz")
  })
  it("recorta a maxLength", () => {
    expect(toPersonNameInput("Alejandro", 4)).toBe("Alej")
  })
  it("el patrón coincide con el filtro", () => {
    expect(PERSON_NAME_PATTERN.test("Ñuñez D'Arco")).toBe(true)
    expect(PERSON_NAME_PATTERN.test("Ana2")).toBe(false)
  })
})

describe("toPhoneInput", () => {
  it("deja dígitos y un + solo al inicio", () => {
    expect(toPhoneInput("+57 (300) 123-45+67")).toBe("+573001234567")
    expect(toPhoneInput("300+1")).toBe("3001")
  })
  it("el patrón rechaza letras y + en medio", () => {
    expect(PHONE_PATTERN.test("+573001234567")).toBe(true)
    expect(PHONE_PATTERN.test("300+1")).toBe(false)
  })
})

describe("toAlphanumericDocInput", () => {
  it("deja letras y dígitos en mayúscula", () => {
    expect(toAlphanumericDocInput("ab-12 3ñ")).toBe("AB123")
  })
})

describe("toAddressInput", () => {
  it("admite la nomenclatura colombiana", () => {
    expect(toAddressInput("Cra. 45 # 12-30, Apto 2/B")).toBe("Cra. 45 # 12-30, Apto 2/B")
  })
  it("quita emojis y símbolos raros", () => {
    expect(toAddressInput("Calle 10 😀 $%*")).toBe("Calle 10  ")
  })
  it("el patrón coincide con el filtro", () => {
    expect(ADDRESS_PATTERN.test("Calle 5 Nº 3-2")).toBe(true)
    expect(ADDRESS_PATTERN.test("Calle <b>")).toBe(false)
  })
})

describe("toLongTextInput", () => {
  it("conserva la redacción con saltos de línea y puntuación", () => {
    const texto = "¿Por qué? Cambió de sede: 50% (ver acta #3).\nGracias, \"Ana\"."
    expect(toLongTextInput(texto)).toBe(texto)
  })
  it("quita emojis y < >", () => {
    expect(toLongTextInput("Hola 😀 <b>ok</b>")).toBe("Hola  bok/b")
  })
})
