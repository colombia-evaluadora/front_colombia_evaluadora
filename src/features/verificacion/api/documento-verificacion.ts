import { useQuery } from "@tanstack/react-query"

import { format, isValid, parseISO } from "date-fns"

import { env } from "@/config/env"
import { AltaDemandaError, esEstadoAltaDemanda } from "@/lib/alta-demanda"
import { captchaHeaders } from "@/lib/captcha"

/**
 * Ruta común de verificación (Administración del Sistema, Sección 12.4):
 * `/verificar/<código>`. reporting-service reconoce el documento por la forma del
 * código (`GET /reportes/public/documento/{codigo}`) y devuelve su tipo y estado.
 * Hoy: carné (tres bloques de cuatro) y boletín (base64url, que sigue en su página).
 *
 * `fetch` directo, como en el boletín: página pública, sin Bearer ni el manejo
 * de sesión vencida del interceptor de axios.
 */
/** Tipos que emite el SSO (CHK_TGE_DOCUMENTO_EMISION_TIPO, V740): uno que falte aquí sale como «No encontrado». */
export const NOMBRE_DOCUMENTO_GE = {
  SERVICIO_SOCIAL_CERTIFICADO: "Certificado de servicio social",
  MENCION_HONOR: "Mención de honor",
  CONSTANCIA_ESTUDIO: "Constancia de estudio",
  CERTIFICADO_CALIFICACIONES: "Certificado de calificaciones",
  LIBRO_REGISTRO_ESTUDIANTE: "Folio del libro de registro",
  LIBRO_REGISTRO_GRUPO: "Folio de grupo del libro de registro",
  DIPLOMA: "Diploma",
  ACTA_GRADUACION: "Acta de graduación",
  CERTIFICADO_CULMINACION: "Certificado de culminación",
} as const
export type TipoDocumentoGe = keyof typeof NOMBRE_DOCUMENTO_GE

/** Informes de Gestión Académica: su código es el del boletín (base64url). */
const NOMBRE_INFORME: Record<string, string> = {
  BOLETIN: "Informe de período",
  NARRATIVO_PERIODO: "Informe narrativo de período",
  NARRATIVO_FINAL: "Informe narrativo final",
  INFORME_FINAL: "Informe final",
}

export type EstadoResultado = "VIGENTE" | "SIN_MATRICULA" | "ACTUALIZADO" | "REEMPLAZADO" | "ANULADO"

/** Lo que pinta la página (U.4.RES): estado, datos básicos enmascarados y qué se puede hacer. */
export interface DocumentoResultado {
  codigo: string
  carne: boolean
  estado: EstadoResultado
  /** dd/MM/yyyy de la versión que lo reemplazó. */
  reemplazadoEl: string | null
  detalle: { etiqueta: string; valor: string }[]
  conContenido: boolean
  conArchivo: boolean
  /** ISO: hasta cuándo está bloqueado Ver el contenido. */
  bloqueadoHasta: string | null
}

export type DocumentoVerificacion =
  | { tipo: "NO_ENCONTRADO" }
  /** Boletín emitido antes de guardar copias: sigue en su página, con el PDF vigente. */
  | { tipo: "BOLETIN_SIN_COPIA" }
  | { tipo: "DOCUMENTO"; documento: DocumentoResultado }

const ESTADOS: string[] = ["VIGENTE", "ACTUALIZADO", "REEMPLAZADO", "ANULADO"]

const str = (v: unknown): string | null => (v == null || v === "" || typeof v === "object" ? null : String(v))

const fecha = (iso: string | null, patron: string) => {
  if (!iso) return null
  const f = parseISO(iso)
  return isValid(f) ? format(f, patron) : iso
}

const unir = (...partes: (string | null)[]) => partes.filter(Boolean).join(" · ") || null

export function toDocumentoVerificacion(raw: unknown, codigo: string): DocumentoVerificacion {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>
  const tipo = str(o.tipo)
  const estado = String(o.estado ?? "").toUpperCase()
  const carne = tipo === "CARNE"
  const nombre = carne
    ? "Carné estudiantil"
    : tipo === "BOLETIN"
      ? (NOMBRE_INFORME[str(o.tipoDocumento) ?? "BOLETIN"] ?? NOMBRE_INFORME.BOLETIN)
      : NOMBRE_DOCUMENTO_GE[tipo as TipoDocumentoGe]
  if (!nombre || !ESTADOS.includes(estado)) return { tipo: "NO_ENCONTRADO" }

  const conContenido = o.conContenido === true
  const conArchivo = o.conArchivo === true
  if (tipo === "BOLETIN" && !conContenido && !conArchivo) return { tipo: "BOLETIN_SIN_COPIA" }

  const dane = str(o.dane)
  const ultimos4 = str(o.documentoUltimos4)
  const detalle: [string, string | null][] = [
    ["Documento", nombre],
    ["Establecimiento", unir(str(o.institucion), dane && `DANE ${dane}`)],
    [carne ? "Estudiante" : "Titular", str(o.titular)],
    ["Documento de identidad", ultimos4 && [str(o.documentoTipo), `…${ultimos4}`].filter(Boolean).join(" ")],
    ["Grado", carne ? str(o.gradoGrupo) : unir(str(o.grado), str(o.grupo))],
    carne
      ? ["Vigencia", fecha(str(o.vigencia), "dd/MM/yyyy") ?? str(o.anio)]
      : ["Período", unir(str(o.anio), str(o.periodoNombre))],
    ["Generado", fecha(str(o.emitidoEn), "dd/MM/yyyy HH:mm")],
  ]
  return {
    tipo: "DOCUMENTO",
    documento: {
      codigo,
      carne,
      estado: carne && estado === "VIGENTE" && o.matriculaVigente !== true ? "SIN_MATRICULA" : (estado as EstadoResultado),
      reemplazadoEl: fecha(str(o.reemplazadoEn ?? o.actualizadoEn), "dd/MM/yyyy"),
      detalle: detalle.flatMap(([etiqueta, valor]) => (valor ? [{ etiqueta, valor }] : [])),
      conContenido,
      conArchivo,
      bloqueadoHasta: str(o.bloqueadoHasta),
    },
  }
}

const URL_DOCUMENTO = `${env.API_URL}/reportes/public/documento`

async function fetchDocumento(codigo: string): Promise<DocumentoVerificacion> {
  const res = await fetch(`${URL_DOCUMENTO}/${encodeURIComponent(codigo)}`, {
    credentials: "omit",
  })
  if (res.status === 404) return { tipo: "NO_ENCONTRADO" }
  if (esEstadoAltaDemanda(res.status)) throw new AltaDemandaError()
  if (!res.ok) throw new Error(`Error ${res.status}`)
  return toDocumentoVerificacion(await res.json(), codigo)
}

export function useDocumentoVerificacion(codigo: string) {
  return useQuery({
    queryKey: ["verificacion-documento", codigo],
    queryFn: () => fetchDocumento(codigo),
    enabled: Boolean(codigo),
    // Como el boletín: sin red falla y muestra el aviso, no se queda pausado.
    networkMode: "always",
  })
}

export type ResultadoContenido =
  | { autorizado: true; paginas: string[] }
  | { autorizado: false; intentosRestantes: number; bloqueadoHasta: string | null }

const SIN_RESPUESTA = "No fue posible consultar. Revise su conexión e intente de nuevo."

async function post(codigo: string, accion: string, body: unknown, captchaToken?: string | null) {
  try {
    return await fetch(`${URL_DOCUMENTO}/${encodeURIComponent(codigo)}/${accion}`, {
      method: "POST",
      credentials: "omit",
      headers: { "Content-Type": "application/json", ...captchaHeaders(captchaToken) },
      body: JSON.stringify(body),
    })
  } catch {
    throw new Error(SIN_RESPUESTA)
  }
}

/** La copia emitida, en imágenes, con el número de documento completo del estudiante (U.4.CNT). */
export async function verContenido(
  codigo: string,
  documento: string,
  captchaToken: string | null,
): Promise<ResultadoContenido> {
  const res = await post(codigo, "contenido", { documento }, captchaToken)
  const datos = (await res.json().catch(() => null)) as Record<string, unknown> | null
  if (res.ok && Array.isArray(datos?.paginas)) return { autorizado: true, paginas: datos.paginas as string[] }
  // El 403 del captcha no trae intentos: no es un número errado.
  if (res.status === 403 && typeof datos?.intentosRestantes === "number")
    return { autorizado: false, intentosRestantes: datos.intentosRestantes, bloqueadoHasta: str(datos.bloqueadoHasta) }
  if (esEstadoAltaDemanda(res.status)) throw new AltaDemandaError()
  throw new Error(str(datos?.message) ?? "No fue posible mostrar el contenido. Intente de nuevo.")
}

/** Solo viaja la huella: el archivo no sale del equipo de la persona. */
export async function comprobarArchivo(codigo: string, archivo: File): Promise<boolean> {
  const huella = await crypto.subtle.digest("SHA-256", await archivo.arrayBuffer())
  const sha256 = Array.from(new Uint8Array(huella), (b) => b.toString(16).padStart(2, "0")).join("")
  const res = await post(codigo, "archivo", { sha256 })
  if (esEstadoAltaDemanda(res.status)) throw new AltaDemandaError()
  if (!res.ok) throw new Error("No fue posible comprobar el archivo. Intente de nuevo.")
  return ((await res.json()) as { coincide?: boolean }).coincide === true
}
