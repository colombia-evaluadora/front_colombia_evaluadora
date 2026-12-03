import { describe, expect, it } from "vitest"

import {
  EMPTY_TIC,
  isEmptyTic,
  normalizeTic,
  ticIssues,
  ticOptionAllowed,
  toCampusTic,
  toTicJson,
  type TicContext,
} from "@/features/establishment/campuses/lib/tic"

// Ids de ejemplo con su código interno, como los de TLISTA_VALOR.
const CODES: Record<number, string> = {
  1: "PANELES_SOLARES",
  2: "PAGINA_WEB",
  3: "REDES_SOCIALES",
  4: "OTRO",
  5: "INTRANET",
  6: "BUSCADORES",
  7: "REPORTES_PADRES",
  8: "PLATAFORMAS_VIRTUALES",
  9: "MUNICIPIO",
}
const ctx: TicContext = {
  codeOf: (id) => CODES[id],
  websiteRegistered: true,
  nonOfficial: false,
  offeredLevelIds: [50],
}

describe("TIC de la sede", () => {
  it("una sede sin TIC queda toda en Sin información y vuelve igual", () => {
    expect(toCampusTic(null)).toEqual(EMPTY_TIC)
    expect(isEmptyTic(toCampusTic(toTicJson(EMPTY_TIC)))).toBe(true)
  })

  it("convierte cantidades y textos al guardar y los lee de vuelta", () => {
    const tic = {
      ...EMPTY_TIC,
      phoneLine: true,
      phoneLines: "2",
      otherChangeCause: "  Traslado ",
      goods: [{ typeId: 10, inUse: "48", notInUse: "4", onLoan: "", atCampus: "40" }],
    }
    const json = toTicJson(tic)
    expect(json).toMatchObject({
      linea_telefonica: true,
      cantidad_lineas: 2,
      otra_causa: "Traslado",
      bienes: [{ tipo: 10, en_uso: 48, sin_uso: 4, en_prestamo: null, en_sede: 40 }],
    })
    expect(toCampusTic(json)).toMatchObject({
      phoneLines: "2",
      goods: [{ onLoan: "", atCampus: "40" }],
    })
  })

  it("vacía lo que deja de aplicar por los pases del formulario", () => {
    const tic = normalizeTic(
      {
        ...EMPTY_TIC,
        electricity: false,
        energyTypeIds: [1],
        internet: true,
        noInternetReasonIds: [9],
        webPresenceIds: [2, 3],
        socialNetworks: "3",
        changeCauseIds: [],
        otherChangeCause: "Algo",
        ticGoods: false,
        goods: [{ typeId: 10, inUse: "1", notInUse: "0", onLoan: "", atCampus: "" }],
        flexibleStrategyIds: [8],
        virtualPlatforms: "Moodle",
      },
      ctx,
    )
    expect(tic).toMatchObject({
      energyTypeIds: [],
      noInternetReasonIds: [],
      webPresenceIds: [2, 3],
      socialNetworks: "3",
      otherChangeCause: "",
      goods: [],
      virtualPlatforms: "Moodle",
    })
  })

  it("las opciones que dependen de otra respuesta (página web, intranet, reportes)", () => {
    const tic = { ...EMPTY_TIC, lan: false, internet: true }
    expect(ticOptionAllowed("PAGINA_WEB", tic, { websiteRegistered: false })).toBe(false)
    expect(ticOptionAllowed("INTRANET", tic, ctx)).toBe(false)
    expect(ticOptionAllowed("BUSCADORES", tic, ctx)).toBe(true)
    expect(ticOptionAllowed("REPORTES_PADRES", { ...tic, internet: false }, ctx)).toBe(false)
    const sinWeb = normalizeTic(
      { ...EMPTY_TIC, webPresenceIds: [2, 3] },
      { ...ctx, websiteRegistered: false },
    )
    expect(sinWeb.webPresenceIds).toEqual([3])
  })

  it("el origen de los bienes adicionales es solo del sector Oficial y la frecuencia de los niveles de la sede", () => {
    const base = {
      ...EMPTY_TIC,
      ticGoods: true,
      additionalOriginIds: [9],
      frequencies: [
        { levelId: 50, frequencyId: 1 },
        { levelId: 51, frequencyId: 1 },
      ],
    }
    expect(normalizeTic(base, { ...ctx, nonOfficial: true }).additionalOriginIds).toEqual([])
    expect(normalizeTic(base, ctx).frequencies).toEqual([{ levelId: 50, frequencyId: 1 }])
  })

  it("mientras las listas cargan no borra lo que depende de un código", () => {
    const tic = { ...EMPTY_TIC, changeCauseIds: [4], otherChangeCause: "Algo" }
    expect(normalizeTic(tic, { ...ctx, codeOf: () => undefined }).otherChangeCause).toBe("Algo")
  })

  it("valida cantidades, bienes y frecuencias en su fila", () => {
    const issues = ticIssues({
      ...EMPTY_TIC,
      phoneLines: "0",
      goods: [{ typeId: null, inUse: "10", notInUse: "", onLoan: "6", atCampus: "6" }],
      frequencies: [{ levelId: 50, frequencyId: null }],
    })
    expect(issues.map((i) => i.path.join("."))).toEqual([
      "phoneLines",
      "goods.0.typeId",
      "goods.0.notInUse",
      "goods.0.atCampus",
      "frequencies.0.frequencyId",
    ])
  })
})
