import { http, HttpResponse, delay } from "msw"

import { contextoEstadisticaMock, OPCIONES_ESTADISTICA, tablaEstadisticaMock } from "@/mocks/db/estadistica"
import {
  ACTIVIDADES_MOCK,
  CAJA_MOCK,
  DISPERSION_MOCK,
  evolucionMock,
  rankingMock,
  TRANSICION_MOCK,
} from "@/mocks/db/estadistica-vistas"

const url = (path: string) => `/api/eval-col/informes/estadistica/${path}`

interface Filtros {
  PERIODOS?: number[]
  AGRUPAR?: string
  DESGLOSAR?: boolean
  NIVELES?: number | null
  POR_GENERO?: boolean
  INCLUIR_ESTUDIANTES?: boolean
  FK_TMATRICULAS?: number[]
}

const fijas = (path: string, rows: unknown[]) =>
  http.post(url(path), async () => {
    await delay(150)
    return HttpResponse.json({ rows })
  })

const filtros = async (request: Request) => ((await request.json()) as { FILTERS: Filtros }).FILTERS

export const estadisticaHandlers = [
  http.post(url("opciones"), async () => {
    await delay(150)
    return HttpResponse.json({ rows: OPCIONES_ESTADISTICA })
  }),
  http.post(url("contexto"), async ({ request }) => {
    await delay(150)
    const { PERIODOS = [] } = await filtros(request)
    return HttpResponse.json({ rows: contextoEstadisticaMock(PERIODOS) })
  }),
  http.post(url("tabla"), async ({ request }) => {
    await delay(200)
    const f = await filtros(request)
    const periodos = f.PERIODOS ?? []
    const sinDatos = periodos.length === 1 && periodos[0] === 202
    return HttpResponse.json({
      rows: sinDatos
        ? []
        : tablaEstadisticaMock(f.AGRUPAR ?? "GRUPO", Boolean(f.DESGLOSAR), f.NIVELES ?? null, Boolean(f.POR_GENERO)),
    })
  }),
  http.post(url("ranking"), async ({ request }) => {
    await delay(150)
    const f = await filtros(request)
    return HttpResponse.json({ rows: rankingMock(Boolean(f.INCLUIR_ESTUDIANTES), Boolean(f.POR_GENERO)) })
  }),
  http.post(url("evolucion"), async ({ request }) => {
    await delay(150)
    const { FK_TMATRICULAS = [] } = await filtros(request)
    return HttpResponse.json({ rows: evolucionMock(FK_TMATRICULAS) })
  }),
  fijas("actividades", ACTIVIDADES_MOCK),
  fijas("transicion", TRANSICION_MOCK),
  fijas("caja", CAJA_MOCK),
  fijas("dispersion", DISPERSION_MOCK),
]
