// @vitest-environment jsdom
import { act, useEffect } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, expect, it, vi } from "vitest"

import { NoticeOutlet, NoticeProvider, useNotify, useRetirarAviso } from "@/components/notice/notice-context"
import { avisar, avisarErrorGeneral } from "@/lib/avisar"

const { error } = vi.hoisted(() => ({ error: vi.fn() }))
vi.mock("sonner", () => ({ toast: { error } }))

let raiz: Root
let notificar: ReturnType<typeof useNotify>["notify"]

function Pantalla() {
  const { notify } = useNotify()
  useEffect(() => {
    notificar = notify
  }, [notify])
  return null
}

const aviso = (dentroDe: ParentNode | null = document) => dentroDe?.querySelector('[role="status"]')?.textContent ?? null
const pintar = (barra: boolean) =>
  act(async () =>
    raiz.render(
      <NoticeProvider raiz>
        <div id="general">
          <NoticeOutlet />
        </div>
        <div id="barra">{barra && <NoticeOutlet prioritario />}</div>
        <Pantalla />
      </NoticeProvider>,
    ),
  )

function abrirModal() {
  const modal = document.createElement("div")
  modal.dataset.slot = "dialog-content"
  modal.setAttribute("data-open", "")
  modal.innerHTML = '<div data-slot="dialog-header">Título</div><form></form>'
  document.body.append(modal)
  return modal
}

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  const el = document.createElement("div")
  document.body.append(el)
  raiz = createRoot(el)
})

afterEach(async () => {
  await act(async () => raiz.unmount())
  document.body.replaceChildren()
  error.mockClear()
})

it("sale en la barra de la pantalla y, si no tiene, en el aviso general", async () => {
  await pintar(true)
  await act(async () => notificar("Cliente creado."))
  expect(aviso(document.querySelector("#barra"))).toBe("Cliente creado.")
  expect(aviso(document.querySelector("#general"))).toBeNull()
  await pintar(false)
  expect(aviso(document.querySelector("#general"))).toBe("Cliente creado.")
})

function Adentro() {
  useRetirarAviso(["Su sesión se cerró."])
  return null
}

it("al entrar se quita el aviso de la sesión cerrada, y ningún otro", async () => {
  const entrar = (adentro: boolean) =>
    act(async () =>
      raiz.render(
        <NoticeProvider raiz>
          <NoticeOutlet />
          <Pantalla />
          {adentro && <Adentro />}
        </NoticeProvider>,
      ),
    )
  await entrar(false)
  await act(async () => notificar("Su sesión se cerró."))
  await entrar(true)
  expect(aviso()).toBeNull()
  await act(async () => notificar("Su sesión se cerró."))
  expect(aviso()).toBe("Su sesión se cerró.")
  await entrar(false)
  await act(async () => notificar("Contraseña cambiada."))
  await entrar(true)
  expect(aviso()).toBe("Contraseña cambiada.")
})

it("una pantalla con provider propio y sin barra avisa en el general", async () => {
  await act(async () =>
    raiz.render(
      <NoticeProvider raiz>
        <div id="general">
          <NoticeOutlet />
        </div>
        <NoticeProvider>
          <Pantalla />
        </NoticeProvider>
      </NoticeProvider>,
    ),
  )
  await act(async () => notificar("Fecha guardada."))
  expect(aviso(document.querySelector("#general"))).toBe("Fecha guardada.")
})

it("con un modal abierto va dentro, bajo el título, y pasa a la pantalla al cerrarlo", async () => {
  await pintar(false)
  const modal = abrirModal()
  await act(async () => avisar("Ya existe.", { variant: "error" }))
  expect(modal.children[1].textContent).toBe("Ya existe.")
  expect(aviso(document.querySelector("#general"))).toBeNull()
  await act(async () => modal.removeAttribute("data-open"))
  expect(aviso(document.querySelector("#general"))).toBe("Ya existe.")
})

it("un error general no repite el que la pantalla ya muestra", async () => {
  vi.useFakeTimers()
  await pintar(false)
  const propio = document.createElement("p")
  propio.textContent = "El código ya existe."
  document.body.append(propio)
  await act(async () => {
    avisarErrorGeneral("El código ya existe.")
    vi.advanceTimersByTime(200)
  })
  expect(aviso()).toBeNull()
  await act(async () => {
    avisarErrorGeneral("No se pudo guardar.")
    vi.advanceTimersByTime(200)
  })
  expect(aviso()).toBe("No se pudo guardar.")
  vi.useRealTimers()
})

it("sin ningún sitio donde pintarlo cae al toast", async () => {
  await act(async () => raiz.render(<NoticeProvider raiz>{null}</NoticeProvider>))
  await act(async () => avisar("Sin conexión.", { variant: "error" }))
  expect(error).toHaveBeenCalledOnce()
})
