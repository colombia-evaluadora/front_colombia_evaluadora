import { describe, expect, it } from "vitest"

import {
  contarGuardadas,
  mensajeDefinitivasGuardadas,
  textoAvisoPendientes,
  textoBotonGuardarDefinitivas,
  textoSolicitudesPendientes,
} from "@/features/academic-management/reports/utils/definitivas-textos"

describe("textoBotonGuardarDefinitivas", () => {
  it("sin notas Sin calificar, el texto base", () => {
    expect(textoBotonGuardarDefinitivas(0)).toBe("Guardar definitivas")
  })
  it("cuenta las notas Sin calificar", () => {
    expect(textoBotonGuardarDefinitivas(3)).toBe("Guardar definitivas con 3 notas Sin calificar")
    expect(textoBotonGuardarDefinitivas(1)).toBe("Guardar definitivas con 1 nota Sin calificar")
  })
})

describe("mensajeDefinitivasGuardadas", () => {
  it("LIS.3a", () => {
    expect(
      mensajeDefinitivasGuardadas({ grupo: "6°A", periodo: "PE2", estudiantes: 32, asignaturas: 8 }),
    ).toBe("Definitivas de 6°A · PE2 guardadas: 32 estudiantes y 8 asignaturas.")
  })
  it("singular", () => {
    expect(
      mensajeDefinitivasGuardadas({ grupo: "6°A", periodo: "PE2", estudiantes: 1, asignaturas: 1 }),
    ).toBe("Definitivas de 6°A · PE2 guardadas: 1 estudiante y 1 asignatura.")
  })
})

describe("textoSolicitudesPendientes", () => {
  it("DEF.1", () => {
    expect(
      textoSolicitudesPendientes("6°A", [{ actividadOSesion: "Taller de fracciones", asignatura: "Aritmética" }]),
    ).toBe("Hay 1 solicitud de aprobación pendiente en 6°A (Taller de fracciones · Aritmética).")
  })
})

describe("contarGuardadas", () => {
  const respaldo = { estudiantes: 30, asignaturas: 8 }
  it("cuenta estudiantes y asignaturas distintas guardadas", () => {
    const filas = [
      { detalle: [{ asignatura: "Aritmética", resultado: "guardada" }, { asignatura: "Inglés", resultado: "sin_proyeccion" }] },
      { detalle: [{ asignatura: "Aritmética", resultado: "guardada" }, { asignatura: "Geometría", resultado: "guardada" }] },
    ]
    expect(contarGuardadas(filas, respaldo)).toEqual({ estudiantes: 2, asignaturas: 2 })
  })
  it("sin detalle usa la vista previa", () => {
    expect(contarGuardadas([], respaldo)).toEqual(respaldo)
  })
})

describe("textoAvisoPendientes", () => {
  it("PEN.1", () => {
    expect(textoAvisoPendientes({ responsables: 12, grupos: 5 })).toBe(
      "12 Responsables de enseñanza tienen asignaturas sin actividades o resultados pendientes de registrar en 5 grupos. Si se guardan las definitivas, esas notas quedarán Sin calificar.",
    )
  })
})
