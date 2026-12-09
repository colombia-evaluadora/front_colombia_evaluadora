import { describe, expect, it } from "vitest"

import { ROTULOS_POR_DEFECTO, armarRotulos } from "@/features/planeador/components/forms/form-editar-actividad/comun/lib/rotulos-texto"
import {
  mensajePesoDisponible,
  mensajePesoExcedido,
  mensajePesoMayorQueCero,
  mensajePromediar,
  mensajeSumaPuntajes,
} from "./mensajes-peso"

describe("mensajes-peso", () => {
  it("con los rótulos por defecto conserva el texto de la especificación", () => {
    const r = ROTULOS_POR_DEFECTO
    expect(mensajePesoMayorQueCero(r)).toBe(
      "El peso debe ser mayor que 0 %. Si la actividad no cuenta para la nota, márquela como no sumativa.",
    )
    expect(mensajePromediar(r)).toBe("Con Promediar, todas las actividades pesan igual: no se asigna peso ni puntaje.")
    expect(mensajePesoExcedido(r, 12.5)).toBe(
      "El peso supera el 100% de la unidad temática. Peso disponible: 12,5%.",
    )
    expect(mensajeSumaPuntajes(r)).toBe("La unidad temática suma los puntajes de sus actividades.")
    expect(mensajePesoDisponible(r, -3)).toBe("Peso disponible en la unidad temática: 0,0%")
  })

  it("concuerda con rótulos masculinos", () => {
    const r = armarRotulos({ actividad: "Proyecto", unidad: "Proyecto pedagógico" })
    expect(mensajePesoMayorQueCero(r)).toContain("Si el proyecto no cuenta para la nota, márquelo como no sumativo.")
    expect(mensajePromediar(r)).toContain("todos los proyectos")
    expect(mensajePesoExcedido(r, 1)).toContain("del proyecto pedagógico")
  })
})
