import { expect, it } from "vitest"

import { gruposElegibles } from "@/features/coverage/matricula/utils/grupos-elegibles"

const grupos = [{ id: 1 }, { id: 2 }, { id: 3 }]

it("deja solo los grupos con cupo, aunque el id llegue como texto", () => {
  expect(gruposElegibles(grupos, [{ id: "2" }], "")).toEqual([{ id: 2 }])
})

it("conserva el grupo ya elegido aunque esté lleno", () => {
  expect(gruposElegibles(grupos, [{ id: 2 }], "3")).toEqual([{ id: 2 }, { id: 3 }])
})

it("sin el dato de cupos los lista todos", () => {
  expect(gruposElegibles(grupos, undefined, "")).toEqual(grupos)
})
