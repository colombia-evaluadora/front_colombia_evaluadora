import { describe, expect, it } from "vitest"

import type { ReporteConversacion } from "@/features/comunicaciones/chat/api/use-moderacion"
import { lineaReporte, reportesEnBandeja } from "./reportes-bandeja"

const base: ReporteConversacion = {
  id: 1,
  conversacionId: 10,
  conversacion: "Reclamo por una calificación",
  reportanteId: 5,
  reportante: "Javier Ramírez",
  motivo: "Tono inapropiado",
  estado: "PENDIENTE",
  fecha: "2026-12-01T08:00:00",
}

describe("reportesEnBandeja", () => {
  it("quita las eliminadas de la bandeja y ordena por actividad reciente", () => {
    const a = { ...base, id: 1, ultimoMensajeEn: "2026-12-01T09:15:00" }
    const b = { ...base, id: 2, ultimoMensajeEn: "2026-12-01T10:00:00" }
    const oculta = { ...base, id: 3, ultimoMensajeEn: "2026-12-01T11:00:00", oculto: true }
    expect(reportesEnBandeja([a, oculta, b]).map((r) => r.id)).toEqual([2, 1])
  })

  it("sin mensajes usa la fecha del reporte", () => {
    const viejo = { ...base, id: 1, fecha: "2026-11-01T08:00:00" }
    const nuevo = { ...base, id: 2, fecha: "2026-12-01T08:00:00" }
    expect(reportesEnBandeja([viejo, nuevo]).map((r) => r.id)).toEqual([2, 1])
  })
})

describe("lineaReporte", () => {
  const ahora = new Date("2026-12-01T12:00:00")

  it("autor abreviado y hora del último mensaje", () => {
    const r = { ...base, ultimoMensajeAutor: "Pedro Gil", ultimoMensajeEn: "2026-11-30T09:15:00" }
    expect(lineaReporte(r, ahora)).toBe("P. Gil · Ayer")
  })

  it("sin mensajes muestra quién la reportó", () => {
    expect(lineaReporte({ ...base, fecha: "2026-11-30T08:00:00" }, ahora)).toBe("Reportada por J. Ramírez · Ayer")
  })
})
