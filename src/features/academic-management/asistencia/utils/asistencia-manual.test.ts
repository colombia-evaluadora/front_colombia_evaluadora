import { describe, expect, it } from "vitest"

import { registrosPorBloque, textoActividades } from "@/features/academic-management/asistencia/utils/asistencia-manual"

describe("textoActividades", () => {
  it("pluraliza solo cuando no es una", () => {
    expect(textoActividades(0)).toBe("0 actividades")
    expect(textoActividades(1)).toBe("1 actividad")
    expect(textoActividades(2)).toBe("2 actividades")
  })
})

const JUSTIFICACION = { justificacion: "Cita médica", fuente: 7, fuenteNombre: "Llamada del acudiente" }

describe("registrosPorBloque con justificación sin archivo", () => {
  it("la manda con el registro No asistió", () => {
    const porBloque = registrosPorBloque([null], { 10: 2 }, {}, {}, {}, new Map(), { 10: JUSTIFICACION })
    expect(porBloque.get(null)).toEqual([
      { fkMatricula: 10, tipoAsistencia: 2, justificacion: "Cita médica", fkFuenteJustificacion: 7 },
    ])
  })

  it("no la manda si el estudiante quedó como Asistió", () => {
    const porBloque = registrosPorBloque([null], { 10: 1 }, {}, {}, {}, new Map(), { 10: JUSTIFICACION })
    expect(porBloque.get(null)).toEqual([{ fkMatricula: 10, tipoAsistencia: 1 }])
  })

  it("con justificación se ignora el bloque de llegada: Llegó tarde justificado en toda la clase", () => {
    const porBloque = registrosPorBloque([0, 1, 2], { 10: 5 }, { 10: 1 }, {}, {}, new Map(), { 10: JUSTIFICACION })
    for (const b of [0, 1, 2]) expect(porBloque.get(b)?.[0]).toMatchObject({ tipoAsistencia: 5, justificacion: "Cita médica" })
  })

  it("con bloque de llegada reparte la cascada", () => {
    const porBloque = registrosPorBloque([0, 1, 2], { 10: 5 }, { 10: 1 }, {}, {}, new Map())
    expect([0, 1, 2].map((b) => porBloque.get(b)?.[0].tipoAsistencia)).toEqual([2, 5, 1])
  })

  it("sin bloque de llegada (es opcional) guarda Llegó tarde sin cascada", () => {
    const porBloque = registrosPorBloque([0, 1], { 10: 5 }, {}, {}, {}, new Map())
    expect([0, 1].map((b) => porBloque.get(b)?.[0].tipoAsistencia)).toEqual([5, 5])
  })

  it("quitarla antes de guardar viaja como null", () => {
    const quitada = { justificacion: null, fuente: null, fuenteNombre: null }
    const porBloque = registrosPorBloque([null], { 10: 2 }, {}, {}, {}, new Map(), { 10: quitada })
    expect(porBloque.get(null)?.[0]).toMatchObject({ justificacion: null, fkFuenteJustificacion: null })
  })
})

describe("registrosPorBloque: soporte y justificación son excluyentes", () => {
  it("con justificación no manda el soporte guardado", () => {
    const roster = new Map([[null, [{ fk_tmatricula: 10, fk_soporte_archivo: 55 } as never]]])
    const porBloque = registrosPorBloque([null], { 10: 2 }, {}, {}, {}, roster, { 10: JUSTIFICACION })
    expect(porBloque.get(null)?.[0]).not.toHaveProperty("fkArchivo")
    expect(porBloque.get(null)?.[0]).toMatchObject({ justificacion: "Cita médica" })
  })

  it("sin justificación sigue mandando el soporte", () => {
    const roster = new Map([[null, [{ fk_tmatricula: 10, fk_soporte_archivo: 55 } as never]]])
    const porBloque = registrosPorBloque([null], { 10: 2 }, {}, {}, {}, roster)
    expect(porBloque.get(null)?.[0]).toMatchObject({ fkArchivo: 55 })
  })
})
