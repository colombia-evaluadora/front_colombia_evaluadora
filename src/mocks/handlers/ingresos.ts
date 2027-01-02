import { delay, http, HttpResponse } from "msw"

import type { toIngresosFilters } from "@/features/administration/ingresos/api/query/use-ingresos-query"
import { findUserByToken } from "@/mocks/db/auth"
import { ingresosDb, nombreDeRol, type UsuarioIngresoDb } from "@/mocks/db/ingresos"

const RUTA = "*/api/eval-col/registro-actividad/ingresos"
const ESTABLECIMIENTO_PROPIO = 1

type Filtros = Partial<ReturnType<typeof toIngresosFilters>>
interface Cuerpo {
  filters?: Filtros
  sorting?: { id: string; desc: boolean }
  pageIndex?: number
  pageSize?: number
}

const normalizar = (t: string) =>
  t
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()

/** El Administrador ve a todos; los demás, a los de su establecimiento. */
function aCargoDe(request: Request): UsuarioIngresoDb[] {
  const token = request.headers.get("Authorization")?.replace(/^Bearer /i, "") ?? ""
  const esAdministrador = findUserByToken(token)?.roles?.includes("CEVAL-SUPER_ADMINISTRADOR")
  return esAdministrador ? ingresosDb : ingresosDb.filter((u) => u.establecimientoId === ESTABLECIMIENTO_PROPIO)
}

function filtrar(filas: UsuarioIngresoDb[], f: Filtros = {}) {
  const q = normalizar(f.BUSQUEDA ?? "")
  return filas.filter(
    (u) =>
      (!f.FK_ESTABLECIMIENTO || u.establecimientoId === f.FK_ESTABLECIMIENTO) &&
      (!f.ROL || u.codigosRol.includes(f.ROL)) &&
      (!q || normalizar(`${u.nombre} ${u.documento} ${u.correo}`).includes(q)) &&
      (!f.ESTADO || (f.ESTADO === "INGRESARON" ? u.ultimoIngreso != null : u.estado === f.ESTADO)),
  )
}

function ordenar(filas: UsuarioIngresoDb[], { id, desc } = { id: "nombre", desc: false }) {
  const valor = (u: UsuarioIngresoDb) => (id === "primerIngreso" || id === "ultimoIngreso" ? u[id] : u.nombre)
  return [...filas].sort((a, b) => {
    const [x, y] = [valor(a), valor(b)]
    if (x == null || y == null) return x === y ? 0 : x == null ? 1 : -1
    return (desc ? -1 : 1) * x.localeCompare(y, "es")
  })
}

export const ingresosHandlers = [
  http.post(`${RUTA}/query`, async ({ request }) => {
    await delay(250)
    const { filters, sorting, pageIndex = 0, pageSize = 10 } = (await request.json()) as Cuerpo
    const filas = ordenar(filtrar(aCargoDe(request), filters), sorting)
    const pagina = filas.slice(pageIndex * pageSize, (pageIndex + 1) * pageSize)
    return HttpResponse.json({ rows: pagina.map((u) => ({ ...u, total_count: filas.length })) })
  }),

  http.post(`${RUTA}/resumen/query`, async ({ request }) => {
    await delay(200)
    const { filters } = (await request.json()) as Cuerpo
    const aCargo = aCargoDe(request)
    const filas = filtrar(aCargo, { ...filters, ESTADO: undefined })
    const cuantos = (estado: string) => filas.filter((u) => u.estado === estado).length
    const codigos = [...new Set(aCargo.flatMap((u) => u.codigosRol))]
    return HttpResponse.json({
      rows: [
        {
          total: filas.length,
          ingresaron: cuantos("RECIENTE") + cuantos("AUSENTE"),
          ausentes: cuantos("AUSENTE"),
          nunca: cuantos("NUNCA"),
          sinRegistro: cuantos("SIN_REGISTRO"),
          roles: codigos.map((codigo) => ({ codigo, nombre: nombreDeRol(codigo) })).sort((a, b) => a.nombre.localeCompare(b.nombre, "es")),
        },
      ],
    })
  }),
]
