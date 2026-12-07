import { describe, expect, it } from "vitest"

import type { Actividad, Criterio, EscalaCriterio, EscalaValoracion } from "@/features/planeador/api/types/actividad"
import {
  faltantesEscala,
  faltantesInstrumento,
  faltantesListaCotejo,
  faltantesRubrica,
  formatoPuntaje,
  hayNivelConPuntaje,
  nombresRepetidos,
} from "@/features/planeador/lib/instrumento-faltantes"

function criterio(patch: Partial<Criterio> = {}): Criterio {
  return {
    id: 1,
    nombre: "Comprensión",
    descripcion: "",
    excelente: "Comprende todo el texto",
    excelentePonderacion: 5,
    niveles: [{ id: 2, nombre: "Básico", descripcion: "Comprende algo del texto", ponderacion: 2 }],
    ponderacion: 0,
    ...patch,
  }
}

function escala(
  criterio: Partial<EscalaCriterio> = {},
  patch: Partial<EscalaValoracion> = {},
): EscalaValoracion {
  return {
    id: 1,
    tipo: "Numérica",
    criterios: [{ id: 1, nombre: "Exactitud", valorMinimo: 1, valorMaximo: 5, interpretacion: "", niveles: [], ...criterio }],
    ...patch,
  }
}

describe("faltantesRubrica", () => {
  it("acepta una rúbrica completa", () => {
    expect(faltantesRubrica({ id: 1, criterios: [criterio()] })).toEqual([])
  })

  it("exige al menos un criterio", () => {
    expect(faltantesRubrica({ id: 1, criterios: [] })).toEqual(["La rúbrica necesita al menos un criterio."])
  })

  it("avisa criterio sin nombre y niveles sin descripción", () => {
    const faltantes = faltantesRubrica({
      id: 1,
      criterios: [
        criterio({
          nombre: "",
          excelente: "",
          excelentePonderacion: undefined,
          niveles: [{ id: 2, nombre: "Básico", descripcion: "", ponderacion: 1 }],
        }),
      ],
    })
    expect(faltantes).toEqual([
      "El criterio 1 de la rúbrica no tiene nombre.",
      "Cada nivel del criterio 1 necesita su descripción o juicio de valor.",
    ])
  })

  it("aplica los mínimos de la spec: criterio 4, descripción de nivel 10", () => {
    const corto = criterio({
      nombre: "Ab",
      excelente: "",
      excelentePonderacion: undefined,
      niveles: [{ id: 2, nombre: "Alto", descripcion: "corta", ponderacion: 3 }],
    })
    expect(faltantesRubrica({ id: 1, criterios: [corto] })).toEqual([
      'El nombre del criterio "Ab" debe tener al menos 4 caracteres.',
      'La descripción de cada nivel del criterio "Ab" debe tener al menos 10 caracteres.',
    ])
  })

  it("exige al menos un nivel por criterio (Excelente cuenta si tiene contenido)", () => {
    const sinNiveles = criterio({ excelente: "", excelentePonderacion: undefined, niveles: [] })
    expect(faltantesRubrica({ id: 1, criterios: [sinNiveles] })).toEqual([
      'El criterio "Comprensión" de la rúbrica necesita al menos un nivel de desempeño.',
    ])
    expect(faltantesRubrica({ id: 1, criterios: [criterio({ niveles: [] })] })).toEqual([])
  })

  it("el puntaje es obligatorio en todo nivel (Regla 99), sin tope y sin regla de repetidos", () => {
    const sinPuntajes = criterio({
      excelentePonderacion: undefined,
      niveles: [{ id: 2, nombre: "Básico", descripcion: "Comprende algo del texto" }],
    })
    expect(faltantesRubrica({ id: 1, criterios: [sinPuntajes] })).toEqual([
      'Cada nivel del criterio "Comprensión" necesita su puntaje.',
    ])
    // Dos niveles con el mismo puntaje y un puntaje mayor que 100 son válidos.
    expect(faltantesRubrica({ id: 1, criterios: [criterio({ excelentePonderacion: 2 })] })).toEqual([])
    expect(faltantesRubrica({ id: 1, criterios: [criterio({ excelentePonderacion: 150 })] })).toEqual([])
    expect(faltantesRubrica({ id: 1, criterios: [criterio({ excelentePonderacion: -1 })] })).toEqual([
      'El puntaje de cada nivel del criterio "Comprensión" no puede ser negativo.',
    ])
  })

  it("necesita al menos un nivel con puntaje mayor que 0", () => {
    const todosCero = criterio({ excelentePonderacion: 0, niveles: [{ id: 2, nombre: "Básico", descripcion: "Comprende algo del texto", ponderacion: 0 }] })
    expect(faltantesRubrica({ id: 1, criterios: [todosCero] })).toEqual([
      'El criterio "Comprensión" necesita al menos un nivel con puntaje mayor que 0.',
    ])
  })
})

describe("faltantesListaCotejo", () => {
  it("exige elementos con descripción de 10 a 200 y puntaje", () => {
    expect(faltantesListaCotejo({ id: 1, items: [] })).toEqual(["La lista de cotejo necesita al menos un elemento."])
    expect(faltantesListaCotejo({ id: 1, items: [{ id: 1, descripcion: " " }] })).toEqual([
      "Cada elemento de la lista de cotejo necesita su descripción.",
      "Cada elemento de la lista de cotejo necesita su puntaje.",
    ])
    expect(faltantesListaCotejo({ id: 1, items: [{ id: 1, descripcion: "Trae el material", ponderacion: 2 }] })).toEqual([])
    expect(faltantesListaCotejo({ id: 1, items: [{ id: 1, descripcion: "corta", ponderacion: 2 }] })).toEqual([
      "La descripción de cada elemento debe tener al menos 10 caracteres.",
    ])
  })

  it("el puntaje de cada elemento es un número positivo", () => {
    expect(faltantesListaCotejo({ id: 1, items: [{ id: 1, descripcion: "Incluye portada", ponderacion: 0 }] })).toEqual([
      "El puntaje de cada elemento de la lista de cotejo debe ser un número positivo.",
    ])
  })
})

describe("faltantesEscala", () => {
  it("sin escala del período no deja guardar, aunque los criterios estén completos", () => {
    expect(faltantesEscala(escala({}, { sinEscala: true }))).toEqual([
      "Configure primero la escala de valoración del período.",
    ])
    expect(faltantesEscala(escala({}, { sinEscala: false }))).toEqual([])
  })

  it("numérica: exige mínimo y máximo, con mínimo < máximo", () => {
    expect(faltantesEscala(escala())).toEqual([])
    expect(faltantesEscala(escala({ valorMinimo: undefined, valorMaximo: undefined }))).toEqual([
      'En el criterio "Exactitud" falta el valor mínimo o el valor máximo.',
    ])
    expect(faltantesEscala(escala({ valorMinimo: 5, valorMaximo: 1 }))).toEqual([
      'En el criterio "Exactitud" el valor mínimo (5) debe ser menor que el máximo (1).',
    ])
  })

  it("exige al menos un criterio, con nombre único", () => {
    expect(faltantesEscala(escala({}, { criterios: [] }))).toEqual([
      "La escala de valoración necesita al menos un criterio.",
    ])
    expect(faltantesEscala(escala({ nombre: " " }))).toEqual(["Cada criterio de la escala necesita su nombre."])
  })

  it("cualitativa: cada criterio con sus niveles, puntaje y descriptor", () => {
    expect(faltantesEscala(escala({ niveles: [] }, { tipo: "Cualitativa" }))).toEqual([
      'El criterio "Exactitud" necesita al menos un nivel.',
    ])
    expect(
      faltantesEscala(escala({ niveles: [{ id: 1, nombre: "Bajo", descripcion: "" }] }, { tipo: "Cualitativa" })),
    ).toEqual([
      'Cada nivel de el criterio "Exactitud" necesita un puntaje (0 o más).',
      'Cada nivel de el criterio "Exactitud" necesita su descriptor.',
    ])
    // Puntajes repetidos son válidos, también dentro de un criterio.
    const nivel = { id: 1, nombre: "Alto", descripcion: "d", ponderacion: 4 }
    expect(
      faltantesEscala({
        id: 1,
        tipo: "Cualitativa",
        criterios: [
          { id: 1, nombre: "A", interpretacion: "", niveles: [nivel] },
          { id: 2, nombre: "B", interpretacion: "", niveles: [nivel, { ...nivel, id: 2, nombre: "En proceso", ponderacion: 4 }] },
        ],
      }),
    ).toEqual([])
  })
})

describe("faltantesInstrumento", () => {
  const base = {
    esEvaluativa: true,
    instrumento: "Otro",
    rubrica: { id: 1, criterios: [] },
    listaCotejo: { id: 1, items: [] },
    escalaValoracion: escala({ valorMinimo: undefined, valorMaximo: undefined }),
    instrumentoPersonalizado: {
      descripcion: "",
      tipoEvidenciaEsperada: "",
      metodoValoracion: "",
      requiereArchivo: false,
      requiereRespuestaTexto: false,
    },
  } as unknown as Actividad

  it("no valida nada si la actividad no es sumativa o no tiene instrumento", () => {
    expect(faltantesInstrumento({ ...base, esEvaluativa: false })).toEqual([])
    expect(faltantesInstrumento({ ...base, instrumento: "" })).toEqual([])
  })

  it("Otro: exige descripción, tipo de evidencia, opción de entrega, método y la definición del método", () => {
    expect(faltantesInstrumento(base)).toEqual([
      "Describa el instrumento personalizado.",
      "Indique el tipo de evidencia esperada del instrumento personalizado.",
      "Marque al menos una opción de entrega.",
      "Indique el método de valoración del instrumento personalizado.",
    ])
    const conMetodo = {
      ...base,
      instrumentoPersonalizado: {
        descripcion: "Presentación oral con apoyo visual",
        tipoEvidenciaEsperada: "Documento",
        metodoValoracion: "Escala de valoración" as const,
        requiereArchivo: true,
        requiereRespuestaTexto: false,
      },
    }
    expect(faltantesInstrumento(conMetodo)).toEqual(['En el criterio "Exactitud" falta el valor mínimo o el valor máximo.'])
  })
})

describe("puntaje de los niveles", () => {
  it("hayNivelConPuntaje exige alguno mayor que 0", () => {
    expect(hayNivelConPuntaje([{ ponderacion: 0 }, { ponderacion: 2 }])).toBe(true)
    expect(hayNivelConPuntaje([{ ponderacion: 0 }, {}])).toBe(false)
  })

  it("formatoPuntaje usa un decimal y coma", () => {
    expect(formatoPuntaje(30)).toBe("30,0")
  })
})

describe("nombresRepetidos", () => {
  it("compara sin mayúsculas ni espacios e ignora vacíos", () => {
    expect([...nombresRepetidos(["Claridad", " claridad ", "", "", "Orden"])]).toEqual([0, 1])
  })
})
