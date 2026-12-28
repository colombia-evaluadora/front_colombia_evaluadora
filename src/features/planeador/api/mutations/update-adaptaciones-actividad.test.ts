import { describe, expect, it } from "vitest"

import { vinculosPiar } from "@/features/planeador/api/mutations/update-adaptaciones-actividad"

describe("vinculosPiar", () => {
  it("manda la lista completa, desliga con null y no toca las intactas", () => {
    expect(vinculosPiar([{ pk: 1 }, { pk: 2, piarAjusteIds: [] }, { piarAjusteIds: [7, 8] }, { piarAjusteIds: [] }])).toEqual([
      { pk: 2, ajuste: null },
      { indice: 2, ajuste: 7 },
      { indice: 2, ajuste: 8 },
    ])
  })
})
