import { describe, expect, it } from "vitest"

import { motivoSinSanciones } from "@/features/gestion-estudiantil/convivencia/utils/proceso-etapas"

describe("motivoSinSanciones", () => {
  it("explica qué falta: la instancia o las sanciones del catálogo", () => {
    expect(motivoSinSanciones(undefined, undefined)).toMatch(/Instancia que decide/)
    expect(motivoSinSanciones("Rector", [])).toMatch(/que decida Rector.*Configuración › Proceso disciplinario/)
  })
  it("no avisa mientras carga ni cuando hay sanciones", () => {
    expect(motivoSinSanciones("Rector", undefined)).toBeUndefined()
    const una = { id: 1, nombre: "Amonestación", descripcion: null, tiene_duracion: false, efecto: { codigo: "NINGUNO", nombre: "Ninguno" } }
    expect(motivoSinSanciones("Rector", [una])).toBeUndefined()
  })
})
