import { describe, expect, it } from "vitest"

import type { OpcionSancion } from "@/features/gestion-estudiantil/convivencia/api/procesos-etapas-types"
import { borradorDecision, borradorDescargos, borradorResolucion } from "@/features/gestion-estudiantil/convivencia/utils/proceso-borrador"
import { sancionesBody, validarSanciones } from "@/features/gestion-estudiantil/convivencia/utils/proceso-etapas"

const opcion = (id: number, tiene_duracion: boolean): OpcionSancion => ({
  id,
  nombre: `Sanción ${id}`,
  descripcion: null,
  tiene_duracion,
  efecto: { codigo: "NINGUNO", nombre: "Ninguno" },
})
const catalogo = [opcion(1, true), opcion(2, false)]
const limites = { inicio_minimo: "2026-03-10", fin_maximo: "2026-11-30", dias_recursos: 5 }
const fila = (sancion: string, inicio = "", fin = "") => ({ key: "a", sancion, inicio, fin, detalle: "" })

describe("fechas de una sanción en la decisión", () => {
  it("son obligatorias si la sanción tiene duración", () => {
    expect(Object.keys(validarSanciones([fila("1")], catalogo, limites, true))).toEqual(["sancion:a:inicio", "sancion:a:fin"])
    expect(validarSanciones([fila("1", "2026-03-11", "2026-03-13")], catalogo, limites, true)).toEqual({})
  })
  it("no se piden ni viajan si no la tiene", () => {
    expect(validarSanciones([fila("2")], catalogo, limites, true)).toEqual({})
    expect(sancionesBody([fila("2", "2026-03-11", "2026-03-13")], catalogo)[0]).toMatchObject({ fecha_inicio: null, fecha_fin: null })
    expect(sancionesBody([fila("1", "2026-03-11", "2026-03-13")], catalogo)[0]).toMatchObject({
      fecha_inicio: "2026-03-11",
      fecha_fin: "2026-03-13",
    })
  })
})

describe("borrador del documento que se firma", () => {
  const decision = { fecha: "", instancia: "", resultado: "", cargos: [14], motivacion: "", sanciones: [fila("")], acto: [] }
  it("con el formulario incompleto no inventa ids ni sanciones", () => {
    expect(borradorDecision(decision, "", catalogo)).toEqual({
      FECHA: "",
      FK_INSTANCIA: null,
      FK_RESULTADO: null,
      CARGOS_PROBADOS: null,
      MOTIVACION: "",
      SANCIONES: null,
    })
  })
  it("al sancionar lleva instancia, cargos y solo las sanciones elegidas", () => {
    const b = borradorDecision({ ...decision, instancia: "7", resultado: "SANCIONAR", sanciones: [fila("2"), fila("")] }, "9", catalogo)
    expect(b).toMatchObject({ FK_INSTANCIA: 7, FK_RESULTADO: 9, CARGOS_PROBADOS: [14] })
    expect(b.SANCIONES).toEqual([{ fk_sancion: 2, fecha_inicio: null, fecha_fin: null, detalle: null }])
  })
  it("la resolución solo manda sanciones si modifica", () => {
    const v = { fecha: "2026-03-01", resultado: "CONFIRMA", motivacion: "x", sanciones: [fila("2")], acto: [] }
    expect(borradorResolucion(v, "3", catalogo).SANCIONES).toBeNull()
    expect(borradorResolucion({ ...v, resultado: "MODIFICA" }, "4", catalogo).SANCIONES).toHaveLength(1)
  })
  it("los descargos no presentados llevan solo la constancia", () => {
    const v = { presento: false, fecha: "2026-03-01", acudiente: null, version: "", otros: "", pruebas: [], acta: [], constancia: "No asistió" }
    expect(borradorDescargos(v)).toEqual({ PRESENTO: false, CONSTANCIA: "No asistió" })
  })
})
