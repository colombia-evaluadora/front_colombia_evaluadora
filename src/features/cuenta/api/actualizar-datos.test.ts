import { describe, expect, it } from "vitest"

import { portalActualizacion } from "@/mocks/db/actualizacion-datos"

import { resolverCatalogos } from "./actualizar-datos"

describe("resolverCatalogos", () => {
  const portal = resolverCatalogos(portalActualizacion())

  it("pone en cada campo las opciones de su catálogo", () => {
    const campos = portal.estudiantes[0].campos
    expect(campos.find((c) => c.codigo === "MUNICIPIO_ESTUDIANTE")?.opciones).toContainEqual({
      value: "68001",
      label: "Bucaramanga (Santander)",
    })
    expect(campos.find((c) => c.codigo === "TELEFONO_ESTUDIANTE")?.opciones).toBeNull()
    expect(portal.estudiantes[0].identidad.find((d) => d.campo === "TIPO_DOCUMENTO")?.opciones).toHaveLength(3)
  })

  it("conserva la solicitud pendiente y la ventana de cada persona", () => {
    expect(portal.estudiantes[0].identidad.find((d) => d.campo === "SEGUNDO_APELLIDO")?.solicitudPendiente).toBe("Morales")
    expect(portal.acudiente?.abierta).toBe(portal.abierta)
  })
})
