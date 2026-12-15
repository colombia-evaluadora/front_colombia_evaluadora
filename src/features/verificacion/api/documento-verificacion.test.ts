import { describe, expect, it } from "vitest"

import { NOMBRE_DOCUMENTO_GE, toDocumentoVerificacion } from "@/features/verificacion/api/documento-verificacion"

const CODIGO = "K7QM-4XPA-9TRB"
const doc = (raw: object) => {
  const r = toDocumentoVerificacion(raw, CODIGO)
  if (r.tipo !== "DOCUMENTO") throw new Error(r.tipo)
  return r.documento
}
const valor = (raw: object, etiqueta: string) => doc(raw).detalle.find((d) => d.etiqueta === etiqueta)?.valor

describe("toDocumentoVerificacion", () => {
  it.each([null, { tipo: null, estado: "NO_VALIDO" }, { tipo: "OTRO", estado: "VIGENTE" }, { tipo: "CARNE", estado: "NO_VALIDO" }])(
    "%j es No encontrado",
    (raw) => {
      expect(toDocumentoVerificacion(raw, CODIGO)).toEqual({ tipo: "NO_ENCONTRADO" })
    },
  )

  it.each(Object.entries(NOMBRE_DOCUMENTO_GE))("reconoce %s, que emite el SSO", (tipo, nombre) => {
    expect(valor({ tipo, estado: "VIGENTE" }, "Documento")).toBe(nombre)
  })

  it("muestra los datos básicos enmascarados y lo que se puede hacer (U.4.RES.1)", () => {
    const raw = {
      tipo: "BOLETIN", tipoDocumento: "BOLETIN", estado: "REEMPLAZADO", emitidoEn: "2027-04-15T10:42:00",
      actualizadoEn: "2027-05-02T08:00:00", institucion: "IE Central", dane: "168001000123", titular: "Valentina R. P.",
      documentoTipo: "TI", documentoUltimos4: "5432", grado: "10°", grupo: "10°A", anio: "2027", periodoNombre: "Período 2",
      conContenido: true, conArchivo: true,
    }
    expect(doc(raw)).toMatchObject({ estado: "REEMPLAZADO", reemplazadoEl: "02/05/2027", conContenido: true, conArchivo: true })
    expect(doc(raw).detalle).toEqual([
      { etiqueta: "Documento", valor: "Informe de período" },
      { etiqueta: "Establecimiento", valor: "IE Central · DANE 168001000123" },
      { etiqueta: "Titular", valor: "Valentina R. P." },
      { etiqueta: "Documento de identidad", valor: "TI …5432" },
      { etiqueta: "Grado", valor: "10° · 10°A" },
      { etiqueta: "Período", valor: "2027 · Período 2" },
      { etiqueta: "Generado", valor: "15/04/2027 10:42" },
    ])
  })

  it("un boletín sin copia guardada sigue en su página", () => {
    expect(toDocumentoVerificacion({ tipo: "BOLETIN", estado: "VIGENTE" }, CODIGO)).toEqual({ tipo: "BOLETIN_SIN_COPIA" })
  })

  it("el carné avisa si el estudiante ya no tiene matrícula vigente (U.4.RES.5)", () => {
    expect(doc({ tipo: "CARNE", estado: "VIGENTE", matriculaVigente: true }).estado).toBe("VIGENTE")
    expect(doc({ tipo: "CARNE", estado: "VIGENTE", matriculaVigente: false })).toMatchObject({
      estado: "SIN_MATRICULA",
      conContenido: false,
    })
  })
})
