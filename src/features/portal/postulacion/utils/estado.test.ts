import { describe, expect, it } from "vitest"

import type {
  Postulacion,
  PostulacionVigente,
} from "@/features/portal/postulacion/api/types"
import {
  etiquetaEstadoOpcion,
  pieOrigen,
  posicionEnLista,
  resumenPostulacion,
  textoAyudaPostular,
  textoResultado,
  textoSinPostulacion,
  tituloPostulacion,
  vistaPostulacion,
} from "@/features/portal/postulacion/utils/estado"

const vigente: PostulacionVigente = {
  id: 1,
  numero: "0047",
  estado: "INSCRITO",
  registradaPor: "ESTUDIANTE",
  registro: "2027-02-03",
  resultadoPublicado: false,
  posicion: null,
  limiteMatricula: "2027-03-05",
  motivoAnulacion: "",
  opcion: {
    orden: 1,
    receptor: "ITC",
    esAdscripcion: true,
    sede: "Sede Principal",
    jornada: "Tarde",
    grado: "Décimo",
    especialidad: "Contabilidad",
    cupoId: 101,
  },
}

const base: Postulacion = {
  anio: 2027,
  grado: "Décimo",
  grupo: "10°B",
  jornada: "Mañana",
  establecimiento: "IE Central",
  convocatoria: {
    id: 1,
    receptor: "ITC",
    forma: "ABIERTA",
    estado: "EN_POSTULACION",
    inicio: "2027-02-01",
    cierre: "2027-02-15",
    publicacion: "2027-02-22",
    limiteMatricula: "2027-03-05",
    listaEspera: false,
  },
  postulacion: null,
  puedePostular: true,
  puedeModificar: false,
  puedeAnular: false,
  opciones: { especialidadPrincipalId: null, convocatorias: [] },
}

describe("vistaPostulacion", () => {
  it("sin postulación y con opciones muestra el formulario", () => {
    expect(vistaPostulacion(base)).toBe("formulario")
  })

  it("con postulación Inscrita muestra la vigente y con resultados publicados Registrado, los resultados", () => {
    expect(vistaPostulacion({ ...base, puedePostular: false, opciones: null, postulacion: vigente })).toBe("vigente")
    const registrada = { ...vigente, estado: "REGISTRADO" as const, resultadoPublicado: true }
    expect(vistaPostulacion({ ...base, postulacion: registrada, opciones: null })).toBe("resultados")
    expect(vistaPostulacion({ ...base, postulacion: { ...registrada, resultadoPublicado: false }, opciones: null })).toBe("vigente")
  })

  it("una postulación Anulada permite postular de nuevo", () => {
    expect(vistaPostulacion({ ...base, postulacion: { ...vigente, estado: "ANULADA" } })).toBe("formulario")
  })

  it("la forma por el origen es de solo lectura, con o sin postulación", () => {
    const origen = { ...base, puedePostular: false, opciones: null, convocatoria: { ...base.convocatoria!, forma: "ORIGEN" as const } }
    expect(vistaPostulacion(origen)).toBe("origen")
    expect(vistaPostulacion({ ...origen, postulacion: vigente })).toBe("vigente")
  })

  it("sin convocatoria o con la convocatoria cerrada no hay formulario", () => {
    expect(vistaPostulacion({ ...base, convocatoria: null, puedePostular: false, opciones: null })).toBe("sin-convocatoria")
    const cerrada = { ...base, puedePostular: false, opciones: null, convocatoria: { ...base.convocatoria!, estado: "CERRADA" as const } }
    expect(vistaPostulacion(cerrada)).toBe("sin-postulacion")
    expect(textoSinPostulacion(cerrada)).toContain("15/02/2027")
    expect(textoSinPostulacion({ ...base, convocatoria: null })).toBe(
      "No hay una convocatoria de especialidades abierta para su estudiante.",
    )
  })
})

describe("textos de la postulación", () => {
  it("títulos, ayudas y resumen del prototipo", () => {
    expect(tituloPostulacion("resultados", 2027)).toBe("Resultados de la postulación 2027")
    expect(tituloPostulacion("vigente", 2027)).toBe("Postulación a especialidades 2027")
    expect(textoAyudaPostular("2027-02-15", "2027-02-22")).toBe(
      "Puedes postularte hasta el 15/02/2027. Los resultados se publican el 22/02/2027.",
    )
    expect(resumenPostulacion(base, vigente, { conRegistro: true })).toBe(
      "Postulación 0047 · Décimo · Mañana · Registrada por el estudiante el 03/02/2027",
    )
  })

  it("el resultado nombra la especialidad, el receptor y el límite de matrícula", () => {
    expect(textoResultado("Sara Lucía Prada Gómez", { ...vigente, estado: "REGISTRADO" })).toBe(
      "Sara tiene cupo en Contabilidad (ITC, jornada tarde). ITC hará la matrícula complementaria hasta el 05/03/2027.",
    )
  })

  it("Inscrito se ve Pendiente en la fila y la lista de espera lleva su posición", () => {
    expect(etiquetaEstadoOpcion("INSCRITO")).toBe("Pendiente")
    const espera = { ...vigente, estado: "EN_LISTA_ESPERA" as const, posicion: 1 }
    expect(posicionEnLista(espera)).toBe("Posición 1")
    expect(pieOrigen(base, espera)?.texto).toContain("(15/02/2027)")
    expect(pieOrigen(base, { ...vigente, estado: "REGISTRADO" })?.texto).toBe(
      "Debes presentarte en ITC antes del 05/03/2027 para completar la matrícula.",
    )
  })
})
