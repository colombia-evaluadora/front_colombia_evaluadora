import { describe, expect, it } from "vitest"

import { toCalidadBody, toCalidadValores, toDetalleCalidad, toNuevaVersionCalidad, toVersionCalidad } from "@/features/configuracion-reportes/api/rows-calidad"

const detalleRow = {
  pk: "4",
  version: "2027.2",
  estado: "BORRADOR",
  vigente_desde: "2027-03-01T00:00:00",
  umbral: null,
  puede_modificar: true,
  cortes: [{ pk: 1, nombre: "Corte de abril", mes: 4, dia: 30 }],
  edades: [{ pk: 1, grado: "11", grado_nombre: "Primero", edad_minima: "5", edad_maxima: 9 }],
  ciclos: [{ pk: 1, grado: 21, grado_nombre: "Ciclo 21", edad_minima: 18 }],
}

describe("toVersionCalidad", () => {
  it("mapea la fila del listado", () => {
    expect(
      toVersionCalidad({
        pk: "4",
        version: "2027.2",
        vigente_desde: "2027-03-01T00:00:00",
        cortes: "3",
        estado: "BORRADOR",
        version_activa: "2027.1",
        siguiente_version: "2027.3",
        puede_modificar: true,
        puede_activar: true,
        puede_eliminar: true,
        puede_nueva_version: false,
      }),
    ).toEqual({
      id: 4,
      version: "2027.2",
      vigenteDesde: "2027-03-01",
      cortes: 3,
      estado: "BORRADOR",
      versionActiva: "2027.1",
      siguienteVersion: "2027.3",
      puedeModificar: true,
      puedeActivar: true,
      puedeEliminar: true,
      puedeNuevaVersion: false,
    })
  })
})

describe("toDetalleCalidad", () => {
  it("lee el JSONB de la columna parametro; un borrador nuevo no trae umbral", () => {
    const d = toDetalleCalidad({ parametro: detalleRow })
    expect(d).toMatchObject({ id: 4, umbral: 0, vigenteDesde: "2027-03-01", puedeModificar: true })
    expect(d.edades[0]).toEqual({ grado: 11, gradoNombre: "Primero", edadMinima: 5, edadMaxima: 9 })
    expect(d.ciclos[0]).toEqual({ grado: 21, gradoNombre: "Ciclo 21", edadMinima: 18 })
    expect(toDetalleCalidad({ parametro: JSON.stringify(detalleRow) }).cortes).toEqual([{ nombre: "Corte de abril", mes: 4, dia: 30 }])
  })
})

describe("valores y cuerpo del guardado", () => {
  const valores = toCalidadValores(toDetalleCalidad({ parametro: { ...detalleRow, umbral: 5 } }))

  it("el formulario trabaja con texto y el umbral vacío no es 0", () => {
    expect(valores.umbral).toBe("5")
    expect(toCalidadValores(toDetalleCalidad({ parametro: detalleRow })).umbral).toBe("")
    expect(valores.cortes).toEqual([{ nombre: "Corte de abril", mes: "4", dia: "30" }])
  })

  it("CORTES, EDADES y CICLOS viajan serializados con las claves del back", () => {
    const body = toCalidadBody(valores)
    expect(body.VIGENTE_DESDE).toBe("2027-03-01")
    expect(body.UMBRAL).toBe(5)
    expect(JSON.parse(body.CORTES)).toEqual([{ nombre: "Corte de abril", mes: 4, dia: 30 }])
    expect(JSON.parse(body.EDADES)).toEqual([{ grado: 11, edad_minima: 5, edad_maxima: 9 }])
    expect(JSON.parse(body.CICLOS)).toEqual([{ grado: 21, edad_minima: 18 }])
  })
})

describe("toNuevaVersionCalidad", () => {
  it("devuelve pk y versión", () => {
    expect(toNuevaVersionCalidad({ parametro: { pk: "8", version: "2027.3" } })).toEqual({ id: 8, version: "2027.3" })
  })
})
