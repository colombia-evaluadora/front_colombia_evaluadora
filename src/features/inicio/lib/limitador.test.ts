import { describe, expect, it } from "vitest"

import { crearLimitador } from "@/features/inicio/lib/limitador"

describe("crearLimitador", () => {
  it("nunca pasa del máximo y termina todas en orden de llegada", async () => {
    const limitar = crearLimitador(2)
    let enCurso = 0
    let maximo = 0
    const empezadas: number[] = []
    const tareas = Array.from({ length: 7 }, (_, i) =>
      limitar(async () => {
        empezadas.push(i)
        enCurso++
        maximo = Math.max(maximo, enCurso)
        await new Promise((r) => setTimeout(r, 1))
        enCurso--
        return i
      }),
    )
    expect(await Promise.all(tareas)).toEqual([0, 1, 2, 3, 4, 5, 6])
    expect(maximo).toBe(2)
    expect(empezadas).toEqual([0, 1, 2, 3, 4, 5, 6])
  })

  it("libera el turno aunque la tarea falle", async () => {
    const limitar = crearLimitador(1)
    await expect(limitar(() => Promise.reject(new Error("falla")))).rejects.toThrow("falla")
    expect(await limitar(async () => "sigue")).toBe("sigue")
  })
})
