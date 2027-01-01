import { describe, expect, it } from "vitest"

import { usaTextoDeLaPantalla } from "@/lib/server-message"

import type { DocumentoDetalle } from "@/features/configuracion-reportes/api/types"
import { toBorradorVistaPrevia } from "@/features/configuracion-reportes/api/rows"
import { pestanasVisibles } from "@/features/configuracion-reportes/lib/borrador"
import { errorMembreteVertical } from "@/features/configuracion-reportes/lib/encabezado"
import { mensajeGuardado } from "@/features/configuracion-reportes/lib/mensajes"
import { estaSinEfecto } from "@/features/configuracion-reportes/lib/opciones"

const ninguna = { texto: false, firmas: false, encargados: false, presentacion: false, numeracion: false, opciones: false }

describe("aviso de guardado", () => {
  it("nombra la pestaña guardada; con varias, «Cambios guardados»", () => {
    expect(mensajeGuardado({ ...ninguna, opciones: true })).toBe("Opciones guardadas. Se usarán en los documentos que se generen desde ahora.")
    expect(mensajeGuardado({ ...ninguna, firmas: true, encargados: true })).toMatch(/^Firmas guardadas\./)
    expect(mensajeGuardado({ ...ninguna, texto: true, opciones: true })).toMatch(/^Cambios guardados\./)
  })

  it("el texto de la pantalla gana sobre la etiqueta de la Bitácora", () => {
    expect(usaTextoDeLaPantalla("/configuracion-reportes/documentos/4")).toBe(true)
    expect(usaTextoDeLaPantalla("/api/eval-col/configuracion-reportes/encabezado-pie")).toBe(true)
  })
})

describe("pestañas a la vista", () => {
  const seccion = (ajustable: boolean, extra = {}) => ({ admite: true, ajustable, ...extra })
  const detalle = (firmas: object) =>
    ({
      pestanas: ["TEXTO", "FIRMAS", "OPCIONES"],
      texto: seccion(true),
      firmas,
      presentacion: seccion(true),
      numeracion: seccion(true),
      opciones: seccion(false),
    }) as unknown as DocumentoDetalle

  it("se ocultan las que la base no deja ajustar; las firmas fijas siguen", () => {
    expect(pestanasVisibles(detalle(seccion(false, { soloLectura: true })))).toEqual(["TEXTO", "FIRMAS"])
    expect(pestanasVisibles(detalle(seccion(false, { soloLectura: false })))).toEqual(["TEXTO"])
  })
})

describe("vista previa con lo que no se ha guardado", () => {
  it("manda solo las pestañas con cambios, como en el guardado", () => {
    const borrador = {
      texto: "Texto nuevo",
      firmas: [],
      encargados: [],
      presentacion: { marcaAgua: null, marcaAguaNombre: "", margenMm: "12", fkModelo: null },
      numeracion: { tipo: null, libroEnCurso: "", siguienteFolio: "", libroNuevoCada: "", siguienteNumero: "", prefijo: "", reinicio: "" },
      opciones: [{ codigo: "PUESTO", valor: false }],
    }
    expect(toBorradorVistaPrevia({ id: 1, establecimiento: null }, borrador, { ...ninguna, texto: true, opciones: true })).toEqual({
      texto: "Texto nuevo",
      borrador: { OPCIONES: '[{"CODIGO":"PUESTO","VALOR":false}]' },
    })
  })
})

describe("membrete y opciones", () => {
  it("el membrete debe ser apaisado", () => {
    expect(errorMembreteVertical("a.png", 160, 700)).toBe('El membrete debe ser una imagen horizontal (más ancha que alta): "a.png" mide 160 × 700.')
    expect(errorMembreteVertical("a.png", 700, 160)).toBeNull()
    expect(errorMembreteVertical("a.svg", 0, 0)).toBeNull()
  })

  it("Recursos y Adaptaciones quedan sin efecto con la ficha apagada", () => {
    const ficha = (valor: boolean) => [{ codigo: "FICHA_PLANEACION", valor }]
    expect(estaSinEfecto(ficha(false), "ADAPTACIONES")).toBe(true)
    expect(estaSinEfecto(ficha(true), "RECURSOS_MATERIALES")).toBe(false)
    expect(estaSinEfecto(ficha(false), "RUBRICAS")).toBe(false)
  })
})
