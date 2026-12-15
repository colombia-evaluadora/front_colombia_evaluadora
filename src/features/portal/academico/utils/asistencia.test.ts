import { describe, expect, it } from "vitest"

import type { RegistroAsistenciaFila } from "@/features/portal/academico/api/types"
import {
  opcionesAusencia,
  resumirAsistencia,
  textoJustificadas,
  validarAviso,
} from "@/features/portal/academico/utils/asistencia"

const fila = (p: Partial<RegistroAsistenciaFila>): RegistroAsistenciaFila => ({
  fecha: "2027-05-06",
  asignaturaId: 1,
  asignatura: "Matemáticas",
  registro: "FALLA",
  justificada: false,
  avisoId: null,
  avisoEstado: null,
  avisoMotivo: null,
  ...p,
})

const PROTOTIPO = [
  fila({ fecha: "2027-05-11", asignatura: "Inglés", registro: "RETRASO" }),
  fila({ justificada: true }),
  fila({ asignatura: "Lenguaje" }),
  fila({ fecha: "2027-04-28" }),
  fila({ fecha: "2027-04-22", asignatura: "Inglés" }),
  fila({ fecha: "2027-04-19", registro: "RETRASO" }),
]

describe("resumirAsistencia", () => {
  it("cuenta las tarjetas del prototipo", () => {
    const r = resumirAsistencia(PROTOTIPO)
    expect([r.fallas, r.fallasJustificadas, r.retrasos, r.retrasosJustificados]).toEqual([4, 1, 2, 0])
    expect(r.asignaturasConFallas).toBe(3)
  })

  it("agrupa por asignatura con las fallas arriba", () => {
    const [primera, ...resto] = resumirAsistencia(PROTOTIPO).porAsignatura
    expect(primera).toEqual({ asignatura: "Matemáticas", fallas: 2, justificadas: 1, retrasos: 1 })
    expect(resto.map((a) => a.asignatura)).toEqual(["Inglés", "Lenguaje"])
  })

  it("la asistencia diaria no genera filas por asignatura", () => {
    const r = resumirAsistencia([fila({ asignatura: null, asignaturaId: null })])
    expect(r.fallas).toBe(1)
    expect(r.porAsignatura).toEqual([])
    expect(r.asignaturasConFallas).toBe(0)
  })
})

describe("textoJustificadas", () => {
  it.each([
    [0, "f", "Ninguna justificada"],
    [0, "m", "Ninguno justificado"],
    [1, "f", "1 justificada"],
    [3, "m", "3 justificados"],
  ] as const)("%s %s", (n, g, esperado) => expect(textoJustificadas(n, g)).toBe(esperado))
})

describe("opcionesAusencia", () => {
  it("rotula fecha, asignatura y registro", () => {
    expect(
      opcionesAusencia([
        { fecha: "2027-04-22", asignaturaId: 3, asignatura: "Inglés", fechaLimite: "2027-04-29" },
        { fecha: "2027-04-23", asignaturaId: null, asignatura: null, fechaLimite: null },
      ]),
    ).toEqual([
      { value: "2027-04-22|3", label: "22/04/2027 · Inglés · Falla" },
      { value: "2027-04-23|", label: "23/04/2027 · Asistencia diaria · Falla" },
    ])
  })
})

describe("validarAviso", () => {
  const archivo = (tipo: string, bytes = 10) => new File([new Uint8Array(bytes)], "x", { type: tipo })
  const base = { ausencia: "2027-04-22|3", explicacion: "", excusa: null }

  it("pide explicación o excusa", () => {
    expect(validarAviso(base).explicacion).toBe("Escriba una explicación o cargue una excusa.")
  })
  it("basta la excusa", () => {
    expect(validarAviso({ ...base, excusa: archivo("application/pdf") })).toEqual({})
  })
  it("explicación de 5 a 200", () => {
    expect(validarAviso({ ...base, explicacion: "abc" }).explicacion).toMatch(/al menos 5/)
    expect(validarAviso({ ...base, explicacion: "Cita médica" })).toEqual({})
    expect(validarAviso({ ...base, explicacion: "x".repeat(201) }).explicacion).toMatch(/hasta 200/)
  })
  it("exige la ausencia", () => {
    expect(validarAviso({ ...base, ausencia: "", explicacion: "Cita médica" }).ausencia).toBeDefined()
  })
  it("valida tipo y tamaño de la excusa", () => {
    expect(validarAviso({ ...base, excusa: archivo("text/plain") }).excusa).toMatch(/PDF, JPG o PNG/)
    expect(validarAviso({ ...base, excusa: archivo("image/png", 11 * 1024 * 1024) }).excusa).toMatch(/10 MB/)
  })
})
