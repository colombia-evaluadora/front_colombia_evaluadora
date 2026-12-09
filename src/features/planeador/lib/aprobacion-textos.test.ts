import { describe, expect, it } from "vitest"

import type { SolicitudAprobacion, SolicitudEstudiante } from "@/features/planeador/api/types/aprobacion"
import {
  avisoNotasResueltas,
  chipRevision,
  contarAprobadas,
  placeholderRechazo,
  tituloRechazo,
  tituloRevision,
} from "@/features/planeador/lib/aprobacion-textos"

const solicitud = { actividad: "Taller", grado: "Sexto", grupo: "6°A", nivel: "Básica", enfoque: "FORMATIVO" } as SolicitudAprobacion

describe("textos de la revisión", () => {
  it("título con y sin instrumento", () => {
    expect(tituloRevision(solicitud, "Rúbrica")).toBe("Taller · Sexto 6°A · Rúbrica")
    expect(tituloRevision(solicitud, null)).toBe("Taller · Sexto 6°A")
    expect(tituloRevision(undefined, null)).toBe("Aprobación de cambios")
  })

  it("chip solo con nivel y enfoque", () => {
    expect(chipRevision(solicitud)).toBe("Nivel: Básica · Enfoque: Formativo")
    expect(chipRevision({ nivel: null, enfoque: null })).toBe("")
  })

  it("cuenta las aprobadas", () => {
    const con = (estado: string) => ({ estado }) as unknown as SolicitudEstudiante
    expect(contarAprobadas([con("APROBADA"), con("PENDIENTE")])).toBe(1)
  })

  it("títulos y avisos concuerdan en número", () => {
    expect(tituloRechazo({ modo: "todo" }, 2)).toBe("Rechazar 2 notas")
    expect(tituloRechazo(null, 1)).toBe("Rechazar la corrección")
    expect(placeholderRechazo({ modo: "todo" })).toMatch(/Un solo motivo/)
    expect(avisoNotasResueltas("aprobar", 1)).toBe("Nota aprobada.")
    expect(avisoNotasResueltas("rechazar", 3)).toBe("3 notas rechazadas.")
  })
})
