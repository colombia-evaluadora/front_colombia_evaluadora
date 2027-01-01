import { expect, it, vi } from "vitest"

import { fetchRoles } from "@/features/administration/roles-menus/api/query/use-roles-query"

vi.mock("@/lib/eval-col-client", () => ({
  evalCol: {
    getRows: async () => [
      { id: 1, name: "Administrador" },
      { id: 18, name: "Supervisor territorial" },
      { id: 19, name: "Administrador territorial" },
      { id: 7, name: "Administrador del establecimiento" },
    ],
  },
}))

it("los roles que se administran en PIGSE no salen en la lista", async () => {
  expect((await fetchRoles()).map((rol) => rol.name)).toEqual(["Administrador", "Administrador del establecimiento"])
})
