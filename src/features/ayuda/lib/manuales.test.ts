import { describe, expect, it } from "vitest"

import { manualesAyudaMock } from "@/mocks/db/ayuda"
import { buscarEnAyuda } from "@/features/ayuda/lib/busqueda"
import {
  armarModulos,
  articuloDePantalla,
  leerManual,
  modulosDelPerfil,
  pieDeVersion,
  validarManuales,
} from "@/features/ayuda/lib/manuales"

const MANUAL = `---
modulo: Cobertura Educativa
rutas: /app/cobertura
---

## ¿Qué hace el módulo?

Gestiona al estudiante.

## Retirar a un estudiante
<!-- pantallas: /app/cobertura/matricula -->

Use el menú de la fila.

### Después del retiro

La reserva se libera. Vea [la vista](/app/ayuda/cobertura-educativa/que-hace-el-modulo).
`

describe("manuales de ejemplo", () => {
  it("pasan la validación: si falla, la versión no se publica", () => {
    expect(validarManuales(Object.fromEntries(manualesAyudaMock.map((m) => [m.archivo, m.contenido])))).toEqual([])
  })
})

describe("leerManual", () => {
  it("arma un artículo por ##, con sus pantallas y sus secciones ###", () => {
    const m = leerManual("cobertura.md", MANUAL)
    expect(m.modulo).toBe("Cobertura Educativa")
    expect(m.rutas).toEqual(["/app/cobertura"])
    expect(m.articulos.map((a) => a.slug)).toEqual(["que-hace-el-modulo", "retirar-a-un-estudiante"])
    expect(m.articulos[1].pantallas).toEqual(["/app/cobertura/matricula"])
    expect(m.articulos[1].secciones).toEqual([{ id: "despues-del-retiro", titulo: "Después del retiro" }])
    expect(m.articulos[1].cuerpo).not.toContain("pantallas:")
  })

  it("marca un módulo sin manual con la excepción Ayuda no disponible aún", () => {
    const [m] = armarModulos({
      "b.md": "---\nmodulo: Bitácora\nrutas: /app/registro-de-actividad\nsinManual: true\n---\n",
    })
    expect(m).toMatchObject({ slug: "bitacora", sinManual: true, articulos: [] })
  })

  it("rechaza encabezados incompletos y enlaces internos rotos", () => {
    const errores = validarManuales({
      "a.md": "---\nrutas: /app/x\n---\n\n## Uno\n\nTexto.",
      "b.md": "---\nmodulo: B\n---\n\n## Dos\n\nVea [esto](/app/ayuda/b/no-existe).",
    })
    expect(errores).toEqual([
      "a.md: falta «modulo» en el encabezado.",
      "B › Dos: el enlace /app/ayuda/b/no-existe no lleva a ningún artículo.",
    ])
  })
})

describe("perfil y pantalla", () => {
  const modulos = armarModulos({
    "0.md": "---\nmodulo: Primeros pasos\n---\n\n## Mi cuenta\n\nTexto.",
    "1.md": MANUAL,
    "2.md": "---\nmodulo: Comunicaciones\nrutas: /app/comunicaciones\n---\n\n## Qué hace\n\nTexto.",
  })

  it("cada persona ve solo los módulos de su menú, más Primeros pasos", () => {
    const vistos = modulosDelPerfil(modulos, ["/app/cobertura/matricula"]).map((m) => m.slug)
    expect(vistos).toEqual(["primeros-pasos", "cobertura-educativa"])
  })

  it("el ícono ? abre el artículo de la pantalla o, si no hay, el primero del módulo", () => {
    expect(articuloDePantalla(modulos, "/app/cobertura/matricula/detalle/7")?.slug).toBe("retirar-a-un-estudiante")
    expect(articuloDePantalla(modulos, "/app/cobertura/inscritos")?.slug).toBe("que-hace-el-modulo")
    expect(articuloDePantalla(modulos, "/app/otra")).toBeNull()
  })

  it("la búsqueda ignora tildes, solo mira lo del perfil y resalta el fragmento", () => {
    const visibles = modulosDelPerfil(modulos, ["/app/cobertura"])
    const [r] = buscarEnAyuda(visibles, "despues")
    expect(r.articulo.slug).toBe("retirar-a-un-estudiante")
    expect(r.coincidencia).toBe("Después")
    expect(buscarEnAyuda(visibles, "Qué hace").map((x) => x.articulo.moduloSlug)).toEqual(["cobertura-educativa"])
  })
})

describe("pieDeVersion", () => {
  it("lleva la versión y la fecha de la última carga", () => {
    expect(pieDeVersion("2026.12.04-abc1234", "2026-12-04")).toBe("Ayuda de la versión 2026.12.04-abc1234 · actualizada el 04/12/2026")
    expect(pieDeVersion("0000.00.00-dev", null)).toBe("Ayuda de la versión 0000.00.00-dev")
  })
})
