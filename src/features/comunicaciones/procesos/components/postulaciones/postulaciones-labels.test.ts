import { describe, expect, it } from "vitest"

import type { Postulacion } from "@/features/comunicaciones/procesos/api/procesos"
import { iniciales, resumenLista, textoPresentada } from "@/features/comunicaciones/procesos/components/postulaciones/postulaciones-labels"

const p = (x: Partial<Postulacion>): Postulacion => ({
  id: 1, eleccion: 1, usuario: 1, nombre: "Ana Pérez", propuestoPor: null, estado: "PRESENTADA", propuesta: "Propuesta",
  foto: "data:image/png;base64,x", presentadaEn: null, subsanarHasta: null, motivo: null, documentos: [], requisitos: [], ...x,
})

describe("postulaciones-labels", () => {
  it("muestra el límite solo en subsanación", () => {
    expect(textoPresentada(p({ presentadaEn: "2026-03-05T15:00:00Z" }))).toBe("05/03")
    expect(textoPresentada(p({ estado: "SUBSANACION", presentadaEn: "2026-03-05T15:00:00Z", subsanarHasta: "2026-03-10T15:00:00Z" }))).toBe("05/03 · límite 10/03")
    expect(textoPresentada(p({}))).toBe("—")
  })

  it("arma iniciales", () => {
    expect(iniciales("ana maría pérez")).toBe("AM")
  })

  it("resume la lista y bloquea con candidaturas sin resolver", () => {
    const r = resumenLista([
      p({ id: 1, estado: "HABILITADA" }),
      p({ id: 2, estado: "HABILITADA", foto: null }),
      p({ id: 3, estado: "NO_HABILITADA" }),
      p({ id: 4, estado: "RETIRADA" }),
      p({ id: 5, estado: "SUBSANACION" }),
    ])
    expect([r.habilitadas, r.noHabilitadas, r.retiradas]).toEqual([2, 1, 1])
    expect(r.aPublicar.map((x) => x.id)).toEqual([1, 2])
    expect(r.incompletas.map((x) => x.id)).toEqual([2])
    expect(r.sinResolver.map((x) => x.id)).toEqual([5])
  })
})
