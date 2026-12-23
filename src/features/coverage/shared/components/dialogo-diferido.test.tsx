// @vitest-environment jsdom
import { act } from "react"
import { createRoot } from "react-dom/client"
import { expect, it } from "vitest"

import { dialogoDiferido } from "@/features/coverage/shared/components/dialogo-diferido"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

it("mientras baja el diálogo la fila sigue visible, y luego recibe sus props", async () => {
  let resolver: (m: { Dialogo: (p: { nombre: string }) => React.ReactNode }) => void = () => {}
  const Dialogo = dialogoDiferido(
    () => new Promise<{ Dialogo: (p: { nombre: string }) => React.ReactNode }>((r) => (resolver = r)),
    "Dialogo",
  )
  const nodo = document.createElement("div")
  const raiz = createRoot(nodo)
  await act(async () => raiz.render(<div>fila <Dialogo nombre="Laura" /></div>))
  expect(nodo.textContent).toBe("fila ")

  await act(async () => resolver({ Dialogo: ({ nombre }) => <b>Hola {nombre}</b> }))
  expect(nodo.textContent).toBe("fila Hola Laura")
  await act(async () => raiz.unmount())
})
