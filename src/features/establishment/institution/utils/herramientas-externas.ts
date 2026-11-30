import { z } from "zod"

import { maxLength, minLength, required } from "@/lib/forms/messages"

import type { ProveedorFormValues } from "@/features/establishment/institution/api/types/herramienta-externa"

/** Límites de la ventana Configurar proveedor (informe, 2.5); el backend los vuelve a exigir (sso V572.1). */
export const PROVEEDOR_MIN = 2
export const PROVEEDOR_MAX = 60
export const DOMINIOS_MAX = 5
export const URL_CREAR_MAX = 2048

export const MENSAJE_DOMINIO_CON_RUTA =
  "Escriba solo el dominio, sin https ni ruta (p. ej. meet.google.com)."
export const MENSAJE_DECLARACION = "Marque la declaración para guardar."

/** Como lo guarda el backend: sin espacios a los lados y en minúsculas. */
export const normalizarDominio = (dominio: string) => dominio.trim().toLowerCase()

const RE_DOMINIO = /^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{0,61}[a-z0-9]$/

/** Error de un dominio (ya normalizado) o undefined. Mismo orden y mensajes que el backend. */
export function errorDominio(dominio: string): string | undefined {
  if (!dominio) return "Hay un dominio vacío."
  if (/(:\/\/|\/|\?|#|@)/.test(dominio) || /^[a-z][a-z0-9+.-]*:/.test(dominio)) {
    return MENSAJE_DOMINIO_CON_RUTA
  }
  if (dominio.includes("*")) {
    return `No use comodines en los dominios: escriba cada dominio completo (${dominio}).`
  }
  if (/^[0-9.]+$/.test(dominio) || dominio.includes(":") || dominio.startsWith("[")) {
    return `No use direcciones IP: escriba el nombre del dominio (${dominio}).`
  }
  if (dominio.length > 253 || !RE_DOMINIO.test(dominio)) {
    return `El dominio ${dominio} no es válido (p. ej. meet.google.com).`
  }
  return undefined
}

/** Error de la lista de dominios: cantidad, cada dominio y repetidos. */
export function errorDominios(dominios: string[]): string | undefined {
  const normalizados = dominios.map(normalizarDominio)
  if (normalizados.length === 0) return required("El dominio del proveedor")
  if (normalizados.length > DOMINIOS_MAX) return `Escriba hasta ${DOMINIOS_MAX} dominios.`
  for (const d of normalizados) {
    const error = errorDominio(d)
    if (error) return error
  }
  if (new Set(normalizados).size !== normalizados.length) return "Hay dominios repetidos."
  return undefined
}

/** Host de una dirección https (sin puerto) o null si no es https o no se puede leer. */
export function hostHttps(url: string): string | null {
  const m = /^https:\/\/([^/?#]*)/i.exec(url)
  if (!m || !m[1] || m[1].includes("@")) return null
  return m[1].toLowerCase().replace(/:[0-9]+$/, "")
}

/** Dirección para crear: opcional, https y con host igual a uno de los dominios (sin subdominios). */
export function errorUrlCrear(url: string, dominios: string[]): string | undefined {
  const valor = url.trim()
  if (!valor) return undefined
  if (valor.length > URL_CREAR_MAX) return maxLength(URL_CREAR_MAX, "La dirección para crear")
  if (!/^https:\/\//i.test(valor) || /\s/.test(valor))
    return "La dirección para crear debe empezar por https://."
  const host = hostHttps(valor)
  if (!host) return "La dirección para crear no es válida."
  if (!dominios.map(normalizarDominio).includes(host)) {
    return "La dirección para crear debe ser de uno de los dominios del proveedor."
  }
  return undefined
}

/** Proveedor: 2 a 60 caracteres y sin enlaces (es el nombre que ve el docente). */
export function errorProveedor(proveedor: string): string | undefined {
  const valor = proveedor.trim()
  if (!valor) return required("El proveedor")
  if (valor.length < PROVEEDOR_MIN) return minLength(PROVEEDOR_MIN, "El proveedor")
  if (valor.length > PROVEEDOR_MAX) return maxLength(PROVEEDOR_MAX, "El proveedor")
  if (/([a-z][a-z0-9+.-]*:\/\/|www\.)/i.test(valor)) {
    return "Escriba el nombre del servicio, sin enlaces (p. ej. Google Meet)."
  }
  return undefined
}

/** Schema del formulario: cada error va a su campo. */
export const proveedorFormSchema = z
  .object({
    proveedor: z.string(),
    dominios: z.array(z.string()),
    urlCrear: z.string(),
    declaracion: z.boolean(),
  })
  .superRefine((v: ProveedorFormValues, ctx) => {
    const errores: [keyof ProveedorFormValues, string | undefined][] = [
      ["proveedor", errorProveedor(v.proveedor)],
      ["dominios", errorDominios(v.dominios)],
      ["urlCrear", errorUrlCrear(v.urlCrear, v.dominios)],
      ["declaracion", v.declaracion ? undefined : MENSAJE_DECLARACION],
    ]
    for (const [campo, message] of errores) {
      if (message) ctx.addIssue({ code: "custom", path: [campo], message })
    }
  })

/** «04/05/2027» de la fecha del backend; «—» si no hay. */
export function fechaConfiguracion(valor: string | null): string {
  const m = valor ? /^(\d{4})-(\d{2})-(\d{2})/.exec(valor) : null
  return m ? `${m[3]}/${m[2]}/${m[1]}` : "—"
}
