import { describe, expect, it } from "vitest"

import type { Prematricula, ReservaPrematricula } from "@/features/portal/prematricula/api/types"
import { modoPrematricula } from "@/features/portal/prematricula/utils/modo"

const reserva = (r: Partial<ReservaPrematricula> = {}): ReservaPrematricula => ({
  id: 5,
  establecimiento: "IE Central",
  decision: "CONTINUA",
  motivoRetiroId: null,
  motivoRetiro: "",
  grado: "Séptimo",
  sede: "IE Central",
  jornada: "Mañana",
  estado: "RESERVADA",
  estadoNombre: "Reservada",
  confirmadaAcudiente: false,
  confirmadaAt: null,
  motivoLiberacion: null,
  motivoLiberacionNombre: "",
  fechaLiberacion: null,
  traslado: null,
  ...r,
})

const p = (cambios: Partial<Prematricula> = {}): Prematricula => ({
  matriculaId: 1,
  estudiante: "Ana Sofía Pérez Gómez",
  establecimientoId: 10,
  gradoActual: "Sexto",
  grupoActual: "6°A",
  jornadaActual: "Mañana",
  gradoSiguiente: "Séptimo",
  noRenovacion: false,
  enLinea: true,
  plazo: "2027-11-30",
  plazoVencido: false,
  reserva: null,
  ...cambios,
})

describe("modoPrematricula", () => {
  it("sin reserva: el formulario", () => {
    expect(modoPrematricula(p(), false)).toBe("formulario")
  })

  it("la de Reservar cupos sin confirmar: el formulario (W.5.PRE.1a)", () => {
    expect(modoPrematricula(p({ reserva: reserva() }), false)).toBe("formulario")
  })

  it("confirmada: la vista; con Cambiar, el formulario (W.5.PRE.2)", () => {
    const confirmada = p({ reserva: reserva({ confirmadaAcudiente: true }) })
    expect(modoPrematricula(confirmada, false)).toBe("vista")
    expect(modoPrematricula(confirmada, true)).toBe("formulario")
  })

  it("traslado pendiente: la vista (W.5.TRA.1)", () => {
    const r = reserva({ traslado: { estado: "PENDIENTE" } as ReservaPrematricula["traslado"] })
    expect(modoPrematricula(p({ reserva: r }), false)).toBe("vista")
  })

  it("cancelada por la familia: el formulario para volver a prematricular", () => {
    const r = reserva({ estado: "LIBERADA", motivoLiberacion: "FAMILIA_DESISTE" })
    expect(modoPrematricula(p({ reserva: r }), false)).toBe("formulario")
  })

  it("pasado el plazo: solo lectura, aunque pida Cambiar", () => {
    const vencida = { plazoVencido: true }
    expect(
      modoPrematricula(p({ ...vencida, reserva: reserva({ confirmadaAcudiente: true }) }), true),
    ).toBe("vista")
    expect(modoPrematricula(p(vencida), false)).toBe("vencida")
  })

  it("sin la prematrícula en línea habilitada no hay formulario", () => {
    expect(modoPrematricula(p({ enLinea: false }), false)).toBe("sinHabilitar")
  })
})
