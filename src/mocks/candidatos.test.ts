import { http, HttpResponse, type HttpHandler } from "msw"
import { describe, expect, it } from "vitest"
import { crearFiltro, prefijoFijo } from "@/mocks/candidatos"
import { handlers } from "@/mocks/handlers"

const ok = () => HttpResponse.json({})
const pedir = (path: string, method = "GET") => new Request(`http://localhost${path}`, { method })

describe("prefijoFijo", () => {
  it.each([
    ["*/api/eval-col/sedes/:id", "/api/eval-col/sedes"],
    ["/api/eval-col/sedes/:id?", "/api/eval-col/sedes"],
    ["/api/Reportes/*", "/api/reportes"],
    ["*", ""],
    ["https://otro.example.com/api/x", ""],
    [/sedes/, ""],
  ])("%s → %s", (path, esperado) => expect(prefijoFijo(path)).toBe(esperado))
})

describe("crearFiltro", () => {
  it("descarta por método y por ruta, y conserva el orden", () => {
    const todos = http.all("*/api/*", ok)
    const sedes = http.get("*/api/sedes/:id", ok)
    const crear = http.post("*/api/sedes", ok)
    const grados = http.get("*/api/grados", ok)
    const filtro = crearFiltro([sedes, crear, grados, todos])
    expect(filtro(pedir("/api/sedes/7"))).toEqual([sedes, todos])
    expect(filtro(pedir("/api/sedes", "POST"))).toEqual([crear, todos])
  })

  it("ningún handler registrado se descarta en su propia ruta", () => {
    const filtro = crearFiltro(handlers)
    const perdidos = (handlers as HttpHandler[]).filter((h) => {
      const { method, path } = h.info
      if (typeof path !== "string") return false
      const ruta = path
        .replace(/^\*(?=\/)/, "")
        .replace(/:\w+[?*+]?/g, "1")
        .replaceAll("*", "x")
      return !filtro(pedir(ruta, typeof method === "string" ? method : "GET")).includes(h)
    })
    expect(perdidos.map((h) => h.info.header)).toEqual([])
  })
})
