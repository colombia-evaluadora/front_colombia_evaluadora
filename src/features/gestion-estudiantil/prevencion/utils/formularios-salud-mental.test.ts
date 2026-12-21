import { describe, expect, it } from "vitest"

import {
  atencionParaBackend,
  validarAtencion,
  valoresAtencionVacios,
  type ValoresAtencion,
} from "@/features/gestion-estudiantil/prevencion/utils/formularios-salud-mental"

const AHORA = new Date(2026, 11, 21, 10)
const SENAL = "2026-12-01"
const PROPUESTA = "2026-12-28"

const atencion = (p: Partial<ValoresAtencion> = {}): ValoresAtencion => ({
  ...valoresAtencionVacios(),
  accion: "Se citó al acudiente.",
  fecha: new Date(2026, 11, 21),
  ...p,
})
const remision = (p: Partial<ValoresAtencion> = {}) =>
  atencion({ entidad: "7", motivo: "Se aísla y llora con frecuencia.", ...p })
const errores = (v: ValoresAtencion) => validarAtencion(v, SENAL, PROPUESTA, AHORA)

describe("validarAtencion", () => {
  it("sin Entidad remitida no exige ni valida la remisión", () => {
    expect(errores(atencion({ respuesta: "algo", recordatorios: [undefined] }))).toEqual({})
  })

  it("con Entidad remitida el motivo es obligatorio y la fecha esperada puede ser la propuesta", () => {
    expect(Object.keys(errores(remision({ motivo: "" })))).toEqual(["motivo"])
    expect(errores(remision())).toEqual({})
  })

  it("ajustar la fecha esperada exige motivo; elegir la propuesta no", () => {
    expect(errores(remision({ esperada: new Date(2026, 11, 28) }))).toEqual({})
    expect(Object.keys(errores(remision({ esperada: new Date(2026, 11, 30) })))).toEqual(["motivoAjuste"])
    expect(errores(remision({ esperada: new Date(2026, 11, 21), motivoAjuste: "Lo pidió la entidad" })).esperada).toBeDefined()
  })

  it("fecha de respuesta y respuesta recibida van juntas", () => {
    expect(Object.keys(errores(remision({ fechaRespuesta: new Date(2026, 11, 21) })))).toEqual(["respuesta"])
    expect(Object.keys(errores(remision({ respuesta: "Atendida" })))).toEqual(["fechaRespuesta"])
    expect(errores(remision({ fechaRespuesta: new Date(2026, 11, 20), respuesta: "Atendida" })).fechaRespuesta).toBeDefined()
  })

  it("recordatorios: con fecha, futuros y sin repetir", () => {
    const d = new Date(2026, 11, 23)
    expect(errores(remision({ recordatorios: [d] }))).toEqual({})
    for (const recordatorios of [[undefined], [new Date(2026, 11, 21)], [d, d]])
      expect(errores(remision({ recordatorios })).recordatorios).toBeDefined()
  })
})

describe("atencionParaBackend", () => {
  it("sin entidad manda solo la atención, aunque haya campos de remisión escritos", () => {
    expect(atencionParaBackend(3, atencion({ motivo: "Texto que quedó escrito" }), PROPUESTA)).toEqual({
      id: 3,
      ACCION: "Se citó al acudiente.",
      FK_ENTIDAD: null,
      FECHA: "2026-12-21",
    })
  })

  it("con la fecha propuesta no manda FECHA_ESPERADA; ajustada, va con su motivo", () => {
    expect(atencionParaBackend(3, remision(), PROPUESTA)).not.toHaveProperty("FECHA_ESPERADA")
    expect(
      atencionParaBackend(3, remision({ esperada: new Date(2026, 11, 30), motivoAjuste: " Lo pidió la entidad " }), PROPUESTA),
    ).toMatchObject({ FECHA_ESPERADA: "2026-12-30", MOTIVO_AJUSTE: "Lo pidió la entidad" })
  })

  it("con respuesta no manda recordatorios", () => {
    const recordatorios = [new Date(2026, 11, 23)]
    expect(atencionParaBackend(3, remision({ recordatorios }), PROPUESTA).RECORDATORIOS).toEqual(["2026-12-23"])
    const conRespuesta = atencionParaBackend(
      3,
      remision({ recordatorios, fechaRespuesta: new Date(2026, 11, 21), respuesta: "Atendida" }),
      PROPUESTA,
    )
    expect(conRespuesta).toMatchObject({ FECHA_RESPUESTA: "2026-12-21", RESPUESTA: "Atendida" })
    expect(conRespuesta).not.toHaveProperty("RECORDATORIOS")
  })
})
