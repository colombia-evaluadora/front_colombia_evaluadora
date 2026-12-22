// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { prevencionKeys } from "@/features/gestion-estudiantil/prevencion/api/query-keys"
import type { ReporteConsumoRow } from "@/features/gestion-estudiantil/prevencion/api/types"
import { DialogVincularReporte } from "./dialog-vincular-reporte"

const { abiertos } = vi.hoisted(() => ({ abiertos: vi.fn() }))

vi.mock("@/components/notice/notice-context", () => ({ useNotify: () => ({ notify: vi.fn() }) }))
vi.mock("@/lib/eval-col-client", () => ({
  evalCol: { getRows: (url: string) => (url.includes("/consumo/opciones/abiertos") ? abiertos() : Promise.resolve([])) },
}))
vi.mock("@/features/gestion-estudiantil/commons/api/use-catalogo", () => ({
  codigoDe: () => undefined,
  useCatalogo: (categoria: string) =>
    categoria === "DESTINO_REPORTE_CONSUMO"
      ? [
          { value: "1", codigo: "VINCULAR", label: "Vincular a un acompañamiento existente" },
          { value: "2", codigo: "ABRIR", label: "Abrir un acompañamiento nuevo" },
        ]
      : [],
}))

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} })

const MATRICULA = 7
const reporte = {
  id: 1,
  fk_tmatricula: MATRICULA,
  estudiante_nombre: "Estudiante Uno",
  fecha_conocimiento: "2026-05-14",
  reportado_por: "Docente Uno",
  estado: "RECIBIDO",
  estado_nombre: "Recibido",
  grado_grupo: "8°A",
} as ReporteConsumoRow
const acomp = { id: 30, fecha_conocimiento: "2026-05-12", estado: "ABIERTO", estado_nombre: "Abierto", responsable_nombre: "Orientador Uno" }

let root: Root
let client: QueryClient

async function montar() {
  root = createRoot(document.body.appendChild(document.createElement("div")))
  await act(async () =>
    root.render(
      <QueryClientProvider client={client}>
        <DialogVincularReporte reporte={reporte} onClose={() => {}} />
      </QueryClientProvider>,
    ),
  )
  await act(async () => new Promise((r) => setTimeout(r, 20)))
}

const texto = () => document.body.textContent ?? ""
const radio = (i: number) => document.querySelectorAll<HTMLElement>("[role=radio]")[i]
const marcado = (i: number) => radio(i).getAttribute("aria-checked") === "true"
const inactivo = (i: number) => radio(i).getAttribute("aria-disabled") === "true" || radio(i).hasAttribute("data-disabled")

beforeEach(() => {
  client = new QueryClient({ defaultOptions: { queries: { staleTime: 60_000 } } })
  abiertos.mockReset()
})
afterEach(() => {
  act(() => root.unmount())
  document.body.innerHTML = ""
})

describe("DialogVincularReporte (G.8.CON.7)", () => {
  it("con un acompañamiento abierto ofrece Vincular, elegido de entrada, y se puede volver a él", async () => {
    abiertos.mockResolvedValue([acomp])
    await montar()
    expect(inactivo(0)).toBe(false)
    expect(marcado(0)).toBe(true)
    expect(texto()).toContain("Acompañamiento abierto")
    await act(async () => radio(1).click())
    expect(marcado(1)).toBe(true)
    await act(async () => radio(0).click())
    expect(marcado(0)).toBe(true)
  })

  it("sin abiertos deshabilita Vincular y dice por qué", async () => {
    abiertos.mockResolvedValue([])
    await montar()
    expect(inactivo(0)).toBe(true)
    expect(marcado(1)).toBe(true)
    expect(texto()).toContain("no tiene acompañamientos por consumo en estado Abierto o En seguimiento")
  })

  it("no decide con una lista vacía guardada: vuelve a consultar al abrir", async () => {
    client.setQueryData(prevencionKeys.opciones.acompAbiertos(MATRICULA), [])
    abiertos.mockResolvedValue([acomp])
    await montar()
    expect(abiertos).toHaveBeenCalledTimes(1)
    expect(marcado(0)).toBe(true)
  })

  it("si la consulta falla lo dice y deja reintentar", async () => {
    abiertos.mockRejectedValueOnce(new Error("fallo")).mockResolvedValue([acomp])
    await montar()
    expect(texto()).toContain("No se pudieron consultar los acompañamientos abiertos")
    const reintentar = [...document.querySelectorAll("button")].find((b) => b.textContent?.trim() === "Reintentar")!
    await act(async () => reintentar.click())
    await act(async () => new Promise((r) => setTimeout(r, 20)))
    expect(marcado(0)).toBe(true)
  })
})
