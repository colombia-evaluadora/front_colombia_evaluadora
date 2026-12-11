import { describe, expect, it } from "vitest"

import { compararEleccion, compararProceso, cuerpoDesdeEleccion, fechaDia } from "@/features/comunicaciones/procesos/lib/comparar-version"
import type { EleccionProceso, Proceso } from "@/features/comunicaciones/procesos/api/procesos"

const eleccion = {
  id: 1,
  nombre: "Representantes por grupo",
  titulares: 1,
  suplentes: 0,
  ejercicioDesde: "2027-02-01",
  ejercicioHasta: "2027-11-30",
  metodo: "VOTACION",
  poblacionPostula: ["ESTUDIANTES"],
  poblacionVota: ["ESTUDIANTES"],
  cursos: [],
  requisitos: [],
  autopostulacion: true,
  porTerceros: false,
  umbralPct: null,
  participacionMinimaPct: null,
  mecanismoEmpate: "SEGUNDA_VUELTA",
  jornada: 3,
  postulacionDesde: null,
  postulacionHasta: null,
  votacionInicio: null,
  votacionCierre: null,
  reclamacionDias: 2,
} as unknown as EleccionProceso

describe("compararEleccion", () => {
  it("solo deja los datos que cambian, rotulados con la elección y con etiquetas legibles", () => {
    const antes = cuerpoDesdeEleccion(eleccion)
    const despues = { ...antes, MECANISMO_EMPATE: "NUEVA_VOTACION", EJERCICIO_HASTA: "2027-12-15" }
    expect(compararEleccion(eleccion.nombre, antes, despues)).toEqual([
      { dato: "Ejercicio hasta · Representantes por grupo", antes: "30/11/2027", despues: "15/12/2027" },
      { dato: "Empates · Representantes por grupo", antes: "Segunda vuelta", despues: "Nueva votación" },
    ])
  })

  it("sin cambios no hay filas", () => {
    const cuerpo = cuerpoDesdeEleccion(eleccion)
    expect(compararEleccion(eleccion.nombre, cuerpo, { ...cuerpo })).toEqual([])
  })
})

describe("compararProceso", () => {
  const proceso = {
    nombre: "Gobierno escolar",
    objeto: "Elegir",
    funciones: [{ usuario: 7, nombre: "Ana", funcion: "ADMINISTRADOR" }],
    soportes: [],
    cronograma: { convocatoria: "2027-02-01", cierre: null },
  } as unknown as Proceso

  it("compara fechas del cronograma y funciones", () => {
    const cambios = compararProceso(proceso, {
      nombre: "Gobierno escolar",
      objeto: "Elegir",
      fechas: { convocatoria: "2027-02-03", cierre: "" },
      funciones: [{ USUARIO: 7, FUNCION: "ADMINISTRADOR" }, { USUARIO: 8, FUNCION: "REVISOR" }],
      soportes: [],
      nombres: new Map([[8, "Beto"]]),
    })
    expect(cambios).toEqual([
      { dato: "Fecha de convocatoria", antes: "01/02/2027", despues: "03/02/2027" },
      { dato: "Revisor de requisitos", antes: "—", despues: "Beto" },
    ])
  })
})

describe("fechaDia", () => {
  it("formatea yyyy-MM-dd y deja la raya si no hay fecha", () => {
    expect(fechaDia("2027-02-01")).toBe("01/02/2027")
    expect(fechaDia(null)).toBe("—")
  })
})
