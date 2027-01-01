import { delay, http, HttpResponse } from "msw"

import type { DocumentoRow } from "@/features/configuracion-reportes/api/rows"
import { findUserByToken } from "@/mocks/db/auth"
import { restablecerDetalleDb } from "@/mocks/db/configuracion-reportes/detalle-documentos"
import { ajustesDb, documentosBaseDb, establecimientosDocumentosDb } from "@/mocks/db/configuracion-reportes/documentos"

/**
 * Configuración de reportes › Documentos (R.1.LIS; sso V830.7). Quien consulta sale del token: el Superadministrador
 * solo lee y elige el establecimiento; el resto ve el primero (IE Central) y puede restablecer.
 */
const BASE = "*/api/eval-col/configuracion-reportes"
const ESTABLECIMIENTO_PROPIO = 1

const rows = <T>(data: T[], init?: ResponseInit) => HttpResponse.json({ rows: data, outParams: {} }, init)
const error = (message: string, status = 400) => HttpResponse.json({ message }, { status })
const sinTildes = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()

function quienConsulta(request: Request) {
  const token = request.headers.get("Authorization")?.replace(/^Bearer /i, "") ?? ""
  const superadministrador = findUserByToken(token)?.roles.includes("CEVAL-SUPER_ADMINISTRADOR") ?? false
  return { superadministrador }
}

const numeroDe = (valor: string | null) => (valor ? Number(valor) : null)

export const configuracionReportesHandlers = [
  http.get(`${BASE}/establecimientos-opciones`, async ({ request }) => {
    await delay(120)
    const { superadministrador } = quienConsulta(request)
    return rows(superadministrador ? establecimientosDocumentosDb : establecimientosDocumentosDb.filter((e) => e.id === ESTABLECIMIENTO_PROPIO))
  }),

  http.get(`${BASE}/documentos`, async ({ request }) => {
    await delay(150)
    const { superadministrador } = quienConsulta(request)
    const url = new URL(request.url)
    const elegido = numeroDe(url.searchParams.get("ESTABLECIMIENTO"))
    if (superadministrador && elegido == null) return error("Elige un establecimiento.")
    const establecimiento = superadministrador ? (elegido as number) : ESTABLECIMIENTO_PROPIO
    if (!establecimientosDocumentosDb.some((e) => e.id === establecimiento)) return error("El establecimiento no existe.", 404)

    const q = sinTildes(url.searchParams.get("Q")?.trim() ?? "")
    const modulo = url.searchParams.get("MODULO")
    const estado = url.searchParams.get("ESTADO")?.toUpperCase()
    const page = Number(url.searchParams.get("PAGE") ?? 0)
    const size = Number(url.searchParams.get("SIZE") ?? 50)
    const ajustes = ajustesDb[establecimiento] ?? {}

    const filtradas = documentosBaseDb
      .filter((d) => !q || sinTildes(d.nombre).includes(q))
      .filter((d) => !modulo || d.modulo === modulo)
      .filter((d) => !estado || estado === (ajustes[d.pk] ? "AJUSTADO" : "BASE"))

    const orden = url.searchParams.get("ORDEN")
    if (orden) {
      const clave = (d: (typeof filtradas)[number]) =>
        orden === "MODULO" ? d.modulo : orden === "ESTADO" ? (ajustes[d.pk] ? "Ajustado" : "Base") : orden === "ULTIMA_MODIFICACION" ? (ajustes[d.pk] ?? "") : d.nombre
      filtradas.sort((a, b) => clave(a).localeCompare(clave(b), "es"))
      if (url.searchParams.get("DESC") === "true") filtradas.reverse()
    }

    const pagina: DocumentoRow[] = filtradas.slice(page * size, page * size + size).map((d) => ({
      pk: d.pk,
      codigo: d.codigo,
      nombre: d.nombre,
      modulo: d.modulo,
      estado: ajustes[d.pk] ? "AJUSTADO" : "BASE",
      ultima_modificacion: ajustes[d.pk] ?? null,
      puede_configurar: !superadministrador,
      puede_restablecer: !superadministrador && Boolean(ajustes[d.pk]),
      restablecible: Boolean(ajustes[d.pk]),
      total_count: filtradas.length,
    }))
    return rows(pagina)
  }),

  http.post(`${BASE}/documentos/:id/restablecer`, async ({ params, request }) => {
    await delay(200)
    if (quienConsulta(request).superadministrador) return error("El Administrador solo consulta.", 403)
    const id = Number(params.id)
    if (!documentosBaseDb.some((d) => d.pk === id)) return error("El documento no existe.", 404)
    const ajustes = ajustesDb[ESTABLECIMIENTO_PROPIO] ?? {}
    if (!ajustes[id]) return error("El documento ya usa la plantilla base.")
    delete ajustes[id]
    restablecerDetalleDb(ESTABLECIMIENTO_PROPIO, id)
    return rows([{ pk: id, estado: "BASE" }])
  }),

  // Antes del genérico de `handlers/reportes.ts` (primer match gana).
  http.post("*/api/reportes/documento-vista-previa", async () => {
    await delay(250)
    const pdf =
      "%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF"
    return new HttpResponse(new Blob([pdf], { type: "application/pdf" }), {
      headers: { "Content-Type": "application/pdf" },
    })
  }),
]
