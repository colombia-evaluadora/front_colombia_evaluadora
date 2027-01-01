import { expect, it } from "vitest"

import { sinTarjetasDePigse } from "@/features/inicio/lib/tarjetas-de-pigse"

it("quita las tarjetas de cupos que la entidad territorial atiende en PIGSE", () => {
  const tarjetas = ["CO_PROYECCIONES_CUPO", "CO_SOLICITUDES_RETIRO", "CO_DEMANDA_NO_ATENDIDA", "CO_MATRICULA"].map((codigo) => ({ codigo }))
  expect(sinTarjetasDePigse(tarjetas)).toEqual([{ codigo: "CO_MATRICULA" }])
})
