import { describe, expect, it } from "vitest"

import type { CasoDetalle } from "@/features/gestion-estudiantil/convivencia/api/types"
import { esMasGrave } from "@/features/gestion-estudiantil/convivencia/api/ui-mappings"
import { datosPendientesCaso } from "@/features/gestion-estudiantil/convivencia/utils/datos-pendientes"

const completo = {
  tipo_codigo: "TIPO_II",
  fk_tlv_manifestacion: 1,
  fk_tlv_lugar: 2,
  descripcion: "Hechos",
  tipos_dano: [3],
  fk_tlv_tipo_agresion: 4,
  situacion_repetitiva: false,
} as unknown as CasoDetalle

describe("datosPendientesCaso", () => {
  it("un «No» en situación repetitiva cuenta como respondida", () => {
    expect(datosPendientesCaso(completo)).toEqual([])
  })

  it("en Tipo II y III pide los datos del SIUCE", () => {
    const sinSiuce = { ...completo, tipos_dano: [], fk_tlv_tipo_agresion: null, situacion_repetitiva: null }
    expect(datosPendientesCaso(sinSiuce)).toEqual(["el tipo de daño", "el tipo de agresión", "si la situación es repetitiva"])
    expect(datosPendientesCaso({ ...sinSiuce, tipo_codigo: "TIPO_I" })).toEqual([])
  })
})

describe("esMasGrave", () => {
  it("solo admite subir de tipo", () => {
    expect(esMasGrave("TIPO_III", "TIPO_II")).toBe(true)
    expect(esMasGrave("TIPO_II", "TIPO_II")).toBe(false)
    expect(esMasGrave("TIPO_I", "TIPO_II")).toBe(false)
  })
})
