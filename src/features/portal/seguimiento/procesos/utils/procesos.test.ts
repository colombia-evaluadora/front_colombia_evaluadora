import { describe, expect, it } from "vitest"

import { textoCargosProbados, textoRecursos } from "@/features/portal/seguimiento/procesos/utils/procesos"

describe("textoRecursos", () => {
  it("decide el Coordinador", () =>
    expect(textoRecursos("Coordinador", 5)).toBe(
      "Puede presentar, por escrito, reposición ante el Coordinador o apelación ante el Rector, dentro de los 5 días hábiles siguientes a la notificación.",
    ))
  it("decide el Rector: solo reposición", () =>
    expect(textoRecursos("Rector", 3)).toBe(
      "Puede presentar, por escrito, reposición ante el Rector, dentro de los 3 días hábiles siguientes a la notificación.",
    ))
  it("un solo día", () => expect(textoRecursos("Coordinador", 1)).toContain("dentro del día hábil siguiente a la notificación"))
})

describe("textoCargosProbados", () => {
  it("uno", () => expect(textoCargosProbados([1])).toBe("Cargo probado: 1"))
  it("varios", () => expect(textoCargosProbados([1, 3])).toBe("Cargos probados: 1, 3"))
  it("ninguno", () => expect(textoCargosProbados([])).toBe("Ningún cargo probado"))
})
