// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { afterEach, describe, expect, it, vi } from "vitest"

import type { SancionRow } from "@/features/gestion-estudiantil/configuracion/api/types"
import { AYUDA_DURACION } from "@/features/gestion-estudiantil/configuracion/utils/proceso"
import { DialogSancion } from "./dialog-sancion"

vi.mock("@/components/notice/notice-context", () => ({ useNotify: () => ({ notify: vi.fn() }) }))

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
// jsdom no lo trae y DialogContent lo usa para medir el desborde.
vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} })

const efectos = [{ fk_tlv: 2, codigo: "NINGUNO", nombre: "Ninguno", exige_duracion: false }]
let root: Root

function montar(sancion: SancionRow | null = null) {
  const contenedor = document.body.appendChild(document.createElement("div"))
  root = createRoot(contenedor)
  act(() =>
    root.render(
      <QueryClientProvider client={new QueryClient()}>
        <DialogSancion
          establecimiento={1}
          sancion={sancion}
          instancias={[{ value: "1", label: "Rector" }]}
          efectos={efectos}
          onClose={() => {}}
        />
      </QueryClientProvider>,
    ),
  )
}

const texto = () => document.body.textContent ?? ""
const interruptor = () => document.querySelector<HTMLElement>("[role=switch]")!
const boton = (nombre: string) => [...document.querySelectorAll("button")].find((b) => b.textContent?.trim() === nombre)
const clic = (el: HTMLElement) => act(async () => el.click())

afterEach(() => {
  act(() => root.unmount())
  document.body.innerHTML = ""
})

describe("DialogSancion (G.10.PRD.SAN.3)", () => {
  it("con Tiene duración avisa que las fechas se piden en la decisión y no las pide aquí", async () => {
    montar()
    expect(texto()).not.toContain(AYUDA_DURACION)
    await clic(interruptor())
    expect(texto()).toContain(AYUDA_DURACION)
    expect([...document.querySelectorAll("label")].some((l) => /^Fecha de/.test(l.textContent ?? ""))).toBe(false)
    await clic(interruptor())
    expect(texto()).not.toContain(AYUDA_DURACION)
  })

  it("Guardar va deshabilitado sin cambios y Cancelar deshace", async () => {
    montar()
    expect(boton("Guardar")!.disabled).toBe(true)
    expect(boton("Cerrar")).toBeDefined()
    await clic(interruptor())
    expect(boton("Guardar")!.disabled).toBe(false)
    await clic(boton("Cancelar")!)
    expect(interruptor().getAttribute("aria-checked")).toBe("false")
    expect(boton("Guardar")!.disabled).toBe(true)
  })
})
