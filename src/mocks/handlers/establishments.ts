import { delay, http, HttpResponse } from "msw"

import {
  establishmentsDb,
  establishmentsRowsDb,
  deleteEstablishmentDetails,
  upsertEstablishmentDetails,
} from "@/mocks/db/establishments"
import { MUNICIPALITIES } from "@/mocks/db/catalogs/municipalities"
import { SECTORES } from "@/mocks/db/catalogs/establishment"
import { findUserByToken } from "@/mocks/db/auth"
import { entornoDb, establecimientosDePruebaDb } from "@/mocks/db/licencia"

import type {
  Establishment,
  EstablishmentDetails,
  EstablishmentsQueryRequest,
  EstablishmentsQueryResponse,
} from "@/features/establishment/institution/api/types/establishment"
import type { ExportFormat, ExportResult } from "@/features/establishment/institution/api/types/export"

const EXPORT_FORMAT_LABELS: Record<ExportFormat, string> = {
  pdf: "PDF",
  excel: "Excel",
}

function asStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string" && item.length > 0) : []
}

function parseEstablishmentsRequest(body: Partial<EstablishmentsQueryRequest> | null): EstablishmentsQueryRequest {
  const pageIndex = Number(body?.pageIndex ?? 0)
  const pageSize = Number(body?.pageSize ?? 10)

  return {
    filters: {
      search: typeof body?.filters?.search === "string" ? body.filters.search : undefined,
      municipality: asStringArray(body?.filters?.municipality),
      sector: asStringArray(body?.filters?.sector),
      oferente: typeof body?.filters?.oferente === "boolean" ? body.filters.oferente : undefined,
    },
    sorting: Array.isArray(body?.sorting)
      ? body.sorting
          .filter((sort) => typeof sort?.id === "string" && sort.id.length > 0)
          .map((sort) => ({
            id: sort.id,
            desc: Boolean(sort.desc),
          }))
      : [],
    pageIndex: Number.isNaN(pageIndex) ? 0 : pageIndex,
    pageSize: Number.isNaN(pageSize) ? 10 : pageSize,
  }
}

async function readEstablishmentsRequestBody(request: Request) {
  try {
    return (await request.json()) as Partial<EstablishmentsQueryRequest>
  } catch {
    return null
  }
}

function applyFilters(
  rows: Establishment[],
  filters: EstablishmentsQueryRequest["filters"]
): Establishment[] {
  return rows.filter((row) => {
    if (filters.search) {
      const needle = filters.search.toLowerCase()

      // Como el real: nombre, código DANE o NIT.
      const matches =
        row.name.toLowerCase().includes(needle) ||
        row.dane.includes(needle) ||
        row.nit.includes(needle)

      if (!matches) {
        return false
      }
    }

    // Los filtros llegan como códigos (DANE del municipio, VALOR del sector).
    const municipios = MUNICIPALITIES.filter((m) => filters.municipality?.includes(m.code ?? "")).map((m) => m.name)
    if (filters.municipality?.length && !municipios.includes(row.municipality)) {
      return false
    }

    const sectores = SECTORES.filter((s) => filters.sector?.includes(s.code)).map((s) => s.name)
    if (filters.sector?.length && !sectores.includes(row.sector)) {
      return false
    }

    if (filters.oferente !== undefined) {
      const oferente = establishmentsDb.find((item) => item.id === row.id)?.basicInfo.contractedQuotaProvider ?? false
      if (oferente !== filters.oferente) {
        return false
      }
    }

    return true
  })
}

function sortValue(
  row: Establishment,
  id: string
) {
  return row[id as keyof Establishment] ?? ""
}

function applySorting(
  rows: Establishment[],
  sorting: EstablishmentsQueryRequest["sorting"]
): Establishment[] {
  if (!sorting.length) {
    return rows
  }

  const [{ id, desc }] = sorting

  const sorted = [...rows].sort((a, b) => {
    const av = sortValue(a, id)
    const bv = sortValue(b, id)

    if (av === bv) {
      return 0
    }

    return av > bv ? 1 : -1
  })

  return desc ? sorted.reverse() : sorted
}

// Ámbito de cada usuario mock sin todos los establecimientos: los ids a cargo; lo que crea entra a su ámbito.
const ambitoPorCorreo = new Map<string, Set<number>>([["supervisor-vacio@example.com", new Set()]])

function ambitoDe(request: Request): Set<number> | undefined {
  const token = request.headers.get("Authorization")?.replace(/^Bearer /i, "") ?? ""
  const correo = findUserByToken(token)?.email
  return correo ? ambitoPorCorreo.get(correo) : undefined
}

const enAmbito = (rows: Establishment[], ambito: Set<number> | undefined) =>
  ambito ? rows.filter((row) => ambito.has(row.id)) : rows

// Los de prueba solo se ven en el entorno de prueba (E.1.EST.4h).
const filasDelEntorno = () =>
  entornoDb() === "PRUEBA"
    ? [...establishmentsRowsDb, ...establecimientosDePruebaDb]
    : establishmentsRowsDb.filter((row) => !row.dePrueba)

export const establishmentHandlers = [
  // Universo completo para selects (`fn_est_listar_todos`, V61).
  http.get("*/api/establishments/options", async () => {
    await delay(150)

    return HttpResponse.json({
      rows: establishmentsRowsDb.map((row) => ({ id: row.id, name: row.name })),
    })
  }),

  http.post("*/api/establishments/query", async ({ request }) => {
    await delay(250)

    const body = await readEstablishmentsRequestBody(request)
    const { filters, sorting, pageIndex, pageSize } = parseEstablishmentsRequest(body)

    const filtered = applySorting(
      applyFilters(enAmbito(filasDelEntorno(), ambitoDe(request)), filters),
      sorting
    )

    const totalCount = filtered.length
    const safePageSize = pageSize > 0 ? pageSize : 10
    const pageCount = Math.max(
      1,
      Math.ceil(totalCount / safePageSize)
    )
    const start = pageIndex * safePageSize
    const rows = filtered.slice(start, start + safePageSize)

    return HttpResponse.json<EstablishmentsQueryResponse>({
      rows,
      pageCount,
      totalCount,
    })
  }),

  http.post("*/api/establishments/export", async ({ request }) => {
    await delay(600)

    const { ids, format } = (await request.json()) as {
      ids: number[]
      format: ExportFormat
    }

    return HttpResponse.json<ExportResult>({
      status: "ok",
      message: `${ids.length} establecimiento(s) exportado(s) a ${EXPORT_FORMAT_LABELS[format]}.`,
    })
  }),

  http.post("*/api/establishments/export-all", async ({ request }) => {
    await delay(600)

    const { filters, format } = (await request.json()) as {
      filters: EstablishmentsQueryRequest["filters"]
      format: ExportFormat
    }

    const count = applyFilters(enAmbito(establishmentsRowsDb, ambitoDe(request)), filters).length

    return HttpResponse.json<ExportResult>({
      status: "ok",
      message: `${count} establecimiento(s) exportado(s) a ${EXPORT_FORMAT_LABELS[format]}.`,
    })
  }),

  http.get("*/api/establishments/:id", async ({ params }) => {
    await delay(150)

    const id = Number(Array.isArray(params.id) ? params.id[0] : params.id)
    const establishment = establishmentsDb.find((item) => item.id === id)

    if (!establishment) {
      return HttpResponse.json(
        {
          status: "error",
          message: "Establecimiento no encontrado.",
        },
        { status: 404 }
      )
    }

    return HttpResponse.json({
      status: "ok",
      establishment,
    })
  }),

  http.post("*/api/establishments", async ({ request }) => {
    await delay(250)

    // El cliente no manda `id`: lo asigna el backend (acá, `upsertEstablishmentDetails`).
    const values = (await request.json()) as EstablishmentDetails

    const { details } = upsertEstablishmentDetails(values)
    ambitoDe(request)?.add(details.id as number)
    if (entornoDb() === "PRUEBA") {
      const fila = establishmentsRowsDb.find((row) => row.id === details.id)
      if (fila) fila.dePrueba = true
    }

    return HttpResponse.json({
      status: "ok",
      message: "Establecimiento creado.",
      establishment: details,
    })
  }),

  http.put("*/api/establishments/:id", async ({ params, request }) => {
    await delay(250)

    const idParam = Array.isArray(params.id) ? params.id[0] : params.id
    const establishmentId = idParam ? Number(idParam) : NaN

    if (!idParam || Number.isNaN(establishmentId)) {
      return HttpResponse.json(
        {
          status: "error",
          message: "Identificador de establecimiento inválido.",
        },
        { status: 400 }
      )
    }

    const existing = establishmentsDb.find((item) => item.id === establishmentId)

    if (!existing) {
      return HttpResponse.json(
        {
          status: "error",
          message: "Establecimiento no encontrado.",
        },
        { status: 404 }
      )
    }

    const values = (await request.json()) as EstablishmentDetails
    const establishment: EstablishmentDetails = {
      ...values,
      id: establishmentId,
    }

    const { details } = upsertEstablishmentDetails(establishment)

    return HttpResponse.json({
      status: "ok",
      message: "Establecimiento actualizado.",
      establishment: details,
    })
  }),

  http.delete("*/api/establishments/:id", async ({ params }) => {
    await delay(250)

    const idParam = Array.isArray(params.id) ? params.id[0] : params.id

    if (!idParam) {
      return HttpResponse.json(
        {
          status: "error",
          message: "Establecimiento no encontrado.",
        },
        { status: 404 }
      )
    }

    const id = Number(idParam)
    const establishment = establishmentsDb.find((item) => item.id === id)

    if (!establishment) {
      return HttpResponse.json(
        {
          status: "error",
          message: "Establecimiento no encontrado.",
        },
        { status: 404 }
      )
    }

    deleteEstablishmentDetails(id)

    return HttpResponse.json({
      status: "ok",
      message: "Establecimiento eliminado.",
    })
  }),

]
