import { describe, expect, it } from "vitest"

import type { ActividadCalendario } from "@/features/planeador/api/query/use-actividades-calendario-query"
import { barrasDeSemana, cantidadDeCarriles } from "@/features/planeador/lib/calendario-carriles"
import { diasHabilesDeSemana, mesesVisibles, rangoVisible, semanasDelMes } from "@/features/planeador/lib/calendario-fechas"

const act = (id: number, inicio: string, cierre: string) =>
  ({ id, titulo: `T${id}`, fecha: inicio, fechaInicio: inicio, fechaCierre: cierre, status: "programada" }) as ActividadCalendario

const SEMANA = diasHabilesDeSemana("2027-03-11")

describe("fechas del calendario", () => {
  it("la semana va de lunes a viernes", () => {
    expect(SEMANA).toEqual(["2027-03-08", "2027-03-09", "2027-03-10", "2027-03-11", "2027-03-12"])
  })

  it("el mes se arma en filas de 7 días de lunes a domingo", () => {
    const semanas = semanasDelMes("2027-03-15")
    expect(semanas.every((s) => s.length === 7)).toBe(true)
    expect(semanas[0][0]).toBe("2027-03-01")
    expect(semanas[semanas.length - 1][6]).toBe("2027-04-04")
    expect(rangoVisible("mes", "2027-03-15")).toEqual({ desde: "2027-03-01", hasta: "2027-04-04" })
  })

  it("una semana que cruza de mes pide los dos meses", () => {
    expect(mesesVisibles("semana", "2027-03-31")).toEqual([
      { anio: 2027, mes: 3 },
      { anio: 2027, mes: 4 },
    ])
    expect(mesesVisibles("semana", "2027-03-11")).toEqual([{ anio: 2027, mes: 3 }])
  })
})

describe("carriles de las barras", () => {
  it("las barras que se solapan van en carriles distintos y las que no, comparten", () => {
    const barras = barrasDeSemana(
      [act(1, "2027-03-08", "2027-03-09"), act(2, "2027-03-09", "2027-03-12"), act(3, "2027-03-10", "2027-03-10")],
      SEMANA,
    )
    const carril = (id: number) => barras.find((b) => b.actividad.id === id)?.carril
    expect(carril(1)).toBe(0)
    expect(carril(2)).toBe(1)
    expect(carril(3)).toBe(0)
    expect(cantidadDeCarriles(barras)).toBe(2)
  })

  it("recorta a la semana y marca que continúa", () => {
    const [barra] = barrasDeSemana([act(1, "2027-03-01", "2027-03-20")], SEMANA)
    expect(barra).toMatchObject({ colInicio: 0, colFin: 4, continuaAntes: true, continuaDespues: true })
  })

  it("ignora lo que cae fuera, deduplica por id y no pierde columnas", () => {
    const barras = barrasDeSemana(
      [act(1, "2027-03-01", "2027-03-05"), act(2, "2027-03-11", "2027-03-11"), act(2, "2027-03-11", "2027-03-11")],
      SEMANA,
    )
    expect(barras).toHaveLength(1)
    expect(barras[0]).toMatchObject({ colInicio: 3, colFin: 3, continuaAntes: false, continuaDespues: false })
  })
})
