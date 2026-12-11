import { describe, expect, it } from "vitest"

import { reglaPadron, vinculoPadron } from "@/features/comunicaciones/procesos/components/padron/padron-labels"

const base = { usuario: 1, nombre: "Ana", vinculo: "ESTUDIANTES", condicion: "HABILITADA", motivo: null }

describe("reglaPadron", () => {
  it("sin motivo es Elegible", () => expect(reglaPadron(base)).toBe("Elegible"))
  it("habilitada con motivo es Inclusión excepcional", () =>
    expect(reglaPadron({ ...base, motivo: "Traslado" })).toBe("Inclusión excepcional"))
  it("excluida muestra el motivo", () =>
    expect(reglaPadron({ ...base, condicion: "EXCLUIDA", motivo: "Es revisor" })).toBe("Excluida · Es revisor"))
})

describe("vinculoPadron", () => {
  it("traduce la población", () => expect(vinculoPadron("ACUDIENTES")).toBe("Acudiente"))
  it("deja lo desconocido", () => expect(vinculoPadron("OTRO")).toBe("OTRO"))
})
