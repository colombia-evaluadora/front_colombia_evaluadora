import { describe, expect, it } from "vitest"

import { plazosDeValores, validarInclusion, valoresInclusion } from "@/features/gestion-estudiantil/configuracion/utils/inclusion"

const base = { diasAvisoPiar: 20, diasAtencionEscalado: 10, diasHistoriaSinActualizar: 60, diasConfirmarRecepcion: 5 }

describe("validarInclusion", () => {
  it("acepta los predeterminados y ida y vuelta de valores", () => {
    expect(validarInclusion(valoresInclusion(base))).toEqual({})
    expect(plazosDeValores(valoresInclusion(base))).toEqual(base)
  })

  it("rechaza vacío y fuera de rango por campo", () => {
    const e = validarInclusion({ diasAvisoPiar: "61", diasAtencionEscalado: "", diasHistoriaSinActualizar: "9", diasConfirmarRecepcion: "31" })
    expect(Object.keys(e).sort()).toEqual(["diasAtencionEscalado", "diasAvisoPiar", "diasConfirmarRecepcion", "diasHistoriaSinActualizar"])
  })

  it("acepta los bordes", () => {
    expect(validarInclusion({ diasAvisoPiar: "1", diasAtencionEscalado: "30", diasHistoriaSinActualizar: "180", diasConfirmarRecepcion: "1" })).toEqual({})
  })
})
