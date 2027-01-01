import { describe, expect, it } from "vitest"

import { toNavItemDtos, type MenuSource } from "@/features/navigation/api/menu-mapper"

const menu = (m: Partial<MenuSource> & Pick<MenuSource, "id" | "name">): MenuSource => ({
  icon: null,
  path: null,
  menuOrder: m.id,
  idParent: null,
  visible: true,
  ...m,
})

describe("toNavItemDtos", () => {
  it("oculta los menús legacy de Comunicaciones si la persona tiene los del portal", () => {
    const portal = [
      menu({ id: 9050, name: "Comunicaciones", path: null }),
      menu({ id: 9051, name: "Comunicados", path: "/app/portal/comunicados", idParent: 9050 }),
    ]
    const legacy = [
      menu({ id: 916, name: "Comunicaciones", path: "/app/comunicaciones/chat" }),
      menu({ id: 917, name: "Chat", path: "/app/comunicaciones/chat", idParent: 916 }),
      menu({ id: 936, name: "Procesos", path: "/app/comunicaciones/procesos" }),
      menu({ id: 957, name: "Notificaciones", path: "/app/notificaciones", idParent: 916 }),
    ]
    expect(toNavItemDtos([...portal, ...legacy]).map((i) => i.url)).toEqual(["/app/portal/comunicados"])
    expect(toNavItemDtos(legacy).map((i) => i.url)).toEqual(["/app/comunicaciones/chat", "/app/comunicaciones/procesos"])
  })

  it("no dibuja los menús que solo existen en PIGSE", () => {
    const items = toNavItemDtos([
      menu({ id: 856, name: "Administración" }),
      menu({ id: 921, name: "Parámetros de edad", path: "/app/administracion/parametros-edad", idParent: 856 }),
      menu({ id: 940, name: "Supervisores territoriales", path: "/app/administracion/supervisores-territoriales", idParent: 856 }),
      menu({ id: 941, name: "Administradores territoriales", path: "/app/administracion/administradores-territoriales", idParent: 856 }),
    ])
    expect(items[0].items?.map((i) => i.title)).toEqual(["Parámetros de edad"])
  })

  it("un grupo con hijos hereda la ruta del primer hijo e ignora la suya", () => {
    const items = toNavItemDtos([
      menu({ id: 916, name: "Comunicaciones", path: "/app/comunicaciones/chat" }),
      menu({ id: 957, name: "Notificaciones", path: "/app/notificaciones", idParent: 916 }),
    ])
    expect(items).toEqual([
      expect.objectContaining({
        title: "Comunicaciones",
        url: "/app/notificaciones",
        items: [expect.objectContaining({ url: "/app/notificaciones" })],
      }),
    ])
  })

  // QA 94: el menú del Supervisor territorial trae COMUNICADOS_TERRITORIAL como raíz sin hijos.
  it("una raíz sin hijos visibles se pinta con su propia ruta", () => {
    const items = toNavItemDtos([
      menu({ id: 938, name: "Comunicados institucionales", path: "/app/comunicaciones/comunicados-territorial" }),
      menu({ id: 936, name: "Procesos de postulación y elección", path: "/app/comunicaciones/procesos" }),
      menu({ id: 937, name: "Crear procesos", path: "/app/comunicaciones/procesos", idParent: 936, visible: false }),
    ])
    expect(items.map((i) => [i.title, i.url, i.items])).toEqual([
      ["Procesos de postulación y elección", "/app/comunicaciones/procesos", undefined],
      ["Comunicados institucionales", "/app/comunicaciones/comunicados-territorial", undefined],
    ])
  })

  it("sin el submódulo Registro de actividad, el grupo Administración no abre esa pantalla", () => {
    const administracion = menu({ id: 856, name: "Administración", path: "/app/registro-de-actividad/sesiones" })
    const registro = menu({ id: 857, name: "Registro de actividad", path: "/app/registro-de-actividad/sesiones", idParent: 856 })
    const roles = menu({ id: 858, name: "Roles y menús", path: "/app/administracion/roles-menus", idParent: 856 })
    expect(toNavItemDtos([administracion])).toEqual([])
    expect(toNavItemDtos([administracion, roles])[0].url).toBe("/app/administracion/roles-menus")
    expect(toNavItemDtos([administracion, registro])[0].items).toHaveLength(1)
  })

  it("descarta una raíz sin hijos ni ruta y los menús ocultos", () => {
    const items = toNavItemDtos([
      menu({ id: 1, name: "Vacío" }),
      menu({ id: 2, name: "Oculto", path: "/app/x", visible: false }),
    ])
    expect(items).toEqual([])
  })
})
