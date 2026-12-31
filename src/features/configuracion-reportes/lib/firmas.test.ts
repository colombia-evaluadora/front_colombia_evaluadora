import { describe, expect, it } from "vitest"

import { encargadoFormSchema, firmanteFormSchema, type EncargadoFormValues, type FirmanteFormValues } from "@/features/configuracion-reportes/api/schema"
import type { Encargado, Firmante } from "@/features/configuracion-reportes/api/types"
import {
  cargoMostradoPorDefecto,
  cargosDisponibles,
  cargosUsados,
  encargadoVigente,
  fechaCorta,
  puedeAgregarFirmante,
  requiereFuncionario,
  siguienteOrden,
  textoSinFuncionario,
  tieneEncargado,
} from "@/features/configuracion-reportes/lib/firmas"

const firmante = (extra: Partial<Firmante> = {}): Firmante => ({
  orden: 1,
  cargo: "RECTOR",
  cargoNombre: "Rector(a)",
  origen: null,
  protegido: true,
  fkFuncionario: null,
  funcionario: "Martha Lucía Pardo Gómez",
  cargoMostrado: "Rectora",
  sinFuncionario: false,
  ...extra,
})

const rector = firmante()
const secretario = firmante({
  orden: 2,
  cargo: "SECRETARIO",
  cargoNombre: "Secretario(a)",
  funcionario: "Gloria Inés Mantilla Ardila",
  cargoMostrado: "Secretaria",
})

const encargado = (extra: Partial<Encargado> = {}): Encargado => ({
  cargo: "RECTOR",
  cargoNombre: "Rector(a)",
  fkFuncionario: 14,
  funcionario: "Carlos Pérez Ruiz",
  cargoMostrado: "Rector encargado",
  desde: "2027-10-15",
  hasta: "2027-10-30",
  ...extra,
})

describe("cargos de los firmantes", () => {
  it("cada cargo va una vez: quedan los que el documento no usa", () => {
    expect(cargosDisponibles([rector, secretario])).toEqual(["COORDINADOR", "RESPONSABLE_GRUPO", "OTRO_FUNCIONARIO"])
  })

  it("al modificar un firmante, su propio cargo sigue disponible", () => {
    expect(cargosDisponibles([rector, secretario], rector)).toContain("RECTOR")
    expect(cargosUsados([rector, secretario], rector)).toEqual(["SECRETARIO"])
  })

  it("el funcionario se elige solo con Coordinador y Otro funcionario", () => {
    expect(requiereFuncionario("COORDINADOR")).toBe(true)
    expect(requiereFuncionario("OTRO_FUNCIONARIO")).toBe(true)
    expect(requiereFuncionario("RECTOR")).toBe(false)
    expect(requiereFuncionario("RESPONSABLE_GRUPO")).toBe(false)
  })

  it("el cargo que se muestra arranca con el nombre del cargo", () => {
    expect(cargoMostradoPorDefecto("SECRETARIO")).toBe("Secretario(a)")
    expect(cargoMostradoPorDefecto("")).toBe("")
  })
})

describe("orden y máximo de firmantes", () => {
  it("propone el primer orden libre y se llena con tres", () => {
    expect(siguienteOrden([])).toBe(1)
    expect(siguienteOrden([rector, secretario])).toBe(3)
    expect(siguienteOrden([secretario])).toBe(1)
    expect(puedeAgregarFirmante([rector, secretario])).toBe(true)
    expect(puedeAgregarFirmante([rector, secretario, firmante({ orden: 3, cargo: "COORDINADOR" })])).toBe(false)
  })
})

describe("firmante encargado", () => {
  it("un cargo con encargado no se puede quitar", () => {
    expect(tieneEncargado("RECTOR", [encargado()])).toBe(true)
    expect(tieneEncargado("SECRETARIO", [encargado()])).toBe(false)
    expect(tieneEncargado(null, [encargado()])).toBe(false)
  })

  it("el vigente es el que incluye la fecha de hoy, con los dos bordes", () => {
    const e = encargado()
    expect(encargadoVigente([e], "2027-10-14")).toBeNull()
    expect(encargadoVigente([e], "2027-10-15")).toBe(e)
    expect(encargadoVigente([e], "2027-10-30")).toBe(e)
    expect(encargadoVigente([e], "2027-10-31")).toBeNull()
  })

  it("con varios vigentes gana el que empezó después", () => {
    const antiguo = encargado({ desde: "2027-10-01", hasta: "2027-12-31" })
    const reciente = encargado({ desde: "2027-10-20", hasta: "2027-10-25", fkFuncionario: 15 })
    expect(encargadoVigente([antiguo, reciente], "2027-10-22")).toBe(reciente)
  })

  it("da la fecha corta de la vigencia", () => {
    expect(fechaCorta("2027-10-15")).toBe("15/10/2027")
    expect(fechaCorta("2027-10-15T08:00:00")).toBe("15/10/2027")
  })
})

describe("firmanteFormSchema", () => {
  const valores = (extra: Partial<FirmanteFormValues> = {}): FirmanteFormValues => ({
    cargo: "COORDINADOR",
    fkFuncionario: "13",
    cargoMostrado: "Coordinadora académica",
    orden: "3",
    ...extra,
  })
  const mensajes = (v: FirmanteFormValues, otros: Firmante[] = [rector, secretario]) => {
    const r = firmanteFormSchema(otros).safeParse(v)
    return r.success ? {} : Object.fromEntries(r.error.issues.map((i) => [String(i.path[0]), i.message]))
  }

  it("acepta Coordinador con funcionario, cargo que se muestra y el orden que falta", () => {
    expect(mensajes(valores())).toEqual({})
  })

  it("Rector(a), Secretario(a) y Responsable de grupo no piden funcionario", () => {
    expect(mensajes(valores({ cargo: "RESPONSABLE_GRUPO", fkFuncionario: "" }))).toEqual({})
  })

  it("Coordinador y Otro funcionario lo exigen", () => {
    expect(mensajes(valores({ fkFuncionario: "" }))).toEqual({
      fkFuncionario: "Elija el funcionario que firma.",
    })
    expect(mensajes(valores({ cargo: "OTRO_FUNCIONARIO", fkFuncionario: "" })).fkFuncionario).toBe("Elija el funcionario que firma.")
  })

  it("pide el cargo y no admite uno repetido", () => {
    expect(mensajes(valores({ cargo: "", fkFuncionario: "" })).cargo).toBe("Elija el cargo del firmante.")
    expect(mensajes(valores({ cargo: "RECTOR", fkFuncionario: "" })).cargo).toBe("Cada cargo solo puede aparecer una vez en el documento.")
  })

  it("el cargo que se muestra va de 3 a 60 caracteres", () => {
    const rechazo = "El cargo que se muestra debe tener entre 3 y 60 caracteres."
    expect(mensajes(valores({ cargoMostrado: "ab" })).cargoMostrado).toBe(rechazo)
    expect(mensajes(valores({ cargoMostrado: "  a  " })).cargoMostrado).toBe(rechazo)
    expect(mensajes(valores({ cargoMostrado: "x".repeat(61) })).cargoMostrado).toBe(rechazo)
    expect(mensajes(valores({ cargoMostrado: "x".repeat(60) }))).toEqual({})
  })

  it("el orden va de 1 a 3 y no se repite", () => {
    expect(mensajes(valores({ orden: "0" })).orden).toBe("El orden del firmante debe estar entre 1 y 3.")
    expect(mensajes(valores({ orden: "4" })).orden).toBe("El orden del firmante debe estar entre 1 y 3.")
    expect(mensajes(valores({ orden: "" })).orden).toBe("El orden del firmante debe estar entre 1 y 3.")
    expect(mensajes(valores({ orden: "2" })).orden).toBe("Dos firmantes no pueden tener el mismo orden.")
  })
})

describe("encargadoFormSchema", () => {
  const valores = (extra: Partial<EncargadoFormValues> = {}): EncargadoFormValues => ({
    cargo: "RECTOR",
    fkFuncionario: "14",
    cargoMostrado: "Rector encargado",
    desde: "2027-10-15",
    hasta: "2027-10-30",
    ...extra,
  })
  const mensajes = (v: EncargadoFormValues) => {
    const r = encargadoFormSchema().safeParse(v)
    return r.success ? {} : Object.fromEntries(r.error.issues.map((i) => [String(i.path[0]), i.message]))
  }

  it("acepta un encargado completo, también de un solo día", () => {
    expect(mensajes(valores())).toEqual({})
    expect(mensajes(valores({ hasta: "2027-10-15" }))).toEqual({})
  })

  it("pide a quién reemplaza, el funcionario y las dos fechas", () => {
    expect(mensajes(valores({ cargo: "", fkFuncionario: "", desde: "", hasta: "" }))).toEqual({
      cargo: "Elija a quién reemplaza.",
      fkFuncionario: "Elija el funcionario encargado.",
      desde: "Indique desde cuándo es vigente el firmante encargado.",
      hasta: "Indique hasta cuándo es vigente el firmante encargado.",
    })
  })

  it("Vigente hasta no puede ser anterior a Vigente desde", () => {
    expect(mensajes(valores({ hasta: "2027-10-14" })).hasta).toBe('La fecha "Vigente hasta" debe ser igual o posterior a "Vigente desde".')
  })

  it("el cargo que se muestra va de 3 a 60 caracteres", () => {
    expect(mensajes(valores({ cargoMostrado: "ab" })).cargoMostrado).toBe("El cargo que se muestra debe tener entre 3 y 60 caracteres.")
  })
})

describe("firmantes de origen (sin cargo)", () => {
  const origen = firmante({ cargo: null, cargoNombre: null, origen: "QUIEN_GENERA", funcionario: null, cargoMostrado: "Elaboró" })

  it("se modifican sin elegir cargo; uno con cargo lo sigue exigiendo", () => {
    const v: FirmanteFormValues = { cargo: "", fkFuncionario: "", cargoMostrado: "Elaboró", orden: "2" }
    expect(firmanteFormSchema([], 3, false, true).safeParse(v).success).toBe(true)
    expect(firmanteFormSchema([]).safeParse(v).error?.issues[0]?.message).toBe("Elija el cargo del firmante.")
  })

  it("la tabla no dice que la firma se omite", () => {
    expect(textoSinFuncionario(origen, [], "2027-10-20")).toBe("Quien genera el documento")
    expect(textoSinFuncionario({ ...origen, origen: "MATRICULA" }, [], "2027-10-20")).toBe("Lo pone la matrícula")
    expect(textoSinFuncionario({ ...origen, origen: "PARTICIPANTES_ACTA" }, [], "2027-10-20")).toBe("Los participantes del acta")
  })

  it("un cargo sin titular dice quién es el encargado vigente", () => {
    const sinTitular = firmante({ funcionario: null })
    const e = encargado()
    expect(textoSinFuncionario(sinTitular, [e], e.desde)).toBe(`Firma el encargado: ${e.funcionario}`)
    expect(textoSinFuncionario(sinTitular, [e], "1999-01-01")).toBe("Sin funcionario: la firma se omite")
  })
})

describe("rechazos del firmante encargado", () => {
  const e = encargado()
  const base: EncargadoFormValues = { cargo: e.cargo, fkFuncionario: "77", cargoMostrado: "Rector encargado", desde: e.desde, hasta: e.hasta }
  const mensajes = (v: EncargadoFormValues) =>
    encargadoFormSchema([e], [firmante({ fkFuncionario: 5 })])
      .safeParse(v)
      .error?.issues.map((i) => i.message) ?? []

  it("vigencias que se cruzan en el mismo cargo, también por un solo día", () => {
    expect(mensajes({ ...base, desde: e.hasta, hasta: "2099-12-31" })).toEqual(["Hay dos firmantes encargados de Rector(a) con vigencias que se cruzan."])
    expect(mensajes({ ...base, desde: "2099-01-01", hasta: "2099-12-31" })).toEqual([])
  })

  it("el propio titular y el responsable de grupo", () => {
    expect(mensajes({ ...base, fkFuncionario: "5", desde: "2099-01-01", hasta: "2099-12-31" })).toEqual([
      "El firmante encargado de Rector(a) no puede ser su propio titular.",
    ])
    expect(mensajes({ ...base, cargo: "RESPONSABLE_GRUPO" })).toEqual([
      "El cargo Responsable de grupo no admite firmante encargado: lo define el grupo de cada estudiante.",
    ])
  })
})
