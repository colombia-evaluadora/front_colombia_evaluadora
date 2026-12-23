import { delay, http, HttpResponse } from "msw"

import { findUserByToken } from "@/mocks/db/auth"
import {
  configuracionesHerramientasDb,
  EE_HERRAMIENTAS_PROPIO,
  HERRAMIENTAS_ESPACIO_MOCK,
  type ConfiguracionHerramientaMock,
} from "@/mocks/db/herramientas-externas"
import { nextId } from "@/mocks/db/next-id"

import {
  errorDominios,
  errorProveedor,
  errorUrlCrear,
  MENSAJE_DECLARACION,
  normalizarDominio,
} from "@/features/establishment/institution/utils/herramientas-externas"

/**
 * Pestaña Herramientas externas (E.1.HER.1 a HER.3; sso V576.1, Regla 118). Sin `?establecimiento=` (usuario
 * del EE) se toma IE Central. IE San José no tiene ninguna configurada (E.1.HER.1b).
 */
const BASE = "*/api/eval-col/herramientas-externas"

const ahora = () => {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, "0")
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
}

const error = (message: string, status = 422) => HttpResponse.json({ message }, { status })

const nombreUsuario = (request: Request) =>
  findUserByToken(request.headers.get("Authorization")?.replace(/^Bearer /i, "") ?? "")?.name ?? "Usuario"

interface DatosProveedor {
  PROVEEDOR?: string
  DOMINIOS?: string[]
  URL_CREAR?: string | null
  DECLARACION?: boolean | string
}

/** Las mismas validaciones del front, en su orden (sso V572.1). */
function validar(b: DatosProveedor) {
  const dominios = (b.DOMINIOS ?? []).map(normalizarDominio)
  const declaracion = b.DECLARACION === true || b.DECLARACION === "true" || b.DECLARACION === "S"
  return (
    errorProveedor(b.PROVEEDOR ?? "") ??
    errorDominios(dominios) ??
    errorUrlCrear(b.URL_CREAR ?? "", dominios) ??
    (declaracion ? undefined : MENSAJE_DECLARACION)
  )
}

const activa = (eeId: number, herramientaId: number) =>
  configuracionesHerramientasDb.find((c) => c.activo && c.establecimientoId === eeId && c.herramientaId === herramientaId)

export const herramientasExternasHandlers = [
  http.get(BASE, async ({ request }) => {
    await delay(200)
    const eeId = Number(new URL(request.url).searchParams.get("establecimiento")) || EE_HERRAMIENTAS_PROPIO
    return HttpResponse.json({
      rows: HERRAMIENTAS_ESPACIO_MOCK.map((h) => {
        const c = activa(eeId, h.pk)
        return {
          fk_tlv_herramienta: h.pk,
          codigo: h.codigo,
          herramienta: h.nombre,
          pk_configuracion: c?.id ?? null,
          proveedor: c?.proveedor ?? null,
          dominios: c?.dominios ?? null,
          url_crear: c?.urlCrear ?? null,
          configurada_por: c?.configuradaPor ?? null,
          configurado_at: c?.configuradoAt ?? null,
        }
      }),
    })
  }),

  http.post(BASE, async ({ request }) => {
    await delay(350)
    const b = (await request.json().catch(() => ({}))) as DatosProveedor & {
      ESTABLECIMIENTO?: number | null
      FK_TLV_HERRAMIENTA?: number
    }
    const eeId = b.ESTABLECIMIENTO ?? EE_HERRAMIENTAS_PROPIO
    const herramienta = HERRAMIENTAS_ESPACIO_MOCK.find((h) => h.pk === Number(b.FK_TLV_HERRAMIENTA))
    if (!herramienta) return error("La herramienta no existe.", 404)
    if (activa(eeId, herramienta.pk))
      return error(`${herramienta.nombre} ya tiene un proveedor configurado: modifíquelo o quítelo primero.`, 409)
    const mensaje = validar(b)
    if (mensaje) return error(mensaje)
    const nueva: ConfiguracionHerramientaMock = {
      id: nextId(configuracionesHerramientasDb.map((c) => c.id), 301),
      establecimientoId: eeId,
      herramientaId: herramienta.pk,
      proveedor: (b.PROVEEDOR ?? "").trim(),
      dominios: (b.DOMINIOS ?? []).map(normalizarDominio),
      urlCrear: b.URL_CREAR?.trim() || null,
      configuradaPor: nombreUsuario(request),
      configuradoAt: ahora(),
      activo: true,
    }
    configuracionesHerramientasDb.push(nueva)
    return HttpResponse.json({ rows: [{ id: nueva.id }] })
  }),

  // Antes que /:id: quitar es baja lógica.
  http.patch(`${BASE}/:id/quitar`, async ({ params }) => {
    await delay(300)
    const c = configuracionesHerramientasDb.find((x) => x.id === Number(params.id) && x.activo)
    if (!c) return error("La herramienta ya no tiene proveedor configurado.", 404)
    c.activo = false
    return HttpResponse.json({ rows: [{ id: c.id }] })
  }),

  http.patch(`${BASE}/:id`, async ({ params, request }) => {
    await delay(350)
    const c = configuracionesHerramientasDb.find((x) => x.id === Number(params.id) && x.activo)
    if (!c) return error("La herramienta ya no tiene proveedor configurado.", 404)
    const b = (await request.json().catch(() => ({}))) as DatosProveedor
    const mensaje = validar(b)
    if (mensaje) return error(mensaje)
    c.proveedor = (b.PROVEEDOR ?? "").trim()
    c.dominios = (b.DOMINIOS ?? []).map(normalizarDominio)
    c.urlCrear = b.URL_CREAR?.trim() || null
    c.configuradaPor = nombreUsuario(request)
    c.configuradoAt = ahora()
    return HttpResponse.json({ rows: [{ id: c.id }] })
  }),
]
