import { delay, http, HttpResponse } from "msw"

import type { DocumentoRow } from "@/features/configuracion-reportes/api/rows"
import { findUserByToken } from "@/mocks/db/auth"
import { ajustesDetalleDb, definicionesDocumentosDb, definicionGeneral, restablecerDetalleDb } from "@/mocks/db/configuracion-reportes/detalle-documentos"
import { ajustesDb, documentosBaseDb, establecimientosDocumentosDb } from "@/mocks/db/configuracion-reportes/documentos"
import { establecimientosEncabezadoDb } from "@/mocks/db/configuracion-reportes/encabezado-pie"
import { plantillasDb } from "@/mocks/db/configuracion-reportes/plantillas-base"
import { pdfDeEjemplo } from "@/mocks/handlers/configuracion-reportes-helpers"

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

interface VistaPreviaFiltros {
  ID: number
  BASE?: boolean
  ESTABLECIMIENTO?: number
  TEXTO?: string
}

/** Estudiante de ejemplo con el que el back llena los campos de la vista previa. */
const EJEMPLO: Record<string, string> = {
  Estudiante: "Ana Sofía Pérez Gómez",
  "Documento del estudiante": "TI 1098765432",
  "Fecha de nacimiento": "14/03/2014",
  Grado: "Sexto",
  "Nivel de enseñanza": "Básica secundaria",
  Grupo: "6°A",
  Jornada: "Mañana",
  Sede: "Sede principal",
  Año: "2027",
  "Fecha de expedición": "15/03/2027",
  "Dirigida a": "A quien interese",
  "Título otorgado": "Bachiller académico",
  Acta: "012 de 2027",
  Funcionario: "Sandra Rojas Gil",
  "Documento del funcionario": "CC 53456789",
}

function vistaPrevia(f: VistaPreviaFiltros, superadministrador: boolean) {
  const id = Number(f.ID)
  const establecimiento = f.BASE ? 1 : superadministrador ? Number(f.ESTABLECIMIENTO ?? 1) : ESTABLECIMIENTO_PROPIO
  const datos = establecimientosEncabezadoDb[establecimiento] ?? establecimientosEncabezadoDb[1]
  const plantilla = plantillasDb.find((p) => p.pk === id)
  const definicion = definicionesDocumentosDb[id] ?? (plantilla ? null : definicionGeneral)
  const texto =
    f.TEXTO ?? (f.BASE ? null : ajustesDetalleDb[establecimiento]?.[id]?.texto) ?? plantilla?.texto ?? definicion?.texto?.base ?? ""
  const valores: Record<string, string> = { ...EJEMPLO, Establecimiento: datos.nombre, "Código DANE": datos.codigo_dane, Municipio: datos.municipio }
  const firmas = plantilla?.firmantes.map((x) => x.cargo_mostrado) ?? definicion?.firmas?.firmantes.map((x) => x.cargo_mostrado) ?? []
  return new Blob(
    [
      pdfDeEjemplo({
        encabezado: [datos.nombre, `Código DANE ${datos.codigo_dane} · NIT ${datos.nit}`, `${datos.municipio} · ${datos.direccion} · ${datos.telefono}`],
        titulo: plantilla?.nombre ?? documentosBaseDb.find((d) => d.pk === id)?.nombre ?? "Documento",
        parrafos: [texto.replace(/\[([^\]]+)\]/g, (campo, etiqueta: string) => valores[etiqueta] ?? campo) || "Vista previa sin texto configurado."],
        firmas,
      }),
    ],
    { type: "application/pdf" },
  )
}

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
  http.post("*/api/reportes/documento-vista-previa", async ({ request }) => {
    await delay(250)
    const { filters } = (await request.json()) as { filters: VistaPreviaFiltros }
    return new HttpResponse(vistaPrevia(filters, quienConsulta(request).superadministrador), {
      headers: { "Content-Type": "application/pdf" },
    })
  }),
]
