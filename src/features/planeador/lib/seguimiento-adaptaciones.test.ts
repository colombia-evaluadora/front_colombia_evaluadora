import { describe, expect, it } from "vitest"

import {
  colorAplicacion,
  correccionCambiaValor,
  correccionTieneCambios,
  corregirAplicacionSchema,
  formatoFechaHora,
  registradoPorTexto,
  registrarAplicacionSchema,
  textoAplicacion,
  TEXTO_PENDIENTE,
  toSeguimientoAdaptacion,
  urlSegura,
} from "@/features/planeador/lib/seguimiento-adaptaciones"

describe("seguimiento de adaptaciones", () => {
  it("asigna un color por estado de aplicación", () => {
    expect(colorAplicacion("APLICADA")).toBe("success")
    expect(colorAplicacion("PARCIAL")).toBe("info")
    expect(colorAplicacion("NO_APLICADA")).toBe("destructive")
    expect(colorAplicacion(null)).toBe("warning")
  })

  it("usa el texto del back y cae a pendiente sin él", () => {
    expect(textoAplicacion({ aplicacion: "Aplicada" })).toBe("Aplicada")
    expect(textoAplicacion({ aplicacion: null })).toBe(TEXTO_PENDIENTE)
  })

  it("formatea fecha y hora sin desplazar el día", () => {
    expect(formatoFechaHora("2027-03-12T10:42:00-05:00")).toBe("12/03/2027 10:42")
    expect(formatoFechaHora("2026-12-09T18:02:44.333Z")).toBe("09/12/2026 13:02")
    expect(formatoFechaHora("2026-12-10T03:30:00Z")).toBe("09/12/2026 22:30")
    expect(formatoFechaHora("2027-03-12")).toBe("12/03/2027")
    expect(formatoFechaHora(null)).toBe("")
  })

  it("arma «nombre · fecha hora»", () => {
    expect(registradoPorTexto({ registradoPor: "Marcela López", registradoEn: "2027-03-12T10:42:00" })).toBe(
      "Marcela López · 12/03/2027 10:42",
    )
    expect(registradoPorTexto({ registradoPor: null, registradoEn: null })).toBe("")
  })

  it("mapea la fila snake_case", () => {
    const fila = toSeguimientoAdaptacion({
      pk_tactividad_adaptacion_estudiante: 7,
      pk_tactividad_adaptacion: 3,
      numero: 1,
      tipo: "Nivel de desempeño",
      descripcion: null,
      estudiante: "Tomás Díaz",
      aplicacion_codigo: null,
      aplicacion: null,
      fecha_aplicacion: null,
      observacion: null,
      registrado_por: null,
      registrado_en: null,
      correcciones: 0,
      puede_registrar: true,
      puede_corregir: false,
      total_count: 3,
    })
    expect(fila).toMatchObject({ id: 7, adaptacionId: 3, puedeRegistrar: true, puedeCorregir: false, evidencias: [] })
  })

  it("solo enlaza http(s)", () => {
    expect(urlSegura("https://ejemplo.org")).toBe("https://ejemplo.org")
    expect(urlSegura("javascript:alert(1)")).toBeNull()
    expect(urlSegura(null)).toBeNull()
  })

  it("valida el registro: resultado de 10 a 2000 y fecha no futura", () => {
    const base = { aplicacion: 5, fecha: "2020-01-01", resultado: "Resultado observado ok", evidencias: [] }
    expect(registrarAplicacionSchema.safeParse(base).success).toBe(true)
    expect(registrarAplicacionSchema.safeParse({ ...base, resultado: "corto" }).success).toBe(false)
    expect(registrarAplicacionSchema.safeParse({ ...base, resultado: "x".repeat(2001) }).success).toBe(false)
    expect(registrarAplicacionSchema.safeParse({ ...base, fecha: "2999-01-01" }).success).toBe(false)
    expect(registrarAplicacionSchema.safeParse({ ...base, aplicacion: 0 }).success).toBe(false)
  })

  it("valida la corrección: motivo de 10 a 1000", () => {
    const base = { aplicacion: 5, resultado: "Resultado observado ok", motivo: "Motivo suficiente" }
    expect(corregirAplicacionSchema.safeParse(base).success).toBe(true)
    expect(corregirAplicacionSchema.safeParse({ ...base, motivo: "corto" }).success).toBe(false)
    expect(corregirAplicacionSchema.safeParse({ ...base, motivo: "x".repeat(1001) }).success).toBe(false)
  })

  it("detecta cambios al corregir", () => {
    const inicial = { aplicacion: 5, resultado: "Texto del resultado" }
    expect(correccionTieneCambios(inicial, { ...inicial, motivo: "" })).toBe(false)
    expect(correccionTieneCambios(inicial, { ...inicial, aplicacion: 6, motivo: "" })).toBe(true)
    expect(correccionTieneCambios(inicial, { ...inicial, resultado: "Otro texto del resultado", motivo: "" })).toBe(true)
    expect(correccionTieneCambios(inicial, { ...inicial, motivo: "algo" })).toBe(true)
    expect(correccionCambiaValor(inicial, inicial)).toBe(false)
    expect(correccionCambiaValor(inicial, { ...inicial, aplicacion: 6 })).toBe(true)
  })
})
