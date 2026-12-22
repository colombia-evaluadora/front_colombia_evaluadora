import { describe, expect, it } from "vitest"

import { buscarRegreso, describirPagina, type Recorrido } from "@/features/gestion-estudiantil/commons/utils/regreso"

const GE = { label: "Gestión estudiantil" }
const BASE = "/app/gestion-estudiantil"
const pagina = (ruta: string, ...migas: string[]) => describirPagina(`${BASE}/${ruta}`, [GE, ...migas.map((label) => ({ label }))])!
const observador = pagina("observador", "Observador")
const caso = pagina("convivencia/caso/5", "Convivencia", "Detalle del caso")
const editar = pagina("convivencia/caso/5/editar", "Convivencia", "Modificar caso")
const buscar = (paginas: Recorrido, ruta: string) => buscarRegreso(paginas, Object.keys(paginas).length, ruta)

describe("regreso", () => {
  it("un caso abierto desde una anotación vuelve al Observador", () => {
    expect(buscar({ 0: observador }, caso.ruta)).toEqual({ pagina: observador, pasos: -1 })
  })

  it("tras modificar el caso se saltan el formulario y el propio caso", () => {
    expect(buscar({ 0: observador, 1: caso, 2: editar }, caso.ruta)).toEqual({ pagina: observador, pasos: -3 })
  })

  it("el listado de Convivencia no se confunde con el formulario de abrir caso", () => {
    const lista = pagina("convivencia", "Convivencia")
    const abrir = pagina("reintegracion/caso/8/convivencia", "Reintegración", "Abrir caso de convivencia")
    expect(buscar({ 0: lista }, caso.ruta)?.pagina).toBe(lista)
    expect(buscar({ 0: abrir }, caso.ruta)).toBeNull()
  })

  it("con enlace directo o un hueco en el recorrido no inventa el regreso", () => {
    expect(buscar({}, caso.ruta)).toBeNull()
    expect(buscarRegreso({ 0: observador }, 2, caso.ruta)).toBeNull()
  })

  it("fuera de Gestión estudiantil usa el nombre de la pantalla", () => {
    expect(describirPagina("/app/inicio", [{ label: "Inicio" }])).toEqual({ ruta: "/app/inicio", seccion: "Inicio", detalle: null })
  })
})
