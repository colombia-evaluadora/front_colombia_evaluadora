import { expect, it, vi } from "vitest"

const post = vi.hoisted(() => vi.fn().mockResolvedValue({}))
vi.mock("@/lib/api-client", () => ({ api: { post } }))
vi.mock("@tanstack/react-query", async (original) => ({
  ...(await original<typeof import("@tanstack/react-query")>()),
  useMutation: (opciones: unknown) => opciones,
  useQueryClient: () => ({ invalidateQueries: vi.fn() }),
}))

import { useDisponer } from "@/features/administration/conservacion-datos/api/mutations/conservacion-mutations"

it("Disponer envía el acta a la ruta de archivos, sin repetir /files", async () => {
  const { mutationFn } = useDisponer() as unknown as { mutationFn: (v: unknown) => Promise<void> }
  const acta = new File(["%PDF"], "acta.pdf", { type: "application/pdf" })

  await mutationFn({ pkPolitica: 1, pkEstablecimiento: 2, acta, motivo: "Cumplieron su plazo." })

  const [url, cuerpo] = post.mock.calls[0] as [string, FormData]
  expect(url).toBe("/files/eval-col/conservacion-datos/vencidos/disponer")
  expect(cuerpo.get("ACTA")).toBeInstanceOf(File)
})
