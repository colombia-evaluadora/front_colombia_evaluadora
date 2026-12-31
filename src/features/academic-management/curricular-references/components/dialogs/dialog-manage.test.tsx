// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { ManageCurricularReferenceDialog } from "./dialog-manage"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const orden: string[] = []
const navigate = vi.fn(() => {
  orden.push("navegar")
})
const onOpenChange = vi.fn((open: boolean) => {
  if (!open) orden.push("cerrar")
})
const update = vi.fn()

const referencia = {
  id: 2,
  name: "Referente B",
  educationLevels: [{ id: 10, code: "", name: "Ciclo" }],
  description: "",
  level1: "DBA",
  level2: "Evidencia",
  pedagogicalApproach: { id: 1, code: "E", name: "Evaluativo" },
  evaluationType: { id: 2, code: "N", name: "Numérica" },
  areaLabel: "Área",
  areas: [],
  instrument: "Unidad temática",
  instrumentDescription: "",
  executionLabel: "Actividad",
  regulation: "",
  active: false,
}
const conflicto = { referenceId: 1, referenceName: "Referente A", levelName: "Ciclo" }
const sinAreas: never[] = []

vi.mock("@tanstack/react-router", () => ({ useNavigate: () => navigate }))
vi.mock("@/components/notice/notice-context", () => ({
  useNotify: () => ({ notify: vi.fn() }),
  queueNotice: vi.fn(),
}))
vi.mock("@/lib/offline/use-online-only", () => ({ useOnlineOnly: () => ({ disabled: false }) }))
vi.mock("@/features/academic-management/curricular-references/api/query/use-curricular-reference", () => ({
  useCurricularReferenceQuery: () => ({ data: referencia, isPending: false }),
}))
vi.mock("@/features/academic-management/curricular-references/api/query/use-curricular-reference-areas", () => ({
  useCurricularReferenceAreasQuery: () => ({ data: sinAreas, isPending: false }),
}))
vi.mock("@/features/academic-management/curricular-references/api/mutations/use-update", () => ({
  useUpdate: () => ({ mutateAsync: update, isPending: false }),
}))
vi.mock("@/features/academic-management/curricular-references/api/mutations/use-create", () => ({
  useCreate: () => ({ mutateAsync: vi.fn(), isPending: false }),
}))
vi.mock("@/features/academic-management/curricular-references/api/query/use-conflicto-activacion", () => ({
  fetchConflictoActivacion: () => Promise.resolve(conflicto),
}))
vi.mock("@/features/academic-management/curricular-references/components/forms/form-curricular-reference-details", () => ({
  CurricularReferenceDetailsForm: ({ value, onChange }: { value: object; onChange: (next: object) => void }) => (
    <button type="button" onClick={() => onChange({ ...value, active: true })}>
      Activar
    </button>
  ),
}))

let root: Root
let contenedor: HTMLDivElement

beforeEach(async () => {
  orden.length = 0
  vi.clearAllMocks()
  // jsdom no lo trae y el diálogo lo usa para detectar el desborde.
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    },
  )
  contenedor = document.body.appendChild(document.createElement("div"))
  root = createRoot(contenedor)
  await act(async () => {
    root.render(
      <ManageCurricularReferenceDialog
        open
        onOpenChange={onOpenChange}
        curricularReferenceId={2}
        educationLevels={[]}
        pedagogicalApproaches={[]}
        evaluationTypes={[]}
      />,
    )
  })
})

afterEach(async () => {
  await act(async () => root.unmount())
  contenedor.remove()
})

function boton(texto: string) {
  return [...document.querySelectorAll("button")].find((b) => b.textContent?.trim() === texto)
}

async function pulsar(texto: string) {
  await act(async () => {
    boton(texto)!.click()
  })
}

describe("Abrir el Referente en conflicto (CFG4-E1 y E2)", () => {
  it("pide confirmar el descarte, cierra el formulario y después navega, sin guardar", async () => {
    await pulsar("Activar")
    await pulsar("Guardar")
    await pulsar("Abrir el Referente en conflicto")

    expect(document.body.textContent).toContain("¿Descartar los cambios?")
    expect(navigate).not.toHaveBeenCalled()

    await pulsar("Descartar cambios")

    expect(orden).toEqual(["cerrar", "navegar"])
    expect(update).not.toHaveBeenCalled()
  })

  it("«Seguir editando» deja el formulario donde estaba", async () => {
    await pulsar("Activar")
    await pulsar("Guardar")
    await pulsar("Abrir el Referente en conflicto")
    await pulsar("Seguir editando")

    expect(navigate).not.toHaveBeenCalled()
    expect(onOpenChange).not.toHaveBeenCalled()
  })
})
