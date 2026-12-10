import { describe, expect, it } from "vitest"

import { fechaDia, hora12, horarioPuesto, juradosAbreviados, nombreAbreviado } from "@/features/comunicaciones/procesos/lib/puestos"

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
