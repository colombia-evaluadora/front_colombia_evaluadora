import { delay, http, HttpResponse } from "msw"

import { findUserByToken } from "@/mocks/db/auth"
import { establishmentsRowsDb } from "@/mocks/db/establishments"
import { nextId } from "@/mocks/db/next-id"
import {
  archivosVinculoDb,
  EE_CENTRAL,
  personasVinculoDb,
  SIGLAS_DOCUMENTO,
  TIPOS_VINCULO_MOCK,
  vinculosDb,
  type VinculoMock,
} from "@/mocks/db/vinculos-participacion"

import type { EstadoVinculo } from "@/features/establishment/institution/api/schema"
import type { VinculoDetalle } from "@/features/establishment/institution/api/types/vinculo"
import {
  ALCANCE_MAX,
  ALCANCE_MIN,
  CONDICION_MAX,
  CONDICION_MIN,
  exigeSoporteParaVerificar,
} from "@/features/establishment/institution/utils/vinculos"

/**
 * Pestaña Vínculos de participación (E.1.VIN.1 a VIN.2; sso V576). Sin establecimiento (usuario del EE) se toma
 * IE Central. Datos en `mocks/db/vinculos-participacion.ts`.
 */
const BASE = "*/api/eval-col/vinculos-participacion"

const ahora = () => {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, "0")
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
}

const usuario = (request: Request) =>
  findUserByToken(request.headers.get("Authorization")?.replace(/^Bearer /i, "") ?? "")

const error = (message: string, status = 422) => HttpResponse.json({ message }, { status })

const persona = (id: number) => personasVinculoDb.find((p) => p.id === id)
const tipo = (id: number) => TIPOS_VINCULO_MOCK.find((t) => t.pk_lista_valor === id)
const antecedente = (v: VinculoMock) => persona(v.personaId)?.antecedentes[v.establecimientoId] ?? null

function aDetalle(v: VinculoMock): VinculoDetalle {
  const p = persona(v.personaId)
  return {
    id: v.id,
    establecimientoId: v.establecimientoId,
    establecimiento: establishmentsRowsDb.find((e) => e.id === v.establecimientoId)?.name ?? "",
    personaId: v.personaId,
    persona: p?.nombre ?? "",
    tipoDocumento: p ? (SIGLAS_DOCUMENTO[p.tipoDocumentoId] ?? null) : null,
    documento: p?.documento ?? null,
    tipoId: v.tipoId,
    tipo: tipo(v.tipoId)?.nombre ?? "",
    tipoValor: tipo(v.tipoId)?.valor ?? "",
    condicion: v.condicion,
    alcance: v.alcance,
    estado: v.estado,
    revisor: v.revisor,
    revisorId: v.revisorId,
    revisadoAt: v.revisadoAt,
    motivoRechazo: v.motivoRechazo,
    registradoAt: v.registradoAt,
    antecedente: antecedente(v),
    soportes: v.soportes
      .map((id) => archivosVinculoDb.find((a) => a.archivoId === id))
      .filter((a) => a != null),
    historial: v.historial,
  }
}

const ORDEN: Record<string, (d: VinculoDetalle) => string> = {
  persona: (d) => d.persona,
  tipo: (d) => d.tipo,
  condicion: (d) => d.condicion,
  alcance: (d) => d.alcance,
}

function errorTextos(condicion: string, alcance: string) {
  if (condicion.length < CONDICION_MIN || condicion.length > CONDICION_MAX)
    return `La condición acreditada debe tener entre ${CONDICION_MIN} y ${CONDICION_MAX} caracteres.`
  if (alcance.length < ALCANCE_MIN || alcance.length > ALCANCE_MAX)
    return `El alcance debe tener entre ${ALCANCE_MIN} y ${ALCANCE_MAX} caracteres.`
  return undefined
}

const MENSAJE_SOPORTE =
  "Para verificar el vínculo adjunte al menos un soporte: solo el exalumno con matrícula histórica en el establecimiento no lo necesita."

function decidir(v: VinculoMock, estado: EstadoVinculo, revisor: { id: string; name: string }, motivo: string | null) {
  const fecha = ahora()
  v.estado = estado
  v.revisor = revisor.name
  v.revisorId = Number(revisor.id)
  v.revisadoAt = fecha
  v.motivoRechazo = estado === "RECHAZADO" ? motivo : null
  v.historial.unshift({ estado, fecha, usuario: revisor.name, motivo })
}

export const vinculosParticipacionHandlers = [
  // Lista de Valores del tipo de vínculo (antes que el genérico de /select/:categoria).
  http.get("*/api/eval-col/select/TIPO_VINCULO_PARTICIPACION", async () => {
    await delay(120)
    return HttpResponse.json({ rows: TIPOS_VINCULO_MOCK })
  }),

  // Soportes: file-service devuelve el `pk_tarchivo`.
  http.post("*/api/files/eval-col/vinculos-participacion/soporte", async ({ request }) => {
    await delay(300)
    const form = await request.formData().catch(() => null)
    const archivo = form?.get("SOPORTE")
    if (!(archivo instanceof File)) return error("Adjunte el soporte.", 400)
    if (archivo.size > 10 * 1024 * 1024) return error(`El soporte ${archivo.name} supera 10 MB.`)
    const archivoId = nextId(archivosVinculoDb.map((a) => a.archivoId), 88001)
    archivosVinculoDb.push({ archivoId, nombre: archivo.name, peso: archivo.size })
    return HttpResponse.json({ rows: [{ pk_tarchivo: archivoId }] })
  }),

  // Ver un soporte: solo los de este mock (si no, sigue el siguiente view-token).
  http.post("*/api/files/view-token/:archivoId", async ({ params }) => {
    const archivo = archivosVinculoDb.find((a) => a.archivoId === Number(params.archivoId))
    if (!archivo) return undefined
    await delay(100)
    const texto = `Soporte de prueba: ${archivo.nombre}`
    return HttpResponse.json({
      token: "mock",
      url: `data:text/plain;charset=utf-8,${encodeURIComponent(texto)}`,
      expiresIn: 300,
    })
  }),

  http.post(`${BASE}/consulta`, async ({ request }) => {
    await delay(200)
    const body = (await request.json().catch(() => ({}))) as {
      FILTERS?: { FK_ESTABLECIMIENTO?: number | null; SEARCH?: string | null; FK_TLV_TIPO?: number | null; ESTADO?: string | null }
      SORTING?: { ID?: string | null; DESC?: boolean }
      PAGEINDEX?: number
      PAGESIZE?: number
    }
    const f = body.FILTERS ?? {}
    const eeId = f.FK_ESTABLECIMIENTO ?? EE_CENTRAL
    const texto = (f.SEARCH ?? "").trim().toLowerCase()
    let filas = vinculosDb
      .filter((v) => v.establecimientoId === eeId)
      .map(aDetalle)
      .filter(
        (d) =>
          (!texto || d.persona.toLowerCase().includes(texto) || (d.documento ?? "").toLowerCase().includes(texto)) &&
          (f.FK_TLV_TIPO == null || d.tipoId === Number(f.FK_TLV_TIPO)) &&
          (!f.ESTADO || d.estado === f.ESTADO),
      )
    const clave = ORDEN[body.SORTING?.ID ?? ""]
    filas = clave
      ? [...filas].sort((a, b) => clave(a).localeCompare(clave(b), "es", { sensitivity: "base" }) * (body.SORTING?.DESC ? -1 : 1))
      : [...filas].sort((a, b) => b.id - a.id)
    const size = body.PAGESIZE || 10
    const page = body.PAGEINDEX ?? 0
    return HttpResponse.json({
      rows: filas.slice(page * size, page * size + size).map((d) => ({
        pk_tvinculo_participacion: d.id,
        fk_testablecimiento: d.establecimientoId,
        fk_tusuario: d.personaId,
        persona: d.persona,
        tipo_documento: d.tipoDocumento,
        documento: d.documento,
        fk_tlv_tipo_vinculo: d.tipoId,
        tipo_vinculo: d.tipo,
        condicion: d.condicion,
        alcance: d.alcance,
        estado: d.estado,
        revisor: d.revisor,
        revisado_at: d.revisadoAt,
        soportes: d.soportes.length,
        total_count: filas.length,
      })),
    })
  }),

  // Antes que /:id: la persona por tipo y número de documento.
  http.get(`${BASE}/personas/por-documento`, async ({ request }) => {
    await delay(250)
    const q = new URL(request.url).searchParams
    const tipoDocumento = Number(q.get("tipoDocumento"))
    const documento = (q.get("identificacion") ?? "").trim().toUpperCase()
    const eeId = Number(q.get("establecimiento")) || EE_CENTRAL
    const p = personasVinculoDb.find((x) => x.tipoDocumentoId === tipoDocumento && x.documento.toUpperCase() === documento)
    return HttpResponse.json({
      rows: [{ datos: p ? { personaId: p.id, nombre: p.nombre, antecedente: p.antecedentes[eeId] ?? null } : null }],
    })
  }),

  http.get(`${BASE}/:id`, async ({ params }) => {
    await delay(150)
    const v = vinculosDb.find((x) => x.id === Number(params.id))
    if (!v) return error("No se encontró el vínculo de participación.", 404)
    return HttpResponse.json({ rows: [{ datos: aDetalle(v) }] })
  }),

  http.post(BASE, async ({ request }) => {
    await delay(350)
    const quien = usuario(request)
    const b = (await request.json().catch(() => ({}))) as {
      FK_ESTABLECIMIENTO?: number | null
      FK_TUSUARIO?: number | null
      PERSONA?: { TIPODOCUMENTO: number; DOCUMENTO: string; PRIMERNOMBRE: string; SEGUNDONOMBRE: string | null; PRIMERAPELLIDO: string; SEGUNDOAPELLIDO: string | null; CORREO: string | null }
      FK_TLV_TIPO?: number
      CONDICION?: string
      ALCANCE?: string
      ESTADO?: EstadoVinculo
      MOTIVO?: string | null
      ARCHIVOS?: number[]
    }
    const eeId = b.FK_ESTABLECIMIENTO ?? EE_CENTRAL
    const t = tipo(Number(b.FK_TLV_TIPO))
    if (!t) return error("Seleccione el tipo de vínculo.")
    const condicion = (b.CONDICION ?? "").trim()
    const alcance = (b.ALCANCE ?? "").trim()
    const textos = errorTextos(condicion, alcance)
    if (textos) return error(textos)

    let personaId = b.FK_TUSUARIO ?? null
    if (personaId == null) {
      const n = b.PERSONA
      if (!n || !n.DOCUMENTO || !n.PRIMERNOMBRE || !n.PRIMERAPELLIDO)
        return error("Registre el documento, el primer nombre y el primer apellido de la persona.")
      const existente = personasVinculoDb.find(
        (x) => x.tipoDocumentoId === Number(n.TIPODOCUMENTO) && x.documento.toUpperCase() === n.DOCUMENTO.toUpperCase(),
      )
      if (existente) personaId = existente.id
      else {
        personaId = nextId(personasVinculoDb.map((x) => x.id), 7001)
        personasVinculoDb.push({
          id: personaId,
          tipoDocumentoId: Number(n.TIPODOCUMENTO),
          documento: n.DOCUMENTO.toUpperCase(),
          nombre: [n.PRIMERNOMBRE, n.SEGUNDONOMBRE, n.PRIMERAPELLIDO, n.SEGUNDOAPELLIDO].filter(Boolean).join(" "),
          correo: n.CORREO,
          antecedentes: {},
        })
      }
    }
    const repetido = vinculosDb.find(
      (v) => v.establecimientoId === eeId && v.personaId === personaId && v.tipoId === t.pk_lista_valor && v.estado !== "RECHAZADO",
    )
    if (repetido)
      return error(`La persona ya tiene un vínculo de participación como ${t.nombre} en el establecimiento: modifique ese vínculo.`, 409)

    const estado = b.ESTADO ?? "PENDIENTE"
    const archivos = b.ARCHIVOS ?? []
    const ante = persona(personaId)?.antecedentes[eeId] ?? null
    if (estado === "VERIFICADO" && archivos.length === 0 && exigeSoporteParaVerificar(t.valor, ante))
      return error(MENSAJE_SOPORTE)

    const fecha = ahora()
    const nombre = quien?.name ?? "Usuario"
    const nuevo: VinculoMock = {
      id: nextId(vinculosDb.map((v) => v.id), 501),
      establecimientoId: eeId,
      personaId,
      tipoId: t.pk_lista_valor,
      condicion,
      alcance,
      estado: "PENDIENTE",
      revisor: null,
      revisorId: null,
      revisadoAt: null,
      motivoRechazo: null,
      registradoAt: fecha,
      registradoPor: quien?.email ?? "",
      soportes: archivos,
      historial: [{ estado: "PENDIENTE", fecha, usuario: nombre, motivo: null }],
    }
    // Registrar ya verificado o rechazado deja quién y cuándo, como Verificar o Rechazar.
    if (estado !== "PENDIENTE") decidir(nuevo, estado, { id: quien?.id ?? "0", name: nombre }, b.MOTIVO ?? null)
    vinculosDb.push(nuevo)
    return HttpResponse.json({ rows: [{ id: nuevo.id }] })
  }),

  http.patch(`${BASE}/:id`, async ({ params, request }) => {
    await delay(300)
    const v = vinculosDb.find((x) => x.id === Number(params.id))
    if (!v) return error("No se encontró el vínculo de participación.", 404)
    const b = (await request.json().catch(() => ({}))) as { FK_TLV_TIPO?: number; CONDICION?: string; ALCANCE?: string; ARCHIVOS?: number[] }
    const t = tipo(Number(b.FK_TLV_TIPO))
    if (!t) return error("Seleccione el tipo de vínculo.")
    const condicion = (b.CONDICION ?? "").trim()
    const alcance = (b.ALCANCE ?? "").trim()
    const textos = errorTextos(condicion, alcance)
    if (textos) return error(textos)
    const archivos = b.ARCHIVOS ?? []
    const cambio =
      v.tipoId !== t.pk_lista_valor ||
      v.condicion !== condicion ||
      v.alcance !== alcance ||
      JSON.stringify(v.soportes) !== JSON.stringify(archivos)
    Object.assign(v, { tipoId: t.pk_lista_valor, condicion, alcance, soportes: archivos })
    // Un vínculo verificado que cambia vuelve a Pendiente hasta que se verifique de nuevo.
    if (cambio && v.estado === "VERIFICADO") {
      const quien = usuario(request)
      v.estado = "PENDIENTE"
      v.revisor = null
      v.revisorId = null
      v.revisadoAt = null
      v.historial.unshift({ estado: "PENDIENTE", fecha: ahora(), usuario: quien?.name ?? "Usuario", motivo: "Datos o soportes modificados." })
    }
    return HttpResponse.json({ rows: [{ id: v.id }] })
  }),

  http.post(`${BASE}/:id/:decision`, async ({ params, request }) => {
    await delay(300)
    const v = vinculosDb.find((x) => x.id === Number(params.id))
    if (!v) return error("No se encontró el vínculo de participación.", 404)
    const quien = usuario(request)
    if (quien && v.registradoPor === quien.email)
      return error("No puede verificar ni rechazar un vínculo que usted mismo registró: debe hacerlo otra persona del establecimiento.", 409)
    if (params.decision === "verificar") {
      if (v.estado === "VERIFICADO") return error("El vínculo ya está verificado.", 409)
      if (v.soportes.length === 0 && exigeSoporteParaVerificar(tipo(v.tipoId)?.valor, antecedente(v)))
        return error(MENSAJE_SOPORTE)
      decidir(v, "VERIFICADO", { id: quien?.id ?? "0", name: quien?.name ?? "Usuario" }, null)
    } else if (params.decision === "rechazar") {
      if (v.estado === "RECHAZADO") return error("El vínculo ya está rechazado.", 409)
      const b = (await request.json().catch(() => ({}))) as { MOTIVO?: string | null }
      decidir(v, "RECHAZADO", { id: quien?.id ?? "0", name: quien?.name ?? "Usuario" }, b.MOTIVO ?? null)
    } else {
      return error("Acción no reconocida.", 404)
    }
    return HttpResponse.json({ rows: [{ id: v.id }] })
  }),
]
