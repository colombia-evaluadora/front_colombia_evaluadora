// @vitest-environment jsdom
"use no memo"

import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { getCoreRowModel,useReactTable, type ColumnDef } from "@tanstack/react-table"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { DataTable } from "./data-table"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

interface Fila {
  id: string
  texto: string
}

const DATOS: Fila[] = [{ id: "1", texto: "x".repeat(960) }]
const COLUMNAS: ColumnDef<Fila>[] = [{ accessorKey: "texto", header: "Texto" }]
const ANCHO_TEXTO = 7380

let ancho = 1280
const avisosDeMedia = new Set<() => void>()
const observadores = new Set<ObservadorFalso>()

/** jsdom no calcula el layout: solo avisa por los elementos observados que siguen en el documento. */
class ObservadorFalso {
  elementos = new Set<Element>()
  private readonly avisar: () => void
  constructor(avisar: () => void) {
    this.avisar = avisar
    observadores.add(this)
  }
  observe(el: Element) {
    this.elementos.add(el)
  }
  unobserve(el: Element) {
    this.elementos.delete(el)
  }
  disconnect() {
    this.elementos.clear()
    observadores.delete(this)
  }
  emitir() {
    if (this.elementos.size > 0) this.avisar()
  }
}

function Tabla() {
  const table = useReactTable({ data: DATOS, columns: COLUMNAS, getCoreRowModel: getCoreRowModel() })
  return <DataTable table={table} isPending={false} isError={false} onRetry={() => {}} />
}

let contenedor: HTMLDivElement
let root: Root

function cambiarAncho(nuevo: number) {
  ancho = nuevo
  vi.stubGlobal("innerWidth", nuevo)
  act(() => avisosDeMedia.forEach((avisar) => avisar()))
  act(() => [...observadores].forEach((o) => o.emitir()))
}

const tabla = () => contenedor.querySelector("table")
const enUnaLinea = () => tabla()!.className.includes("[&_td]:whitespace-nowrap")

beforeEach(() => {
  ancho = 1280
  vi.stubGlobal("innerWidth", ancho)
  vi.stubGlobal("ResizeObserver", ObservadorFalso)
  vi.stubGlobal("matchMedia", () => ({
    addEventListener: (_: string, avisar: () => void) => avisosDeMedia.add(avisar),
    removeEventListener: (_: string, avisar: () => void) => avisosDeMedia.delete(avisar),
  }))
  vi.spyOn(Element.prototype, "clientWidth", "get").mockImplementation(function (this: Element) {
    return this.isConnected ? ancho : 0
  })
  // En una línea la tabla mide lo que el texto; al partir, cabe en el contenedor.
  vi.spyOn(Element.prototype, "scrollWidth", "get").mockImplementation(function (this: Element) {
    return this.className.includes("[&_td]:whitespace-nowrap") ? ANCHO_TEXTO : ancho
  })
  contenedor = document.createElement("div")
  document.body.appendChild(contenedor)
  root = createRoot(contenedor)
  act(() =>
    root.render(
      <QueryClientProvider client={new QueryClient()}>
        <Tabla />
      </QueryClientProvider>,
    ),
  )
  act(() => [...observadores].forEach((o) => o.emitir()))
})

afterEach(() => {
  act(() => root.unmount())
  contenedor.remove()
  observadores.clear()
  avisosDeMedia.clear()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe("DataTable: ajuste al contenido", () => {
  it("parte los textos que no caben al cargar", () => {
    expect(enUnaLinea()).toBe(false)
  })

  it("vuelve a ajustarse al pasar de tarjetas a tabla", () => {
    cambiarAncho(390)
    expect(tabla()).toBeNull()
    expect(contenedor.querySelector("[data-slot=tarjetas-tabla]")).not.toBeNull()

    cambiarAncho(1280)
    expect(enUnaLinea()).toBe(false)
  })

  it("sigue respondiendo al ancho después de volver de las tarjetas", () => {
    cambiarAncho(390)
    cambiarAncho(1280)
    cambiarAncho(8000)
    expect(enUnaLinea()).toBe(true)
    cambiarAncho(1000)
    expect(enUnaLinea()).toBe(false)
  })
})
