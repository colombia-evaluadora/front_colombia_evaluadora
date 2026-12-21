import { describe, expect, it, vi } from "vitest"

import {
  ACCIONES_SALUD_MENTAL,
  accionesSenal,
} from "@/features/gestion-estudiantil/prevencion/components/salud-mental/acciones-senal"

type Banderas = Parameters<typeof accionesSenal>[0]

const banderas = (valorar: boolean, atender: boolean, cerrar: boolean): Banderas => ({
  puede_valorar: valorar,
  puede_atender: atender,
  puede_cerrar: cerrar,
})

const acciones = (f: Banderas) => accionesSenal(f, "Acciones", vi.fn()).acciones
const habilitadas = (f: Banderas) => acciones(f).filter((a) => !a.disabled).map((a) => a.id)

// Banderas que entrega el backend (V655) según el estado de la señal y quién la ve.
const POR_VALORAR = banderas(true, false, false)
const VALORADA = banderas(true, true, true)
const REMITIDA = banderas(false, true, true)
const SOLO_CONSULTA = banderas(false, false, false)

describe("accionesSenal", () => {
  it("Por valorar: solo Valorar está habilitada y no hay Ver señal", () => {
    expect(acciones(POR_VALORAR).map((a) => a.id)).toEqual(["valorar", "atencion", "cerrar"])
    expect(habilitadas(POR_VALORAR)).toEqual(["valorar"])
  })

  it("Valorada o En atención: habilita las tres acciones del prototipo", () => {
    expect(habilitadas(VALORADA)).toEqual(["valorar", "atencion", "cerrar"])
  })

  it("Remitida: sin Valorar, aparece Ver señal", () => {
    expect(habilitadas(REMITIDA)).toEqual(["ver", "atencion", "cerrar"])
  })

  it("Cerrada o rol de consulta: solo Ver señal", () => {
    expect(habilitadas(SOLO_CONSULTA)).toEqual(["ver"])
  })

  it("nunca supera el ancho reservado en la columna", () => {
    for (const f of [POR_VALORAR, VALORADA, REMITIDA, SOLO_CONSULTA]) {
      expect(acciones(f).length).toBeLessThanOrEqual(ACCIONES_SALUD_MENTAL)
    }
  })
})
