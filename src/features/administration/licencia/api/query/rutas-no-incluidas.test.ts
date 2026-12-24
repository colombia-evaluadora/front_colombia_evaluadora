import { QueryClient } from "@tanstack/react-query"
import { beforeEach, describe, expect, it, vi } from "vitest"

const getRows = vi.hoisted(() => vi.fn())
vi.mock("@/lib/eval-col-client", () => ({ evalCol: { getRows } }))

import { esVistaNoIncluida } from "@/features/administration/licencia/api/query/rutas-no-incluidas"

const cliente = () => new QueryClient({ defaultOptions: { queries: { retry: false } } })

describe("esVistaNoIncluida", () => {
  beforeEach(() => {
    getRows.mockReset()
  })

  it("reconoce la vista, sus hijas y las que cuelgan de otra dirección", async () => {
    getRows.mockResolvedValue([{ path: "/app/establecimiento-educativo/general" }])
    const c = cliente()
    expect(await esVistaNoIncluida(c, "/app/establecimiento-educativo/general/4")).toBe(true)
    expect(await esVistaNoIncluida(c, "/app/establecimiento-educativo/agregar")).toBe(true)
    expect(await esVistaNoIncluida(c, "/app/cobertura/matricula")).toBe(false)
    expect(getRows).toHaveBeenCalledTimes(1)
  })

  it("si la consulta falla, no afirma que falte en la licencia", async () => {
    getRows.mockRejectedValue(new Error("sin red"))
    expect(await esVistaNoIncluida(cliente(), "/app/establecimiento-educativo/general")).toBe(false)
  })
})
