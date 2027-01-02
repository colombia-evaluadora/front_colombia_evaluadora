// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { act, type ComponentProps } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, describe, expect, it, vi } from "vitest"

import { AuditViewTabs } from "@/features/administration/audits/components/audit-view-tabs"
import { navigationKeys } from "@/features/navigation/api/query-keys"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const ubicacion = vi.hoisted(() => ({ pathname: "" }))
vi.mock("@tanstack/react-router", () => ({
  Link: ({ to, ...props }: ComponentProps<"a"> & { to: string }) => <a href={to} {...props} />,
  useLocation: ({ select }: { select: (l: { pathname: string }) => string }) => select(ubicacion),
}))

const SESIONES = "/app/registro-de-actividad/sesiones"
let root: Root

async function pestanas(permisos: string[], pathname = SESIONES) {
  ubicacion.pathname = pathname
  const client = new QueryClient()
  client.setQueryData(
    navigationKeys.permisosMenu,
    permisos.map((codigo) => ({ codigo, puede_ver: true })),
  )
  const contenedor = document.body.appendChild(document.createElement("div"))
  root = createRoot(contenedor)
  await act(async () =>
    root.render(
      <QueryClientProvider client={client}>
        <AuditViewTabs />
      </QueryClientProvider>,
    ),
  )
  return [...contenedor.querySelectorAll<HTMLElement>('[role="tab"]')]
}

const textos = (tabs: HTMLElement[]) => tabs.map((t) => t.textContent)

afterEach(async () => {
  await act(async () => root.unmount())
  document.body.innerHTML = ""
})

describe("AuditViewTabs", () => {
  it("la Bitácora abre en el primer módulo que ve el rol", async () => {
    const tabs = await pestanas(["BITACORA_COBERTURA", "BITACORA_COMUNICACIONES", "BITACORA_DOCUMENTOS"])
    expect(textos(tabs)).toEqual(["Por sesión", "Por tablas", "Bitácora", "Documentos emitidos", "Ingresos"])
    expect(tabs[2].getAttribute("href")).toBe("/app/registro-de-actividad/bitacora/cobertura-educativa")
  })

  it("sin permisos de Bitácora quedan solo las dos primeras", async () => {
    expect(textos(await pestanas([]))).toEqual(["Por sesión", "Por tablas"])
  })

  it("en cualquier módulo la pestaña activa es Bitácora", async () => {
    const tabs = await pestanas(["BITACORA_COBERTURA"], "/app/registro-de-actividad/bitacora/gestion-academica")
    expect(textos(tabs.filter((t) => t.getAttribute("aria-selected") === "true"))).toEqual(["Bitácora"])
  })
})
