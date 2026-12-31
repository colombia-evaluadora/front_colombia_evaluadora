import { describe, expect, it } from "vitest"

import { buildQuery, parseQuery } from "@/components/search/query-syntax"
import { curricularReferenceSearchSyntax } from "@/features/academic-management/curricular-references/utils/search-syntax"

const syntax = curricularReferenceSearchSyntax([{ value: "5", label: "Media" }], [])

describe("sintaxis del buscador de referentes", () => {
  it("escribe el filtro Estado como término", () => {
    expect(buildQuery(syntax, { ...syntax.empty, active: "false" })).toBe("estado:(Inactivo)")
    expect(buildQuery(syntax, { ...syntax.empty, active: "true", search: "dba" })).toBe("estado:(Activo) dba")
  })

  it("lee el término Estado y no lo busca como nombre", () => {
    expect(parseQuery(syntax, "estado:(Inactivo)")).toEqual({ ...syntax.empty, active: "false" })
    expect(parseQuery(syntax, "estado:(Activo) nivel:(Media) dba")).toEqual({
      ...syntax.empty,
      active: "true",
      educationLevels: ["5"],
      search: "dba",
    })
  })
})
