// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { afterEach, describe, expect, it, vi } from "vitest"

import type { AccesoConfiguracion } from "@/features/gestion-estudiantil/configuracion/api/types"
import { ProcesoTab } from "./proceso-tab"

const DESCRIPCION = "Afecta levemente la convivencia."

vi.mock("@/components/notice/notice-context", () => ({ useNotify: () => ({ notify: vi.fn() }) }))
vi.mock("@/features/gestion-estudiantil/configuracion/components/encabezado-configuracion", () => ({ EncabezadoConfiguracion: () => null }))
vi.mock("@/features/gestion-estudiantil/configuracion/components/proceso-disciplinario/bloque-plazos", () => ({ BloquePlazos: () => null }))
vi.mock("@/features/gestion-estudiantil/configuracion/components/proceso-disciplinario/search-sanciones", () => ({ SearchSanciones: () => null }))
vi.mock("@/features/establishment/academic-period/api/query/fetch-select-category", () => ({
  selectCategoryQueryOptions: () => ({ queryKey: ["instancias"], queryFn: () => [] }),
}))
vi.mock("@/features/gestion-estudiantil/configuracion/api/query/use-proceso-query", () => {
  const q = (data: unknown) => ({ data, isPending: false, isError: false, error: null, refetch: () => {} })
  const clasificaciones = [{ id: 1, nombre: "Leve", descripcion: "Afecta levemente la convivencia.", habilitado: true, en_uso: false }]
  return {
    useClasificacionesQuery: () => q(clasificaciones),
    useEfectosSancionQuery: () => q([]),
    useSancionesQuery: () => q({ rows: [], pageCount: 1, totalCount: 0 }),
  }
})

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
// jsdom no lo trae y DataTable lo usa para medir.
vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} })
vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }))

const acceso = { puede_ver: true, puede_crear: true, puede_editar: true, puede_eliminar: true } as AccesoConfiguracion
let root: Root

function montar() {
  root = createRoot(document.body.appendChild(document.createElement("div")))
  return act(async () =>
    root.render(
      <QueryClientProvider client={new QueryClient()}>
        <ProcesoTab tabs={null} establecimiento={1} acceso={acceso} />
      </QueryClientProvider>,
    ),
  )
}

const seccion = () => document.querySelector<HTMLElement>("[aria-labelledby=clasificaciones-titulo]")!
const clic = (el: HTMLElement) => act(async () => el.click())
async function alternarDescripcion() {
  await clic(seccion().querySelector<HTMLElement>("[aria-label='Columnas visibles']")!)
  await clic([...document.querySelectorAll<HTMLElement>("[role=menuitemcheckbox]")].find((e) => e.textContent === "Descripción")!)
}

afterEach(() => {
  act(() => root.unmount())
  document.body.innerHTML = ""
  localStorage.clear()
})

describe("Clasificación de faltas (QA-150)", () => {
  it("una columna oculta, también de una visita anterior, se recupera con su contenido", async () => {
    localStorage.setItem("configuracion-clasificaciones-column-visibility", JSON.stringify({ descripcion: false }))
    await montar()
    expect(seccion().textContent).toContain("Leve")
    expect(seccion().textContent).not.toContain(DESCRIPCION)
    await alternarDescripcion()
    expect(seccion().textContent).toContain(DESCRIPCION)
  })
})
