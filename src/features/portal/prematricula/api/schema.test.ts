import { describe, expect, it } from "vitest"

import {
  DESTINO_OTRO,
  prematriculaSchema,
  toGuardarBody,
  valoresIniciales,
  type PrematriculaFormValues,
} from "@/features/portal/prematricula/api/schema"
import type {
  Prematricula,
  ReservaPrematricula,
  TrasladoPrematricula,
} from "@/features/portal/prematricula/api/types"

const base: Prematricula = {
  matriculaId: 1,
  estudiante: "Ana Sofía Pérez Gómez",
  establecimientoId: 10,
  gradoActual: "Sexto",
  grupoActual: "6°A",
  jornadaActual: "Mañana",
  gradoSiguiente: "Séptimo",
  noRenovacion: false,
  enLinea: true,
  plazo: "2027-11-30",
  plazoVencido: false,
  reserva: null,
}

const reserva = (r: Partial<ReservaPrematricula> = {}): ReservaPrematricula => ({
  id: 5,
  establecimiento: "IE Central",
  decision: "CONTINUA",
  motivoRetiroId: null,
  motivoRetiro: "",
  grado: "Séptimo",
  sede: "IE Central",
  jornada: "Mañana",
  estado: "RESERVADA",
  estadoNombre: "Reservada",
  confirmadaAcudiente: false,
  confirmadaAt: null,
  motivoLiberacion: null,
  motivoLiberacionNombre: "",
  fechaLiberacion: null,
  traslado: null,
  ...r,
})

const traslado = (t: Partial<TrasladoPrematricula> = {}): TrasladoPrematricula => ({
  destinoId: 20,
  destino: "IE Norte",
  fueraPlataforma: false,
  motivoId: 7,
  motivo: "Cambio de domicilio",
  sedePreferidaId: 3,
  sedePreferida: "Sede 2",
  jornadaPreferidaId: 4,
  jornadaPreferida: "Mañana",
  tieneHermano: false,
  documentoHermano: "",
  compartirSoportes: true,
  observacion: "",
  estado: "PENDIENTE",
  estadoNombre: "Pendiente",
  solicitadoAt: null,
  motivoRechazo: "",
  ...t,
})

const decisiones = [
  { id: 101, valor: "CONTINUA", nombre: "Continúa" },
  { id: 102, valor: "SOLICITA_TRASLADO", nombre: "Solicita traslado" },
  { id: 103, valor: "SE_RETIRA", nombre: "Se retira" },
]

const errores = (v: PrematriculaFormValues) => {
  const r = prematriculaSchema.safeParse(v)
  return r.success
    ? {}
    : Object.fromEntries(r.error.issues.map((i) => [String(i.path[0]), i.message]))
}

describe("valoresIniciales", () => {
  it("sin reserva abre sin decisión", () => {
    expect(valoresIniciales(base).decision).toBe("")
  })

  it("la reserva de Reservar cupos abre con Continúa (W.5.PRE.1a)", () => {
    expect(valoresIniciales({ ...base, reserva: reserva() }).decision).toBe("CONTINUA")
  })

  it("con No renovación del cupo nunca marca Continúa (W.5.EXC.1)", () => {
    expect(valoresIniciales({ ...base, noRenovacion: true, reserva: reserva() }).decision).toBe("")
  })

  it("una cancelada por la familia vuelve a abrir vacía", () => {
    const r = reserva({ estado: "LIBERADA", motivoLiberacion: "FAMILIA_DESISTE" })
    expect(valoresIniciales({ ...base, reserva: r }).decision).toBe("")
  })

  it("Cambiar con un traslado pendiente trae sus datos", () => {
    const v = valoresIniciales({ ...base, reserva: reserva({ traslado: traslado() }) })
    expect(v).toMatchObject({
      decision: "SOLICITA_TRASLADO",
      destino: "20",
      motivoTrasladoId: 7,
      preferida: "3|4",
      compartirSoportes: true,
      autorizaDatos: false,
    })
  })

  it("un traslado fuera de la plataforma trae el nombre con Otro", () => {
    const r = reserva({
      estado: "LIBERADA",
      traslado: traslado({
        fueraPlataforma: true,
        destinoId: null,
        destino: "Colegio X",
        estado: null,
      }),
    })
    expect(valoresIniciales({ ...base, reserva: r })).toMatchObject({
      destino: DESTINO_OTRO,
      nombreDestino: "Colegio X",
    })
  })
})

describe("prematriculaSchema", () => {
  const vacio = valoresIniciales(base)

  it("pide la decisión", () => {
    expect(errores(vacio)).toHaveProperty("decision")
  })

  it("Se retira pide el motivo", () => {
    expect(errores({ ...vacio, decision: "SE_RETIRA" })).toHaveProperty("motivoRetiroId")
    expect(errores({ ...vacio, decision: "SE_RETIRA", motivoRetiroId: 9 })).toEqual({})
  })

  it("Otro solo pide el nombre", () => {
    expect(
      errores({
        ...vacio,
        decision: "SOLICITA_TRASLADO",
        destino: DESTINO_OTRO,
        nombreDestino: "Colegio X",
      }),
    ).toEqual({})
  })

  it("un destino de la plataforma pide motivo; la autorización es opcional", () => {
    const e = errores({ ...vacio, decision: "SOLICITA_TRASLADO", destino: "20" })
    expect(e).toHaveProperty("motivoTrasladoId")
    expect(e).not.toHaveProperty("autorizaDatos")
  })

  it("valida el documento del hermano", () => {
    const v = {
      ...vacio,
      decision: "SOLICITA_TRASLADO" as const,
      destino: "20",
      motivoTrasladoId: 7,
      autorizaDatos: true,
    }
    expect(errores({ ...v, tieneHermano: true, documentoHermano: "12.3" })).toHaveProperty(
      "documentoHermano",
    )
    expect(errores({ ...v, tieneHermano: true, documentoHermano: "1098000111" })).toEqual({})
  })
})

describe("toGuardarBody", () => {
  it("Continúa manda solo la decisión", () => {
    expect(toGuardarBody({ ...valoresIniciales(base), decision: "CONTINUA" }, decisiones)).toEqual({
      FK_TLV_DECISION: 101,
      FK_TLV_MOTIVO_RETIRO: undefined,
      TRASLADO: undefined,
    })
  })

  it("el traslado viaja como texto JSON con la sede y la jornada separadas", () => {
    const body = toGuardarBody(
      {
        ...valoresIniciales(base),
        decision: "SOLICITA_TRASLADO",
        destino: "20",
        motivoTrasladoId: 7,
        preferida: "3|4",
        autorizaDatos: true,
      },
      decisiones,
    )
    expect(body.FK_TLV_DECISION).toBe(102)
    expect(JSON.parse(body.TRASLADO as string)).toMatchObject({
      FK_TESTABLECIMIENTO_DESTINO: 20,
      FK_TLV_MOTIVO_TRASLADO: 7,
      FK_TSEDE_PREFERIDA: 3,
      FK_TLV_JORNADA_PREFERIDA: 4,
      TIENE_HERMANO: false,
      AUTORIZA_DATOS: true,
    })
  })

  it("fuera de la plataforma solo manda el nombre", () => {
    const body = toGuardarBody(
      {
        ...valoresIniciales(base),
        decision: "SOLICITA_TRASLADO",
        destino: DESTINO_OTRO,
        nombreDestino: " Colegio X ",
      },
      decisiones,
    )
    expect(JSON.parse(body.TRASLADO as string)).toEqual({
      NOMBRE_ESTABLECIMIENTO_DESTINO: "Colegio X",
    })
  })
})
