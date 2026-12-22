// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { DialogoRecordatoriosRemision } from "./dialogos-remision"

const { getRows, putRow } = vi.hoisted(() => ({ getRows: vi.fn(), putRow: vi.fn() }))
vi.mock("@/lib/eval-col-client", () => ({ evalCol: { getRows, putRow } }))
vi.mock("@/features/auth/hooks/use-auth", () => ({ useAuth: () => ({ user: null }) }))

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} })

// `enfocarPrimerError` desplaza hasta el campo y jsdom no lo implementa.
Element.prototype.scrollIntoView = () => {}

const remision = {
  id: 7,
  entidad_nombre: "ICBF",
  fecha_remision: "2026-12-01",
  fecha_esperada: "2026-12-09",
  estado_etiqueta: "Enviada",
  vencida: false,
}
const detalle = (puede: boolean) => ({
  recordatorios: [
    { id: 1, fecha: "2026-12-05", estado: "AVISADO" },
    { id: 2, fecha: "2099-01-10", estado: "PENDIENTE" },
  ],
  banderas: { puede_responder: puede, puede_registrar_gestion: puede, puede_cambiar_recordatorios: puede },
})

let root: Root
const onClose = vi.fn()
const espera = () => act(async () => new Promise((r) => setTimeout(r, 30)))

async function montar(puede = true) {
  getRows.mockResolvedValue([{ datos: detalle(puede) }])
  root = createRoot(document.body.appendChild(document.createElement("div")))
  await act(async () =>
    root.render(
      <QueryClientProvider client={new QueryClient()}>
        <DialogoRecordatoriosRemision remision={remision} onClose={onClose} />
      </QueryClientProvider>,
    ),
  )
  await espera()
}

const boton = (nombre: string) =>
  [...document.querySelectorAll("button")].find((b) => (b.getAttribute("aria-label") ?? b.textContent?.trim()) === nombre)
const pulsar = async (nombre: string) => {
  await act(async () => boton(nombre)!.click())
  await espera()
}

beforeEach(() => {
  for (const f of [getRows, putRow, onClose]) f.mockReset()
})
afterEach(() => {
  act(() => root.unmount())
  document.body.innerHTML = ""
})

describe("DialogoRecordatoriosRemision (§10.4)", () => {
  it("quita los pendientes, conserva los ya avisados y solo guarda si algo cambió", async () => {
    putRow.mockResolvedValue({ recordatorios: 0 })
    await montar()
    expect(document.body.textContent).toContain("Ya avisado")
    expect(boton("Guardar")!.disabled).toBe(true)
    await pulsar("Quitar el recordatorio 1")
    await pulsar("Guardar")
    expect(putRow.mock.calls[0].slice(0, 2)).toEqual(["/gestion-estudiantil/remisiones-externas/7/recordatorios", { FECHAS: [] }])
    expect(onClose).toHaveBeenCalled()
  })

  it("los avisados cuentan para el máximo de cinco y una fecha vacía no se envía", async () => {
    await montar()
    for (let i = 0; i < 3; i++) await pulsar("Agregar recordatorio")
    expect(boton("Agregar recordatorio")!.disabled).toBe(true)
    await pulsar("Guardar")
    expect(document.body.textContent).toContain("Elija la fecha de cada recordatorio")
    expect(putRow).not.toHaveBeenCalled()
  })

  it("sin permiso solo se consultan", async () => {
    await montar(false)
    expect(boton("Agregar recordatorio")!.disabled).toBe(true)
    expect(boton("Quitar el recordatorio 1")).toBeUndefined()
  })
})
