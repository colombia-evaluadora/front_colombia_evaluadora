import { describe, expect, it } from "vitest"

import {
  errorDominios,
  errorProveedor,
  errorUrlCrear,
  fechaConfiguracion,
  MENSAJE_DOMINIO_CON_RUTA,
  proveedorFormSchema,
} from "@/features/establishment/institution/utils/herramientas-externas"

describe("herramientas externas: validación del proveedor", () => {
  it("acepta de 1 a 5 dominios y los compara sin mayúsculas ni espacios", () => {
    expect(errorDominios(["meet.google.com"])).toBeUndefined()
    expect(errorDominios([" Meet.Google.com "])).toBeUndefined()
    expect(errorDominios([])).toBeDefined()
    expect(errorDominios(["a.co", "b.co", "c.co", "d.co", "e.co", "f.co"])).toBe(
      "Escriba hasta 5 dominios.",
    )
    expect(errorDominios(["meet.google.com", "MEET.google.com"])).toBe("Hay dominios repetidos.")
  })

  it("rechaza esquema o ruta, comodines, IP y nombres sin dominio", () => {
    expect(errorDominios(["https://meet.google.com/"])).toBe(MENSAJE_DOMINIO_CON_RUTA)
    expect(errorDominios(["meet.google.com/new"])).toBe(MENSAJE_DOMINIO_CON_RUTA)
    expect(errorDominios(["*.google.com"])).toMatch(/comodines/)
    expect(errorDominios(["192.168.0.1"])).toMatch(/direcciones IP/)
    expect(errorDominios(["meet"])).toMatch(/no es válido/)
  })

  it("la dirección para crear es opcional, https y de uno de los dominios exactos", () => {
    const dominios = ["meet.google.com"]
    expect(errorUrlCrear("", dominios)).toBeUndefined()
    expect(errorUrlCrear("https://meet.google.com/new", dominios)).toBeUndefined()
    expect(errorUrlCrear("https://meet.google.com:443/new", dominios)).toBeUndefined()
    expect(errorUrlCrear("http://meet.google.com/new", dominios)).toMatch(/https/)
    expect(errorUrlCrear("https://evil.com/new", dominios)).toMatch(/dominios del proveedor/)
    expect(errorUrlCrear("https://x.meet.google.com/new", dominios)).toMatch(
      /dominios del proveedor/,
    )
    expect(errorUrlCrear("https://meet.google.com@evil.com/", dominios)).toMatch(/no es válida/)
  })

  it("el proveedor es un nombre de 2 a 60 caracteres sin enlaces", () => {
    expect(errorProveedor("Google Meet")).toBeUndefined()
    expect(errorProveedor("G")).toBeDefined()
    expect(errorProveedor("x".repeat(61))).toBeDefined()
    expect(errorProveedor("https://meet.google.com")).toMatch(/sin enlaces/)
    expect(errorProveedor("www.meet.com")).toMatch(/sin enlaces/)
  })

  it("el schema pone cada error en su campo y exige la declaración", () => {
    const r = proveedorFormSchema.safeParse({
      proveedor: "Google Meet",
      dominios: ["https://meet.google.com/"],
      urlCrear: "",
      declaracion: false,
    })
    expect(r.success).toBe(false)
    const campos = r.success ? [] : r.error.issues.map((i) => i.path[0])
    expect(campos).toEqual(["dominios", "declaracion"])
  })

  it("muestra la fecha de configuración como día/mes/año", () => {
    expect(fechaConfiguracion("2027-05-04T10:20:00")).toBe("04/05/2027")
    expect(fechaConfiguracion(null)).toBe("—")
  })
})
