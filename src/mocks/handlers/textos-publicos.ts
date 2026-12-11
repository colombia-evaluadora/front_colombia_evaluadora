import { delay, http, HttpResponse } from "msw"

import {
  LIMITES,
  MENSAJES,
  TEXTOS,
  type TextoPublico,
  type VersionTexto,
} from "@/features/administration/textos-publicos/api/types"
import { estadosPorFecha, hoyIso, largoTexto } from "@/features/administration/textos-publicos/lib/texto"
import { versionesDb, type VersionRecord } from "@/mocks/db/textos-publicos"
import { nextId } from "@/mocks/db/next-id"

// Contrato propuesto (Sección 13.9): `{ rows: [{ resultado }] }`; 400 validación, 404 inexistente, 409 si ya hay un
// borrador del texto. Solo el Superadministrador. El mock firma como él.
const BASE = "*/api/eval-col/textos-publicos"
const resultado = (data: unknown, status = 200) => HttpResponse.json({ rows: [{ resultado: data }] }, { status })
const error = (status: number, message: string) => HttpResponse.json({ message }, { status })
const AUTOR = "Administrador"

function aJson(v: VersionRecord): VersionTexto {
  const estados = estadosPorFecha(versionesDb.filter((x) => x.texto === v.texto))
  return {
    pkVersion: v.pkVersion,
    texto: v.texto,
    version: v.version,
    estado: estados.get(v) ?? "BORRADOR",
    resumen: v.resumen,
    contenido: v.contenido,
    vigenteDesde: v.vigenteDesde,
    requiereAceptacion: v.requiereAceptacion,
    modificadoPor: v.modificadoPor,
  }
}

/** Valida como `fn_texto_publico_validar_*`. */
function leer(b: { RESUMEN?: string; CONTENIDO?: string }): { error: string } | { resumen: string; contenido: string } {
  const resumen = (b.RESUMEN ?? "").trim()
  const contenido = b.CONTENIDO ?? ""
  if (!resumen || resumen.length > LIMITES.resumen)
    return { error: `El resumen del cambio debe tener entre 1 y ${LIMITES.resumen} caracteres.` }
  const largo = largoTexto(contenido)
  if (largo < 1 || largo > LIMITES.contenido)
    return { error: `El texto debe tener entre 1 y ${LIMITES.contenido.toLocaleString("es-CO")} caracteres.` }
  return { resumen, contenido }
}

const buscar = (id: unknown) => versionesDb.find((v) => v.pkVersion === Number(id))

export const textosPublicosHandlers = [
  http.get(`${BASE}/versiones/:id`, async ({ params }) => {
    await delay(150)
    const v = buscar(params.id)
    return v ? resultado(aJson(v)) : error(404, "La versión no existe.")
  }),

  http.put(`${BASE}/versiones/:id/publicar`, async ({ params, request }) => {
    await delay(250)
    const v = buscar(params.id)
    if (!v) return error(404, "La versión no existe.")
    if (v.publicada) return error(400, "Una versión publicada no se modifica ni se elimina.")
    const b = (await request.json()) as { VIGENTE_DESDE?: string; REQUIERE_ACEPTACION?: boolean }
    const fecha = b.VIGENTE_DESDE ?? ""
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return error(400, "Elija desde cuándo rige la versión.")
    if (fecha < hoyIso()) return error(400, "Vigente desde debe ser hoy o una fecha futura.")
    v.publicada = true
    v.vigenteDesde = fecha
    v.requiereAceptacion = Boolean(b.REQUIERE_ACEPTACION)
    v.modificadoPor = AUTOR
    return resultado(aJson(v))
  }),

  http.put(`${BASE}/versiones/:id`, async ({ params, request }) => {
    await delay(250)
    const v = buscar(params.id)
    if (!v) return error(404, "La versión no existe.")
    if (v.publicada) return error(400, "Una versión publicada no se modifica ni se elimina.")
    const r = leer((await request.json()) as { RESUMEN?: string; CONTENIDO?: string })
    if ("error" in r) return error(400, r.error)
    Object.assign(v, r, { modificadoPor: AUTOR })
    return resultado(aJson(v))
  }),

  http.get(`${BASE}/:texto/versiones`, async ({ params }) => {
    await delay(200)
    const texto = params.texto as TextoPublico
    if (!TEXTOS.includes(texto)) return error(404, "El texto no existe.")
    return resultado(
      versionesDb
        .filter((v) => v.texto === texto)
        .sort((a, b) => b.version - a.version)
        .map(aJson),
    )
  }),

  http.post(`${BASE}/:texto/versiones`, async ({ params, request }) => {
    await delay(250)
    const texto = params.texto as TextoPublico
    if (!TEXTOS.includes(texto)) return error(404, "El texto no existe.")
    if (versionesDb.some((v) => v.texto === texto && !v.publicada)) return error(409, MENSAJES.unBorrador)
    const r = leer((await request.json()) as { RESUMEN?: string; CONTENIDO?: string })
    if ("error" in r) return error(400, r.error)
    const delTexto = versionesDb.filter((v) => v.texto === texto)
    const nueva: VersionRecord = {
      pkVersion: nextId(versionesDb.map((v) => v.pkVersion), 1),
      texto,
      version: Math.max(0, ...delTexto.map((v) => v.version)) + 1,
      publicada: false,
      ...r,
      vigenteDesde: null,
      requiereAceptacion: null,
      modificadoPor: AUTOR,
    }
    versionesDb.push(nueva)
    return resultado(aJson(nueva), 201)
  }),
]
