import { describe, expect, it } from "vitest"

import {
  EMPTY_CONDITIONS,
  isEmptyConditions,
  sameConditions,
  toCampusConditions,
  toConditionsBody,
  toggleExclusive,
} from "@/features/establishment/campuses/lib/conditions"

describe("condiciones de la sede", () => {
  it("una sede sin fila queda toda en Sin información", () => {
    expect(toCampusConditions(null)).toEqual(EMPTY_CONDITIONS)
    expect(isEmptyConditions(EMPTY_CONDITIONS)).toBe(true)
  })

  it("compara sin importar el orden de los clics ni las plantas vacías", () => {
    const a = { ...EMPTY_CONDITIONS, serviceIds: [3, 1], physicalPlants: ["Calle 10 # 4-20 ", ""] }
    const b = { ...EMPTY_CONDITIONS, serviceIds: [1, 3], physicalPlants: ["Calle 10 # 4-20"] }
    expect(sameConditions(a, b)).toBe(true)
    expect(sameConditions(a, { ...b, accessibleRamps: false })).toBe(false)
  })

  it("un Sí/No sin responder viaja en null y las plantas solo en el sector No oficial", () => {
    const c = { ...EMPTY_CONDITIONS, enclosure: true, physicalPlants: [" Calle 10 # 4-20 "] }
    expect(toConditionsBody(c, true)).toMatchObject({
      ENCERRAMIENTO: true,
      ACCESO_SEGURO: null,
      PLANTAS_FISICAS: ["Calle 10 # 4-20"],
    })
    expect(toConditionsBody(c, false).PLANTAS_FISICAS).toEqual([])
  })

  it("No aplica no se combina con otra zona de riesgo", () => {
    const orden = [10, 11, 12, 99]
    expect(toggleExclusive([10, 11], 99, true, orden, 99)).toEqual([99])
    expect(toggleExclusive([99], 12, true, orden, 99)).toEqual([12])
    expect(toggleExclusive([12], 10, true, orden, 99)).toEqual([10, 12])
    expect(toggleExclusive([10, 12], 10, false, orden, 99)).toEqual([12])
  })

  it("lee la fila del SSO con ids numéricos", () => {
    const c = toCampusConditions({
      fk_tlv_estado_infraestructura: 5,
      rampas_accesibles: true,
      acceso_seguro: null,
      encerramiento: false,
      espacios_recreativos: null,
      bibliotecas_publicas: null,
      biblioteca_escolar: null,
      huerta_escolar: null,
      bienestar_estudiantil: null,
      bienestar_docente: null,
      zonas_riesgo: [7],
      servicios: null,
      laboratorios: [],
      jornadas_complementarias: [8, 9],
      plantas_fisicas: ["Calle 10 # 4-20"],
      no_oficial: true,
    })
    expect(c).toMatchObject({
      infrastructureStateId: 5,
      accessibleRamps: true,
      safeAccess: null,
      enclosure: false,
      serviceIds: [],
      complementarySessionIds: [8, 9],
    })
  })
})
