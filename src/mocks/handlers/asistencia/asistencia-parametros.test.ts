import { afterAll, beforeAll, describe, expect, it, vi } from "vitest"
import { setupServer } from "msw/node"

import type { MenuPermission } from "@/features/navigation/api/types/menu-permission"
import { authUsers, createMockAccessToken } from "@/mocks/db/auth"
import { asistenciaHandlers } from "@/mocks/handlers/asistencia/asistencia"
import { rolesHandlers } from "@/mocks/handlers/roles"

// Contrato del mock = SSO V793/V794 (A.4.PAR, Regla 122): lo edita el Administrador del establecimiento;
// el Supervisor de sede lo consulta y el docente no tiene el menú.
const server = setupServer(...asistenciaHandlers, ...rolesHandlers)
beforeAll(() => {
  vi.stubGlobal("location", new URL("http://localhost/"))
  server.listen()
})
afterAll(() => {
  server.close()
  vi.unstubAllGlobals()
})

const token = (email: string) => createMockAccessToken(authUsers.find((u) => u.email === email)!)
const ADMIN_EE = token("administrador@example.com")
const COORD = token("coordinador@example.com")
const DOCENTE = token("docente@example.com")

async function llamar<T>(quien: string, method: string, path: string, body?: unknown) {
  const res = await fetch(`http://localhost/api/eval-col${path}`, {
    method,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${quien}` },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const json = (await res.json()) as { rows?: T[] }
  return { status: res.status, rows: json.rows ?? [] }
}

type Datos = { datos: { umbralAusentismoCronico: number; predeterminado: number; puedeEditar: boolean } }

const permiso = async (quien: string) =>
  (await llamar<MenuPermission>(quien, "GET", "/usuarios/permisos-menu")).rows.find((p) => p.codigo === "PARAM_AUSENTISMO")

describe("parámetros del ausentismo crónico (mock)", () => {
  it("solo el Administrador edita; el Supervisor consulta y el docente no tiene el menú", async () => {
    expect((await permiso(ADMIN_EE))?.puede_editar).toBe(true)
    expect((await permiso(COORD))?.puede_ver).toBe(true)
    expect((await permiso(COORD))?.puede_editar).toBe(false)
    expect(await permiso(DOCENTE)).toBeUndefined()
  })

  it("arranca en 10 %, guarda de 1 a 100 y rechaza al Supervisor", async () => {
    const leido = await llamar<Datos>(ADMIN_EE, "GET", "/asistencias/parametros?SEDE=1")
    expect(leido.rows[0].datos).toMatchObject({ umbralAusentismoCronico: 10, predeterminado: 10, puedeEditar: true })

    expect((await llamar(ADMIN_EE, "PUT", "/asistencias/parametros", { SEDE: 1, UMBRAL_AUSENTISMO_CRONICO: 0 })).status).toBe(400)
    expect((await llamar(COORD, "PUT", "/asistencias/parametros", { SEDE: 1, UMBRAL_AUSENTISMO_CRONICO: 15 })).status).toBe(403)

    const guardado = await llamar<Datos>(ADMIN_EE, "PUT", "/asistencias/parametros", { SEDE: 1, UMBRAL_AUSENTISMO_CRONICO: 15 })
    expect(guardado.rows[0].datos.umbralAusentismoCronico).toBe(15)

    const coord = await llamar<Datos>(COORD, "GET", "/asistencias/parametros?SEDE=1")
    expect(coord.rows[0].datos).toMatchObject({ umbralAusentismoCronico: 15, puedeEditar: false })
  })
})
