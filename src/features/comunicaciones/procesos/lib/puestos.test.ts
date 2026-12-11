import { describe, expect, it } from "vitest"

import {
  cursoCorto,
  documentoLegible,
  fechaDia,
  fechaHoraLocal,
  formatoCodigoEquipo,
  hora12,
  horarioPuesto,
  juradosAbreviados,
  nombreAbreviado,
} from "@/features/comunicaciones/procesos/lib/puestos"

describe("puestos de votación", () => {
  it("formatea la hora en 12 h con a. m. / p. m.", () => {
    expect(hora12("07:00")).toBe("7:00 a. m.")
    expect(hora12("12:15")).toBe("12:15 p. m.")
    expect(hora12("00:05")).toBe("12:05 a. m.")
    expect(hora12("15:00")).toBe("3:00 p. m.")
    expect(hora12("")).toBe("")
  })

  it("arma el horario del prototipo sin correr de día", () => {
    expect(fechaDia("2027-05-15")).toBe("15/05/2027")
    expect(horarioPuesto({ fecha: "2027-05-15", abre: "07:00", cierra: "15:00" })).toBe("15/05/2027 · 7:00 a. m. – 3:00 p. m.")
  })

  it("abrevia los nombres de los jurados", () => {
    expect(nombreAbreviado("Diego Docente Ruiz")).toBe("Diego D.")
    expect(nombreAbreviado("Rita")).toBe("Rita")
    expect(nombreAbreviado("ajeno@otro.co")).toBe("ajeno@otro.co")
    expect(juradosAbreviados([{ nombre: "Ana López" }, { nombre: "Luis Pérez" }])).toBe("Ana L., Luis P.")
  })
})

describe("jornada del puesto", () => {
  it("curso como en el prototipo", () => {
    expect(cursoCorto("9 A")).toBe("9°A")
    expect(cursoCorto("Transición B")).toBe("Transición B")
    expect(cursoCorto(null)).toBe("")
  })

  it("documento con puntos de miles solo si es numérico", () => {
    expect(documentoLegible("1002345678")).toBe("1.002.345.678")
    expect(documentoLegible("AB123")).toBe("AB123")
    expect(documentoLegible("123")).toBe("123")
  })

  it("fecha y hora locales", () => {
    const d = new Date(2027, 4, 15, 9, 5)
    expect(fechaHoraLocal(d.toISOString())).toEqual({ fecha: "15/05/2027", hora: "9:05 a. m." })
    expect(fechaHoraLocal(null)).toEqual({ fecha: "", hora: "" })
  })

  it("código del equipo con guion", () => {
    expect(formatoCodigoEquipo("k7m49qtr")).toBe("K7M4-9QTR")
    expect(formatoCodigoEquipo("K7M")).toBe("K7M")
    expect(formatoCodigoEquipo("K7M4-9QTR-XX")).toBe("K7M4-9QTR")
  })
})
