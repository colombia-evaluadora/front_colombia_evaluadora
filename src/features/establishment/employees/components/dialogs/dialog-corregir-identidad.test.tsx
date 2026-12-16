// @vitest-environment jsdom
import { act } from "react"
import { createRoot } from "react-dom/client"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { afterEach, describe, expect, it, vi } from "vitest"

import type { FuncionarioFicha } from "@/features/establishment/employees/api/types/funcionario"
import { DialogCorregirIdentidad } from "./dialog-corregir-identidad"

vi.mock("@/features/establishment/employees/api/query/use-catalogs", () => ({
  useCatalogQuery: () => ({ data: [] }),
}))

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
// jsdom no trae ResizeObserver y los campos del diálogo abierto lo usan.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
}

const ficha = {
  id: 14,
  documentTypeId: 1,
  documentTypeCode: "CC",
  identification: "1000000014",
  firstName: "Nora",
  middleName: "",
  lastName: "Nueva",
  secondLastName: "",
  birthDate: "1990-01-01",
} as FuncionarioFicha

let contenedor: HTMLDivElement

afterEach(() => contenedor.remove())

describe("DialogCorregirIdentidad", () => {
  it.each([
    ["cerrado (al recargar Modificar)", false],
    ["abierto", true],
  ])("%s se monta sin tumbar la página", (_, open) => {
    contenedor = document.createElement("div")
    document.body.appendChild(contenedor)
    const root = createRoot(contenedor)
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })

    expect(() =>
      act(() => {
        root.render(
          <QueryClientProvider client={queryClient}>
            <DialogCorregirIdentidad
              open={open}
              onOpenChange={() => {}}
              ficha={ficha}
              establishmentId={3}
              onCorrected={() => {}}
            />
          </QueryClientProvider>,
        )
      }),
    ).not.toThrow()

    act(() => root.unmount())
  })
})
