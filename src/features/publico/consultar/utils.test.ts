import { subtituloDe } from "@/features/publico/consultar/ui-mappings"
import { describe, expect, it } from "vitest"

import type { PeriodoOpcionCupo } from "@/features/coverage/inscripcion-reservas/api/query/use-inscripciones-query"
import type { InscripcionConsulta } from "@/features/publico/consultar/datos-demo"
import { opcionesEditables, opcionesParaAmpliar } from "@/features/publico/consultar/utils"

const insc: InscripcionConsulta = {
  numero: "0211",
  documento: "1",
  aspirante: "Tomás Peña Arias",
  grado: "Sexto",
  grupoAdmision: "2028 · Anual",
  autorizaciones: [],
  estado: "INSCRITA",
  opciones: [
    { id: 2, numero: 2, periodoId: 20, gradoId: 200, establecimiento: "IE Norte", sede: "Sede 2", jornada: "Tarde", sorteo: null, posicion: null, estado: "PENDIENTE" },
    { id: 1, numero: 1, periodoId: 10, gradoId: 100, establecimiento: "IE Central", sede: "Sede principal", jornada: "Mañana", sorteo: null, posicion: null, estado: "PENDIENTE" },
    { id: 3, numero: 3, periodoId: 30, gradoId: 300, establecimiento: "IE Sur", sede: "Sede 1", jornada: "Mañana", sorteo: null, posicion: null, estado: "DESCARTADA" },
  ],
}

const periodo = (periodoId: number, grupoAdmision: string, grados: string[]): PeriodoOpcionCupo => ({
  periodoId,
  establecimientoId: periodoId,
  establecimiento: `IE ${periodoId}`,
  sede: "Sede principal",
  jornada: "Mañana",
  grupoAdmisionId: 1,
  grupoAdmision,
  grados: grados.map((nombre, i) => ({ id: periodoId * 10 + i, nombre })),
})

describe("opcionesEditables", () => {
  it("deja las vigentes en su orden de preferencia, sin Descartadas", () => {
    expect(opcionesEditables(insc).map((o) => o.id)).toEqual([1, 2])
  })
})

describe("opcionesParaAmpliar (U.3.EST.1a)", () => {
  it("ofrece los períodos del mismo grupo con el grado, que no sean ya opción", () => {
    const opciones = opcionesParaAmpliar(
      [
        periodo(10, "2028 · Anual", ["Sexto"]), // ya es opción
        periodo(30, "2028 · Anual", ["Sexto"]), // la Descartada se puede volver a pedir
        periodo(40, "2028 · Anual", ["Quinto"]), // no ofrece el grado
        periodo(50, "2029 · Anual", ["Sexto"]), // otro grupo de admisión
        periodo(60, "2028 · Anual", ["Quinto", "Sexto"]),
      ],
      insc,
    )
    expect(opciones).toEqual([
      { periodoId: 30, gradoId: 300, etiqueta: "IE 30 · Sede principal · Mañana" },
      { periodoId: 60, gradoId: 601, etiqueta: "IE 60 · Sede principal · Mañana" },
    ])
  })
})

describe("subtituloDe", () => {
  it("pide confirmar la ubicación directa solo mientras falte el acuse (U.3.UBI.3)", () => {
    expect(subtituloDe({ estado: "UBICADO", ubicacionPorAcusar: true })).toContain("confirme que recibió")
    expect(subtituloDe({ estado: "UBICADO", ubicacionPorAcusar: false })).not.toContain("confirme")
  })
})
