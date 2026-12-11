import { describe, expect, it } from "vitest"

import type { SolicitudPendiente, SolicitudPendienteRow } from "@/features/planeador/api/types/aprobacion"
import { agruparSolicitudes, etiquetaTipoSolicitud } from "@/features/planeador/lib/solicitudes-pendientes"

function fila(pk: number, extra: Omit<Partial<SolicitudPendiente>, "origen"> & { origen?: Record<string, unknown> } = {}): SolicitudPendiente {
  const { origen, ...resto } = extra
  return {
    pkSolicitud: pk,
    tipo: "CORRECCION_RESULTADO",
    tipoNombre: "Corrección de resultado",
    estado: "PENDIENTE",
    grupo: "6°A",
    asignatura: "Aritmética",
    actividad: "Taller",
    solicitante: "Marcela López",
    fechaSolicitud: "2027-04-08",
    lote: pk,
    loteTotal: 1,
    lotePorDecidir: 1,
    puedeResolver: true,
    origen: {
      pk_tsolicitud_aprobacion: pk,
      tipo: "CORRECCION_RESULTADO",
      estado: "PENDIENTE",
      tabla_objeto: "TACTIVIDAD_ESTUDIANTE",
      fk_tgrupo: 1,
      grupo: "6°A",
      fk_tasignatura: 7,
      asignatura: "Aritmética",
      actividad: "Taller",
      fk_tactividad: 50,
      fecha_solicitud: "2027-04-08T10:00:00Z",
      fecha: null,
      solicitante: "Marcela López",
      ...origen,
    } as unknown as SolicitudPendienteRow,
    ...resto,
  }
}

describe("agruparSolicitudes", () => {
  it("una fila por lote y solo las pendientes que se pueden resolver", () => {
    const filas = agruparSolicitudes([
      fila(1, { lote: 10 }),
      fila(2, { lote: 10 }),
      fila(3, { puedeResolver: false }),
      fila(4, { estado: "APROBADA" }),
    ])
    expect(filas).toHaveLength(1)
    expect(filas[0].destino).toEqual({ tipo: "solicitud", pkSolicitud: 1 })
    expect(filas[0].tipo).toBe("Corrección de un resultado")
  })

  it("la asistencia se agrupa por sesión y lleva a la revisión de asistencia", () => {
    const asistencia = (pk: number) =>
      fila(pk, {
        tipo: "CORRECCION_ASISTENCIA",
        origen: {
          tipo: "CORRECCION_ASISTENCIA",
          tabla_objeto: "TASISTENCIA",
          fecha: "2027-03-02",
          fk_tactividad: null,
          fecha_solicitud: "2027-04-09T08:00:00Z",
        },
      })
    const filas = agruparSolicitudes([asistencia(1), asistencia(2)])
    expect(filas).toHaveLength(1)
    expect(filas[0].actividad).toBe("Sesión de asistencia del 02/03/2027")
    expect(filas[0].destino).toMatchObject({ tipo: "asistencia", grupo: 1, fecha: "2027-03-02", registro: "clase", asignatura: 7 })
  })

  it("ordena por fecha ascendente", () => {
    const filas = agruparSolicitudes([fila(1, { fechaSolicitud: "2027-04-12" }), fila(2, { fechaSolicitud: "2027-04-08" })])
    expect(filas.map((f) => f.fecha)).toEqual(["2027-04-08", "2027-04-12"])
  })
})

describe("etiquetaTipoSolicitud", () => {
  it("recuperación dice cuántas quedan por decidir", () => {
    expect(
      etiquetaTipoSolicitud({ tipo: "RECUPERACION_HABILITACION", tipoNombre: "x", lotePorDecidir: 1, loteTotal: 2 }),
    ).toBe("Recuperación · 1 de 2 por decidir")
  })

  it("un tipo desconocido usa el nombre del back", () => {
    expect(etiquetaTipoSolicitud({ tipo: "OTRO", tipoNombre: "Otra cosa", lotePorDecidir: 0, loteTotal: 0 })).toBe("Otra cosa")
  })
})
