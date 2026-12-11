import { describe, expect, it } from "vitest"

import type { Competencia } from "@/features/evaluacion-desempeno/api/types"
import { mensajesProtocolo, tiposIncompletos } from "@/features/evaluacion-desempeno/lib/protocolo"

const c = (nombre: string, tipo: Competencia["tipo"], aplicaA: Competencia["aplicaA"]): Competencia => ({
  id: null,
  nombre,
  tipo,
  aplicaA,
  areaGestion: null,
  descriptor: "",
  peso: 1,
})

/** Las cuatro competencias que dibuja el prototipo (D.5.PRO.2). */
const PROTOTIPO = [
  c("Gestión académica", "FUNCIONAL", ["DOCENTE", "COORDINADOR"]),
  c("Acompañamiento socioemocional y vocacional", "FUNCIONAL", ["DOCENTE_ORIENTADOR"]),
  c("Gestión administrativa", "FUNCIONAL", ["DOCENTE"]),
  c("Liderazgo", "COMPORTAMENTAL", ["DOCENTE", "COORDINADOR", "RECTOR"]),
]

describe("protocolo de evaluación (D.5.PRO.2, Sección 8.1)", () => {
  it("cada tipo de evaluado cubierto necesita una funcional y una comportamental", () => {
    // Con solo las del prototipo, al Docente orientador le falta la comportamental y al Rector la funcional.
    expect(tiposIncompletos(PROTOTIPO)).toEqual([
      { tipo: "DOCENTE_ORIENTADOR", falta: "COMPORTAMENTAL" },
      { tipo: "RECTOR", falta: "FUNCIONAL" },
    ])
    const completo = [...PROTOTIPO, c("Gestión directiva", "FUNCIONAL", ["RECTOR"]), c("Trabajo en equipo", "COMPORTAMENTAL", ["DOCENTE_ORIENTADOR"])]
    expect(tiposIncompletos(completo)).toEqual([])
  })

  it("explica lo que falta con las etiquetas de la lista", () => {
    const etiqueta = (t: string) => ({ DOCENTE_ORIENTADOR: "Docente orientador", RECTOR: "Rector" })[t] ?? t
    expect(mensajesProtocolo(PROTOTIPO, etiqueta)).toEqual([
      "Docente orientador: falta una competencia comportamental.",
      "Rector: falta una competencia funcional.",
    ])
    expect(mensajesProtocolo([], etiqueta)).toEqual(["Agregue al menos una competencia."])
  })
})
