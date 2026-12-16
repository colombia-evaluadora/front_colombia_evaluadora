import { describe, expect, it } from "vitest"

import type { BorradorEncabezado, DatosEstablecimientoEncabezado } from "@/features/configuracion-reportes/api/types"
import {
  campoDelErrorEncabezado,
  hayCambiosEncabezado,
  hayErroresEncabezado,
  inicialesDe,
  lineasEncabezado,
  lineasPie,
  validarEncabezado,
} from "@/features/configuracion-reportes/lib/encabezado"

const borrador: BorradorEncabezado = {
  tipo: "ESTANDAR",
  encCodigoDane: true,
  encNit: true,
  encResolucion: true,
  encSede: true,
  encMunicipio: false,
  lema: "Formamos con excelencia",
  pieDireccion: true,
  pieTelefono: true,
  pieCorreo: true,
  piePaginaWeb: false,
  textoPie: "",
  fkMembrete: null,
  membreteNombre: "",
}

const datos: DatosEstablecimientoEncabezado = {
  nombre: "Institución Educativa IE Central",
  codigoDane: "168001000123",
  nit: "890.200.123-4",
  resolucion: "0456 de 2010",
  municipio: "Bucaramanga",
  direccion: "Calle 5 # 2-10",
  telefono: "607 601 2345",
  correo: "contacto@iecentral.edu.co",
  paginaWeb: null,
  fkEscudo: null,
}

describe("hayCambiosEncabezado", () => {
  it("sin tocar nada no hay cambios", () => {
    expect(hayCambiosEncabezado(borrador, { ...borrador })).toBe(false)
  })

  it("una casilla o un texto distinto es un cambio", () => {
    expect(hayCambiosEncabezado(borrador, { ...borrador, encMunicipio: true })).toBe(true)
    expect(hayCambiosEncabezado(borrador, { ...borrador, textoPie: "Aviso" })).toBe(true)
  })
})

describe("validarEncabezado", () => {
  it("un borrador válido no tiene errores", () => {
    expect(hayErroresEncabezado(validarEncabezado(borrador))).toBe(false)
  })

  it("el lema pasa de 150 caracteres con el texto del back", () => {
    expect(validarEncabezado({ ...borrador, lema: "a".repeat(151) }).lema).toBe("El lema no puede superar 150 caracteres.")
    expect(validarEncabezado({ ...borrador, lema: "a".repeat(150) }).lema).toBeUndefined()
  })

  it("el texto del pie pasa de 200 caracteres con el texto del back", () => {
    expect(validarEncabezado({ ...borrador, textoPie: "a".repeat(201) }).textoPie).toBe("El texto adicional del pie no puede superar 200 caracteres.")
  })

  it("con Membrete propio el membrete es obligatorio", () => {
    expect(validarEncabezado({ ...borrador, tipo: "MEMBRETE_PROPIO" }).membrete).toBe("Cargue el membrete del establecimiento.")
    expect(validarEncabezado({ ...borrador, tipo: "MEMBRETE_PROPIO", fkMembrete: 9500 }).membrete).toBeUndefined()
    expect(validarEncabezado(borrador).membrete).toBeUndefined()
  })
})

describe("campoDelErrorEncabezado", () => {
  it("reconoce el campo del que habla el back", () => {
    expect(campoDelErrorEncabezado("El lema no puede superar 150 caracteres.")).toBe("lema")
    expect(campoDelErrorEncabezado("El texto adicional del pie no puede superar 200 caracteres.")).toBe("textoPie")
    expect(campoDelErrorEncabezado("Cargue el membrete del establecimiento.")).toBe("membrete")
    expect(campoDelErrorEncabezado("El archivo de el membrete no se encontró; vuelva a cargarlo.")).toBe("membrete")
  })

  it("lo demás no es de un campo", () => {
    expect(campoDelErrorEncabezado("Error interno")).toBeNull()
    expect(campoDelErrorEncabezado(null)).toBeNull()
  })
})

describe("vista previa", () => {
  it("el encabezado muestra solo los datos encendidos", () => {
    expect(lineasEncabezado(borrador, datos)).toEqual({
      nombre: "Institución Educativa IE Central",
      datos: "DANE 168001000123 · NIT 890.200.123-4 · Res. 0456 de 2010",
      sede: "Sede Institución Educativa IE Central",
      lema: "Formamos con excelencia",
    })
    const sin = lineasEncabezado({ ...borrador, encNit: false, encSede: false, encMunicipio: true, lema: "  " }, datos)
    expect(sin.datos).toBe("DANE 168001000123 · Res. 0456 de 2010 · Bucaramanga")
    expect(sin.sede).toBeNull()
    expect(sin.lema).toBeNull()
  })

  it("un dato que el establecimiento no tiene no se dibuja", () => {
    expect(lineasEncabezado(borrador, { ...datos, nit: null }).datos).toBe("DANE 168001000123 · Res. 0456 de 2010")
  })

  it("el pie une los datos encendidos y deja aparte el texto adicional", () => {
    expect(lineasPie(borrador, datos)).toEqual({ datos: "Calle 5 # 2-10 · 607 601 2345 · contacto@iecentral.edu.co", texto: null })
    expect(lineasPie({ ...borrador, piePaginaWeb: true, textoPie: "Documento oficial" }, { ...datos, paginaWeb: "www.iecentral.edu.co" })).toEqual({
      datos: "Calle 5 # 2-10 · 607 601 2345 · contacto@iecentral.edu.co · www.iecentral.edu.co",
      texto: "Documento oficial",
    })
  })
})

describe("inicialesDe", () => {
  it("toma las dos primeras palabras con peso", () => {
    expect(inicialesDe("Institución Educativa IE Central")).toBe("IE")
    expect(inicialesDe("IE")).toBe("I")
  })
})
