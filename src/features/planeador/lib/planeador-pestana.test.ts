import { describe, expect, it } from "vitest"

import { armarPestanas, type ReferentePestanas } from "@/features/planeador/lib/planeador-pestana"

const etiquetas = { ejecuciones: "Actividades", secuencias: "Unidades temáticas" }
const basica: ReferentePestanas = { id: 1, nivel: "Básica", ejecuciones: "Actividades", secuencias: "Unidades temáticas" }
const preescolar: ReferentePestanas = {
  id: 2,
  nivel: "Preescolar",
  ejecuciones: "Experiencias",
  secuencias: "Proyectos pedagógicos",
}

const rotulos = (items: ReturnType<typeof armarPestanas>) => items.map((i) => i.etiqueta)

describe("armarPestanas", () => {
  it("con un solo nivel deja las tres pestañas", () => {
    expect(rotulos(armarPestanas({ referentes: [basica], nivelId: undefined, etiquetas }))).toEqual([
      "Calendario",
      "Actividades",
      "Unidades temáticas",
    ])
  })

  it("quien no planea no tiene Calendario", () => {
    expect(rotulos(armarPestanas({ referentes: [basica], nivelId: undefined, etiquetas, conCalendario: false }))).toEqual([
      "Actividades",
      "Unidades temáticas",
    ])
  })

  it("con un nivel elegido entre varios usa los rótulos de ese nivel", () => {
    const items = armarPestanas({ referentes: [basica, preescolar], nivelId: 2, etiquetas })
    expect(items.map((i) => i.valor)).toEqual(["calendario", "ejecuciones", "secuencias"])
  })

  it("en todos los niveles agrega las dos pestañas de cada referente en orden", () => {
    const items = armarPestanas({ referentes: [preescolar, basica], nivelId: undefined, etiquetas })
    expect(rotulos(items)).toEqual([
      "Calendario",
      "Experiencias",
      "Proyectos pedagógicos",
      "Actividades",
      "Unidades temáticas",
    ])
    expect(items.map((i) => i.valor)).toEqual([
      "calendario",
      "ejecuciones:2",
      "secuencias:2",
      "ejecuciones:1",
      "secuencias:1",
    ])
  })

  it("agrega el nivel cuando un rótulo se repite", () => {
    const media: ReferentePestanas = { ...basica, id: 3, nivel: "Media" }
    expect(rotulos(armarPestanas({ referentes: [basica, media], nivelId: undefined, etiquetas }))).toEqual([
      "Calendario",
      "Actividades (Básica)",
      "Unidades temáticas (Básica)",
      "Actividades (Media)",
      "Unidades temáticas (Media)",
    ])
  })
})
