import { isAxiosError } from "axios"

import { api } from "@/lib/api-client"

import type { AutorizacionEstablecimiento } from "@/features/autorizacion-datos/api/types"
import { toAutorizaciones } from "@/features/autorizacion-datos/lib/autorizaciones"
import type { EstadoOpcion } from "@/features/coverage/inscripcion-reservas/api/types/inscripcion"
import type {
  EstadoInscripcionPublica,
  InscripcionConsulta,
  OpcionConsulta,
} from "@/features/publico/consultar/datos-demo"

/**
 * Consultar inscripción sin sesión (U.3, sso V426): filas públicas de query-service por
 * `POST /eval-col/public/service`, sin ruta propia. El gate es número + documento del
 * aspirante + el código de 6 dígitos que llega al correo del acudiente (15 min, uno por
 * minuto, 5 intentos). El backend nunca dice si la inscripción existe (Regla 31).
 */
export const PUBLIC_SERVICE_PATH = "/eval-col/public/service"

export const UUID_CODIGO = "eval-col-inscripcion-publica-codigo-v1"
export const UUID_CONSULTAR = "eval-col-inscripcion-publica-consultar-v1"
export const UUID_AUTORIZAR = "eval-col-inscripcion-publica-autorizar-v1"

export interface CredencialesConsulta {
  numero: string
  documento: string
  codigo: string
}

/** Respuesta de `/public/service`: `[{ datos }]`; tolera también `{ rows: [{ datos }] }`. */
export function datosDePublicService<T>(body: unknown): T | null {
  const filas = Array.isArray(body)
    ? body
    : body && typeof body === "object" && Array.isArray((body as { rows?: unknown }).rows)
      ? (body as { rows: unknown[] }).rows
      : []
  const fila = filas[0] as { datos?: T } | undefined
  return fila?.datos ?? null
}

export const MENSAJE_ALTA_DEMANDA =
  "En este momento hay muchas personas usando el servicio. Espere un minuto e intente de nuevo."

export async function publicService<T>(
  uuid: string,
  params: Record<string, unknown>,
  captchaToken?: string | null,
): Promise<T | null> {
  const headers = captchaToken ? { "X-Captcha-Token": captchaToken } : undefined
  try {
    return datosDePublicService<T>(await api.post<unknown>(PUBLIC_SERVICE_PATH, { uuid, params }, { headers }))
  } catch (error) {
    if (isAxiosError(error) && (error.response?.status === 429 || error.response?.status === 503))
      throw new Error(MENSAJE_ALTA_DEMANDA)
    throw error
  }
}

/** Pide el código. Siempre `{enviado:true}`, coincidan o no los datos. */
export async function pedirCodigoConsulta(numero: string, documento: string, captchaToken?: string | null): Promise<void> {
  await publicService(UUID_CODIGO, { "BODY.NUMERO": numero.trim(), "BODY.DOCUMENTO": documento.trim() }, captchaToken)
}

const ESTADOS_PUBLICOS: EstadoInscripcionPublica[] = [
  "INSCRITA",
  "EN_LISTA_ESPERA",
  "POR_ELEGIR",
  "UBICACION_PROPUESTA",
  "UBICADO",
  "ADMITIDA",
  "SIN_CUPO",
  "EN_REDISTRIBUCION",
  "ANULADA",
]

/** Opción tal como la devuelve `fn_inscripcion_consulta_publica_interno -> 'opciones'` (sso V424.3). */
interface OpcionPublicaRow {
  id?: number | null
  preferencia?: number | null
  numero?: number | null
  periodoId?: number | null
  gradoId?: number | null
  grado?: string | null
  establecimientoId?: number | null
  establecimiento: string
  sede: string
  jornada: string
  numeroSorteo?: number | string | null
  sorteo?: string | null
  posicion?: number | null
  estado: EstadoOpcion
  reservada?: boolean
  elegida?: boolean
  redistribucion?: boolean
}

export interface ConsultaPublicaDatos {
  encontrada: boolean
  mensaje?: string
  numeroInscripcion?: string
  estado?: string
  aspirante?: string
  grupoAdmision?: string | null
  opciones?: OpcionPublicaRow[] | null
  autorizaciones?: unknown
  motivosAnulacion?: { id: number; nombre: string }[]
  /** Estado de la redistribución (3.5): tras rechazar la ubicación propuesta, EN_REDISTRIBUCION. */
  estadoRedistribucion?: string | null
  /** Por elegir: hasta cuándo (ISO; 24 h, Regla 38). */
  plazoEleccion?: string | null
  /** Primer sorteo pendiente de sus opciones (`fecha` en yyyy-MM-dd). */
  sorteo?: { establecimiento: string; fecha: string } | null
  puedeEditar?: boolean | null
  puedeAmpliar?: boolean | null
}

const sorteoDe = (o: OpcionPublicaRow) => {
  const n = o.numeroSorteo ?? o.sorteo
  return n == null || n === "" ? null : String(n).padStart(4, "0")
}

export function toOpcionConsulta(o: OpcionPublicaRow): OpcionConsulta {
  return {
    id: o.id ?? undefined,
    periodoId: o.periodoId ?? undefined,
    gradoId: o.gradoId ?? undefined,
    establecimientoId: o.establecimientoId ?? undefined,
    numero: o.redistribucion ? null : (o.preferencia ?? o.numero ?? null),
    establecimiento: o.establecimiento,
    sede: o.sede,
    jornada: o.jornada,
    sorteo: sorteoDe(o),
    posicion: o.posicion ?? null,
    estado: o.estado,
    reservada: o.reservada,
    elegida: o.elegida,
  }
}

/** Respuesta encontrada → modelo de la pantalla. */
/** El estado que ve la familia: en redistribución pesa más que el deducido (No admitida tras rechazar, 3.5). */
function estadoPublico(d: ConsultaPublicaDatos): EstadoInscripcionPublica {
  if (d.estado !== "ANULADA" && d.estadoRedistribucion === "EN_REDISTRIBUCION") return "EN_REDISTRIBUCION"
  // No admitida (sin cupo en ninguna opción) se muestra como Sin cupo.
  const estado = d.estado === "NO_ADMITIDA" ? "SIN_CUPO" : d.estado
  return ESTADOS_PUBLICOS.includes(estado as EstadoInscripcionPublica) ? (estado as EstadoInscripcionPublica) : "INSCRITA"
}

const dos = (n: number) => String(n).padStart(2, "0")

/** "09/12/2027 08:00" (hora local), como los plazos del prototipo. */
export function formatearFechaHora(iso: string) {
  const f = new Date(iso)
  return Number.isNaN(f.getTime())
    ? iso
    : `${dos(f.getDate())}/${dos(f.getMonth() + 1)}/${f.getFullYear()} ${dos(f.getHours())}:${dos(f.getMinutes())}`
}

/** "06/12/2027" desde yyyy-MM-dd, sin pasar por zona horaria. */
export function formatearFecha(fecha: string) {
  const [a, m, d] = fecha.slice(0, 10).split("-")
  return a && m && d ? `${d}/${m}/${a}` : fecha
}

export function toInscripcionConsulta(d: ConsultaPublicaDatos, documento: string): InscripcionConsulta {
  const opciones = d.opciones ?? []
  return {
    numero: d.numeroInscripcion ?? "",
    documento,
    aspirante: d.aspirante ?? "",
    grado: opciones.find((o) => o.grado)?.grado ?? "",
    grupoAdmision: d.grupoAdmision ?? "",
    estado: estadoPublico(d),
    plazo: d.plazoEleccion ? formatearFechaHora(d.plazoEleccion) : undefined,
    sorteo: d.sorteo ? { establecimiento: d.sorteo.establecimiento, fecha: formatearFecha(d.sorteo.fecha) } : undefined,
    opciones: opciones.map(toOpcionConsulta),
    autorizaciones: toAutorizaciones(d.autorizaciones),
    motivosAnulacion: d.motivosAnulacion ?? [],
    puedeEditar: d.puedeEditar === true,
    puedeAmpliar: d.puedeAmpliar === true,
  }
}

export type ResultadoConsulta =
  | { encontrada: true; inscripcion: InscripcionConsulta }
  | { encontrada: false; mensaje: string }

export const MENSAJE_NO_ENCONTRADA =
  "Los datos no coinciden o el código no es correcto. Revíselos e intente de nuevo."

export async function consultarInscripcion(c: CredencialesConsulta): Promise<ResultadoConsulta> {
  const d = await publicService<ConsultaPublicaDatos>(UUID_CONSULTAR, {
    "BODY.NUMERO": c.numero.trim(),
    "BODY.DOCUMENTO": c.documento.trim(),
    "BODY.CODIGO": c.codigo,
  })
  if (!d?.encontrada) return { encontrada: false, mensaje: d?.mensaje || MENSAJE_NO_ENCONTRADA }
  // La ubicación propuesta vive en la entidad territorial: segunda lectura con el mismo código.
  // Si falla, la consulta sigue sin ella (la familia ve sus opciones igual).
  const ubicacion = await consultarUbicacion(c).catch(() => null)
  return { encontrada: true, inscripcion: conUbicacion(toInscripcionConsulta(d, c.documento.trim()), ubicacion) }
}

/** Autoriza con el mismo código; tira con el `mensaje` si el código ya no vale. */
export async function autorizarConsultaPublica(
  c: CredencialesConsulta,
  establecimientos: number[],
): Promise<AutorizacionEstablecimiento[]> {
  const d = await publicService<{ encontrada: boolean; mensaje?: string; autorizaciones?: unknown }>(UUID_AUTORIZAR, {
    "BODY.NUMERO": c.numero.trim(),
    "BODY.DOCUMENTO": c.documento.trim(),
    "BODY.CODIGO": c.codigo,
    "BODY.ESTABLECIMIENTOS": establecimientos,
  })
  if (!d?.encontrada) throw new Error(d?.mensaje || "El código venció. Pida uno nuevo y consulte otra vez para autorizar.")
  return toAutorizaciones(d.autorizaciones)
}

// Acciones de Consultar inscripción con el mismo código (sso V425/V432). Cada una devuelve la
// consulta actualizada; si el código ya no vale, `{encontrada:false, mensaje}` → se tira con él.
export const UUID_ELEGIR = "eval-col-inscripcion-publica-elegir-v1"
export const UUID_ANULAR = "eval-col-inscripcion-publica-anular-v1"
export const UUID_UBICACION = "eval-col-ubicacion-publica-consultar-v1"
export const UUID_UBICACION_RESPONDER = "eval-col-ubicacion-publica-responder-v1"

const credencialesParams = (c: CredencialesConsulta) => ({
  "BODY.NUMERO": c.numero.trim(),
  "BODY.DOCUMENTO": c.documento.trim(),
  "BODY.CODIGO": c.codigo,
})

const MENSAJE_CODIGO_VENCIDO = "El código venció. Pida uno nuevo y consulte otra vez."

async function accionConsulta(uuid: string, c: CredencialesConsulta, extra: Record<string, unknown>) {
  const d = await publicService<ConsultaPublicaDatos>(uuid, { ...credencialesParams(c), ...extra })
  if (!d?.encontrada) throw new Error(d?.mensaje || MENSAJE_CODIGO_VENCIDO)
  return toInscripcionConsulta(d, c.documento.trim())
}

/** Quedarme con esta opción (Regla 38): las demás quedan Descartadas. */
export const elegirOpcionPublica = (c: CredencialesConsulta, opcionId: number) =>
  accionConsulta(UUID_ELEGIR, c, { "BODY.OPCION": opcionId })

/** Anula con el Motivo de anulación (id de MOTIVO_ANULACION_INSCRIPCION). */
export const anularInscripcionPublica = (c: CredencialesConsulta, motivoId: number) =>
  accionConsulta(UUID_ANULAR, c, { "BODY.FK_TLV_MOTIVO": motivoId })

/** Ubicación territorial vigente (Redistribución, 3.10) tal como la devuelve `fn_ubicacion_propuesta_interno`. */
export interface UbicacionPublica {
  id: number
  opcionId: number
  establecimiento: string
  sede: string
  jornada: string
  grado: string
  requiereConfirmacion: boolean
  confirmada: boolean
  confirmarHasta: string | null
}

export async function consultarUbicacion(c: CredencialesConsulta): Promise<UbicacionPublica | null> {
  const d = await publicService<{ encontrada: boolean; mensaje?: string; ubicacion?: UbicacionPublica | null }>(
    UUID_UBICACION,
    credencialesParams(c),
  )
  return d?.encontrada ? (d.ubicacion ?? null) : null
}

export async function responderUbicacion(c: CredencialesConsulta, acepta: boolean) {
  const d = await publicService<{
    encontrada: boolean
    mensaje?: string
    ubicacion?: UbicacionPublica | null
    inscripcion?: ConsultaPublicaDatos
  }>(UUID_UBICACION_RESPONDER, { ...credencialesParams(c), "BODY.ACEPTA": acepta })
  if (!d?.encontrada || !d.inscripcion) throw new Error(d?.mensaje || MENSAJE_CODIGO_VENCIDO)
  return { inscripcion: toInscripcionConsulta(d.inscripcion, c.documento.trim()), ubicacion: d.ubicacion ?? null }
}

/**
 * La ubicación propuesta decide el estado que ve la familia: pendiente de confirmar →
 * UBICACION_PROPUESTA; confirmada o sin confirmación → UBICADO. El backend de inscripciones
 * no la conoce (vive en la entidad territorial), por eso se combina aquí.
 */
export function conUbicacion(i: InscripcionConsulta, u: UbicacionPublica | null): InscripcionConsulta {
  if (!u || i.estado === "ANULADA") return i
  const pendiente = u.requiereConfirmacion && !u.confirmada
  return {
    ...i,
    estado: pendiente ? "UBICACION_PROPUESTA" : "UBICADO",
    plazo: pendiente && u.confirmarHasta ? formatearFechaHora(u.confirmarHasta) : i.plazo,
    // U.3.UBI.3: solo la ubicación directa pide el acuse, y una sola vez (no la propuesta ya confirmada).
    ubicacionPorAcusar: !u.requiereConfirmacion && !u.confirmada,
    opciones: i.opciones.map((o) => (o.id === u.opcionId ? { ...o, numero: null, reservada: !pendiente } : o)),
  }
}

// Ampliar y Editar (U.3.EST.1a) y el acuse de la ubicación directa (U.3.UBI.3), con el mismo código (sso V425/V432).
export const UUID_AMPLIAR = "eval-col-inscripcion-publica-ampliar-v1"
export const UUID_EDITAR = "eval-col-inscripcion-publica-editar-v1"
export const UUID_UBICACION_ACUSAR = "eval-col-ubicacion-publica-acusar-v1"

/** Agrega una opción {período, grado} de la cascada pública. */
export const ampliarInscripcionPublica = (c: CredencialesConsulta, periodoId: number, gradoId: number) =>
  accionConsulta(UUID_AMPLIAR, c, { "BODY.PERIODO": periodoId, "BODY.GRADO": gradoId })

/** Quita y reordena: las opciones que quedan, en el nuevo orden de preferencia. */
export const editarOpcionesPublica = (c: CredencialesConsulta, opciones: { periodo: number; grado: number }[]) =>
  accionConsulta(UUID_EDITAR, c, { "BODY.OPCIONES": JSON.stringify(opciones) })

/** Confirma que la familia recibió la ubicación directa; informativo, no cambia el cupo. */
export async function acusarUbicacion(c: CredencialesConsulta): Promise<UbicacionPublica | null> {
  const d = await publicService<{ encontrada: boolean; mensaje?: string; ubicacion?: UbicacionPublica | null }>(
    UUID_UBICACION_ACUSAR,
    credencialesParams(c),
  )
  if (!d?.encontrada) throw new Error(d?.mensaje || MENSAJE_CODIGO_VENCIDO)
  return d.ubicacion ?? null
}
