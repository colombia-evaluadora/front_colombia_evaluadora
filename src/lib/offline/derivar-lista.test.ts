import { QueryClient } from "@tanstack/react-query"
import { describe, expect, it } from "vitest"

import { derivarLista } from "@/lib/offline/derivar-lista"

const fila = (id: number, nombre: string, extra: Record<string, unknown> = {}) => ({ id, nombre, ...extra })
const key = (p: Record<string, unknown>) => ["observador", "lista", p] as const

function preparado() {
  const qc = new QueryClient()
  // «Preparar» guardó el listado por defecto (sin búsqueda) en dos páginas de 2.
  qc.setQueryData(key({ filters: { sede: "" }, search: "", pageIndex: 0, pageSize: 2 }), {
    rows: [fila(1, "Ana Pérez"), fila(2, "José Ramírez")],
    pageCount: 2,
    totalCount: 3,
  })
  qc.setQueryData(key({ filters: { sede: "" }, search: "", pageIndex: 1, pageSize: 2 }), {
    rows: [fila(3, "Andrés Gómez", { grupo: { nombre: "6A" } })],
    pageCount: 2,
    totalCount: 3,
  })
  return qc
}

describe("derivarLista: búsqueda y páginas sin conexión desde lo guardado", () => {
  it("busca en todas las páginas guardadas, sin mayúsculas ni tildes, también en campos anidados", () => {
    const qc = preparado()
    const r = derivarLista(qc, key({ filters: { sede: "" }, search: "JOSE", pageIndex: 0, pageSize: 2 }))
    expect(r?.rows).toEqual([fila(2, "José Ramírez")])
    expect(r?.totalCount).toBe(1)
    expect((derivarLista(qc, key({ filters: { sede: "" }, search: "6a", pageIndex: 0, pageSize: 2 }))?.rows as { id: number }[]).map((f) => f.id)).toEqual([3])
  })

  it("pagina con el tamaño pedido", () => {
    const qc = preparado()
    const r = derivarLista(qc, key({ filters: { sede: "" }, search: "an", pageIndex: 1, pageSize: 1 }))
    expect(r?.rows).toEqual([fila(3, "Andrés Gómez", { grupo: { nombre: "6A" } })])
    expect(r?.pageCount).toBe(2)
  })

  it("con otro filtro distinto de la búsqueda no deriva (no se inventa el resultado)", () => {
    const qc = preparado()
    expect(derivarLista(qc, key({ filters: { sede: "3" }, search: "", pageIndex: 0, pageSize: 2 }))).toBeUndefined()
  })

  it("sin nada guardado de ese listado, no deriva", () => {
    expect(derivarLista(new QueryClient(), key({ search: "x", pageIndex: 0, pageSize: 10 }))).toBeUndefined()
  })
})
