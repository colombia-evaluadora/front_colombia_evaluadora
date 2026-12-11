import { describe, expect, it } from "vitest"

import type { TarjetaPersonalizable } from "@/features/inicio/api/types/inicio"
import { aGuardar, agregar, descartar, estadoInicial, hayCambios, mover, quitar } from "@/features/inicio/lib/personalizar"

const t = (codigo: string, o: Partial<TarjetaPersonalizable> = {}): TarjetaPersonalizable => ({
  codigo,
  titulo: codigo,
  zona: "INDICADORES",
  fija: false,
  visible: true,
  posicion: null,
  nueva: false,
  ...o,
})

const CATALOGO = [
  t("F1", { zona: "ATENCION", fija: true, posicion: 1 }),
  t("F2", { zona: "ATENCION", fija: true, posicion: 2 }),
  t("A", { posicion: 3 }),
  t("B", { posicion: 4 }),
  t("C", { posicion: 5 }),
  t("N", { visible: false, nueva: true }),
]

describe("Personalizar el Inicio (Reglas 49 y 50)", () => {
  it("separa fijas, En mi Inicio y Disponibles", () => {
    const e = estadoInicial(CATALOGO)
    expect(e.atencion.map((x) => x.codigo)).toEqual(["F1", "F2"])
    expect(e.enInicio.map((x) => x.codigo)).toEqual(["A", "B", "C"])
    expect(e.disponibles.map((x) => x.codigo)).toEqual(["N"])
  })

  it("al volver a agregar una quitada regresa a su posición anterior", () => {
    let e = estadoInicial(CATALOGO)
    e = quitar(e, "B")
    expect(e.enInicio.map((x) => x.codigo)).toEqual(["A", "C"])
    e = agregar(e, "B")
    expect(e.enInicio.map((x) => x.codigo)).toEqual(["A", "B", "C"])
  })

  it("si ya no cabe en su posición, va al final", () => {
    let e = estadoInicial(CATALOGO)
    e = quitar(e, "C")
    e = quitar(e, "B")
    e = quitar(e, "A")
    e = agregar(e, "C")
    expect(e.enInicio.map((x) => x.codigo)).toEqual(["C"])
  })

  it("una nueva agregada o descartada deja de ser nueva y se informa al guardar", () => {
    let e = estadoInicial(CATALOGO)
    e = descartar(e, "N")
    expect(e.disponibles[0].nueva).toBe(false)
    expect(aGuardar(e).descartadas).toEqual(["N"])
  })

  it("las fijas solo se reordenan y Guardar numera en orden: fijas, En mi Inicio y Disponibles", () => {
    let e = estadoInicial(CATALOGO)
    e = mover(e, "atencion", 1, 0)
    e = mover(e, "enInicio", 2, 0)
    expect(aGuardar(e).tarjetas).toEqual([
      { codigo: "F2", visible: true, posicion: 1 },
      { codigo: "F1", visible: true, posicion: 2 },
      { codigo: "C", visible: true, posicion: 3 },
      { codigo: "A", visible: true, posicion: 4 },
      { codigo: "B", visible: true, posicion: 5 },
      { codigo: "N", visible: false, posicion: 6 },
    ])
  })

  it("sin cambios, Guardar queda deshabilitado; mover fuera de los extremos no cambia nada", () => {
    const inicial = estadoInicial(CATALOGO)
    expect(hayCambios(mover(inicial, "enInicio", 0, -1), inicial)).toBe(false)
    expect(hayCambios(mover(inicial, "enInicio", 0, 1), inicial)).toBe(true)
  })
})
