import { describe, expect, it } from "vitest"

import {
  antecedenteTexto,
  documentoVinculo,
  exigeSoporteParaVerificar,
  fechaHoraVinculo,
} from "@/features/establishment/institution/utils/vinculos"

describe("vínculos de participación", () => {
  it("muestra el documento con su tipo y puntos de miles solo si es numérico", () => {
    expect(documentoVinculo("CC", "1098456321")).toBe("CC 1.098.456.321")
    expect(documentoVinculo("CE", "887766")).toBe("CE 887.766")
    expect(documentoVinculo("PA", "AB12345")).toBe("PA AB12345")
    expect(documentoVinculo(null, null)).toBe("")
  })

  it("formatea la fecha y hora del backend y deja «—» si no hay", () => {
    expect(fechaHoraVinculo("2027-05-02T14:35:10.123")).toBe("02/05/2027 14:35")
    expect(fechaHoraVinculo("2027-05-02")).toBe("02/05/2027")
    expect(fechaHoraVinculo(null)).toBe("—")
  })

  it("describe la matrícula histórica del exalumno", () => {
    expect(antecedenteTexto(null)).toBe("Sin matrícula histórica en el establecimiento")
    expect(antecedenteTexto({ matriculas: 1, ultimoAnio: "2019", ultimoGrado: "Once" })).toBe(
      "1 matrícula; la última en Once (2019)",
    )
    expect(antecedenteTexto({ matriculas: 3, ultimoAnio: null, ultimoGrado: null })).toBe("3 matrículas")
  })

  it("solo el exalumno con matrícula histórica se verifica sin soporte", () => {
    const antecedente = { matriculas: 1, ultimoAnio: "2019", ultimoGrado: "Once" }
    expect(exigeSoporteParaVerificar("EXALUMNO", antecedente)).toBe(false)
    expect(exigeSoporteParaVerificar("EXALUMNO", null)).toBe(true)
    expect(exigeSoporteParaVerificar("PERSONA_EXTERNA", antecedente)).toBe(true)
  })
})
