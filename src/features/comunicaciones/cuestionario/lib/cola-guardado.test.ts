import { describe, expect, it, vi } from "vitest"

import { crearColaGuardado } from "@/features/comunicaciones/cuestionario/lib/cola-guardado"

const tick = () => new Promise((r) => setTimeout(r, 0))

describe("crearColaGuardado", () => {
  it("dos marcas rápidas de la misma pregunta llegan en orden y gana la última", async () => {
    const enviados: string[] = []
    let soltar = () => {}
    const cola = crearColaGuardado<string>((v) => {
      enviados.push(v)
      return v === "A" ? new Promise<void>((r) => (soltar = r)) : Promise.resolve()
    })
    cola.programar(1, "A")
    cola.programar(1, "A,B")
    await tick()
    expect(enviados).toEqual(["A"])
    soltar()
    expect(await cola.vaciar()).toBe(true)
    expect(enviados).toEqual(["A", "A,B"])
  })

  it("vaciar envía el texto que aún esperaba", async () => {
    const enviar = vi.fn(() => Promise.resolve())
    const cola = crearColaGuardado<string>(enviar)
    cola.programar(2, "borrador", 60_000)
    expect(cola.sinGuardar()).toBe(1)
    expect(await cola.vaciar()).toBe(true)
    expect(enviar).toHaveBeenCalledWith("borrador")
  })

  it("lo que falla queda sin guardar y se reintenta al vaciar", async () => {
    const enviar = vi.fn().mockRejectedValueOnce(new Error("red")).mockResolvedValue(undefined)
    const cola = crearColaGuardado<string>(enviar)
    cola.programar(3, "x")
    await tick()
    expect(cola.sinGuardar()).toBe(1)
    expect(await cola.vaciar()).toBe(true)
    expect(enviar).toHaveBeenCalledTimes(2)
  })
})
