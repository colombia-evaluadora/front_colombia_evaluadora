import { describe, expect, it } from "vitest"

import type { OpcionDocumento } from "@/features/configuracion-reportes/api/types"
import { agruparOpciones, ayudaDeOpcion, conOpcion, estaAgrupado, valorDeOpcion } from "@/features/configuracion-reportes/lib/opciones"

const opcion = (codigo: string, extra: Partial<OpcionDocumento> = {}): OpcionDocumento => ({
  codigo,
  etiqueta: codigo,
  enfoque: null,
  valorBase: true,
  valor: true,
  ...extra,
})

describe("agruparOpciones", () => {
  it("las opciones sin disposición conocida salen en una lista simple, en el orden del back", () => {
    const grupos = agruparOpciones([opcion("FOTO_ESTUDIANTE"), opcion("PUESTO"), opcion("RECONOCIMIENTOS")])
    expect(grupos).toHaveLength(1)
    expect(grupos[0].titulo).toBeNull()
    expect(grupos[0].items.map((i) => i.opcion.codigo)).toEqual(["FOTO_ESTUDIANTE", "PUESTO", "RECONOCIMIENTOS"])
    expect(estaAgrupado(grupos)).toBe(false)
  })

  it("las del reporte de la unidad se agrupan con título y sangría, sin depender del código del documento", () => {
    const grupos = agruparOpciones(
      [
        "FECHAS_PLANEACION",
        "FORMA_CALCULO_NOTA_MAXIMA",
        "RUBRICAS",
        "FICHA_PLANEACION",
        "RECURSOS_MATERIALES",
        "ADAPTACIONES",
        "RESULTADOS_ESTUDIANTE",
        "OBSERVACIONES",
      ].map((c) => opcion(c)),
    )
    expect(grupos.map((g) => g.titulo)).toEqual(["Información general", "Rúbricas y actividades planeadas", "Ejecución"])
    expect(grupos[1].items.map((i) => [i.opcion.codigo, i.nivel])).toEqual([
      ["RUBRICAS", 0],
      ["FICHA_PLANEACION", 0],
      ["RECURSOS_MATERIALES", 1],
      ["ADAPTACIONES", 1],
    ])
    expect(estaAgrupado(grupos)).toBe(true)
  })

  it("una opción desconocida entre las agrupadas queda primero y sin título", () => {
    const grupos = agruparOpciones([opcion("RUBRICAS"), opcion("NUEVA")])
    expect(grupos.map((g) => g.titulo)).toEqual([null, "Rúbricas y actividades planeadas"])
  })
})

describe("ayudaDeOpcion", () => {
  it("sin texto en el prototipo no hay ayuda inventada", () => {
    expect(ayudaDeOpcion(opcion("FOTO_ESTUDIANTE"))).toBeNull()
    expect(ayudaDeOpcion(opcion("OBSERVACIONES"))).toBeNull()
  })

  it("lleva los textos del prototipo por código", () => {
    expect(ayudaDeOpcion(opcion("RECONOCIMIENTOS"))).toBe("Solo los del período; los anulados no salen.")
    expect(ayudaDeOpcion(opcion("FECHAS_PLANEACION"))).toBe("Inicio de la primera actividad y cierre de la última.")
  })

  it("las de un solo enfoque lo dicen primero y luego su propio texto", () => {
    expect(ayudaDeOpcion(opcion("RESULTADOS_ESTUDIANTE", { enfoque: "EVALUATIVO" }))).toBe("Solo en el enfoque Evaluativo.")
    expect(ayudaDeOpcion(opcion("EVIDENCIAS", { enfoque: "FORMATIVO" }))).toBe("Solo en el enfoque Formativo. Pueden incluir fotos de los niños.")
    expect(ayudaDeOpcion(opcion("RUBRICAS", { enfoque: "EVALUATIVO" }))).toBe(
      "Solo en el enfoque Evaluativo. Se imprimen los criterios asociados a las actividades de quien imprime; si no usa ninguno, la sección no sale.",
    )
  })

  it("no repite el enfoque si el texto propio ya lo dice", () => {
    expect(ayudaDeOpcion(opcion("PUESTO"))).toBe("Solo en el enfoque Evaluativo.")
    expect(ayudaDeOpcion(opcion("PUESTO", { enfoque: "EVALUATIVO" }))).toBe("Solo en el enfoque Evaluativo.")
  })
})

describe("valores del borrador", () => {
  const borrador = [
    { codigo: "A", valor: true },
    { codigo: "B", valor: false },
  ]

  it("lee el valor por código y cambia solo el pedido", () => {
    expect(valorDeOpcion(borrador, "A")).toBe(true)
    expect(valorDeOpcion(borrador, "Z")).toBe(false)
    expect(conOpcion(borrador, "B", true)).toEqual([
      { codigo: "A", valor: true },
      { codigo: "B", valor: true },
    ])
    expect(borrador[1].valor).toBe(false)
  })
})
