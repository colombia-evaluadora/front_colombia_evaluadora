import { delay, http, HttpResponse } from "msw"

import {
  actividadesEstadisticaMock,
  cajaEstadisticaMock,
  gruposElegidosPropios,
  OPCIONES_PLANEADOR_ESTADISTICA,
  rankingEstadisticaMock,
} from "@/mocks/db/planeador-estadistica"

const url = (ruta: string) => `*/api/eval-col/planeador/estadistica/${ruta}`

const sinPermiso = () =>
  HttpResponse.json({ status: "error", message: "No tiene permiso para esta operación." }, { status: 403 })

/** Igual que el backend: un grupo que el docente no dicta no se consulta (403), no sale vacío. */
const vista = (ruta: string, filas: (grupos: number[]) => unknown[]) =>
  http.post(url(ruta), async ({ request }) => {
    await delay(150)
    const { FILTERS } = (await request.json()) as { FILTERS?: { FK_TGRUPOS?: number[]; PERIODOS?: number[] } }
    const grupos = FILTERS?.FK_TGRUPOS ?? []
    if (!gruposElegidosPropios(grupos)) return sinPermiso()
    return HttpResponse.json({ rows: (FILTERS?.PERIODOS ?? []).length > 0 ? filas(grupos) : [] })
  })

export const planeadorEstadisticaHandlers = [
  http.post(url("opciones"), async () => {
    await delay(150)
    return HttpResponse.json({ rows: OPCIONES_PLANEADOR_ESTADISTICA })
  }),
  vista("actividad", actividadesEstadisticaMock),
  vista("ranking", rankingEstadisticaMock),
  vista("caja", cajaEstadisticaMock),
]
