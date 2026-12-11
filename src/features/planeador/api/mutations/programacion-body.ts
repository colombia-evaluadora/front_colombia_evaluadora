import type { Actividad } from "@/features/planeador/api/types/actividad"

/**
 * Campos del Bloque 4 que se añaden al body del POST y del PUT: unidad de duración, espacio de
 * interacción, enlace externo y herramientas. El form deja vacío lo que no corresponde al espacio
 * elegido (enlace solo con Enlace externo, herramientas solo con Espacio interno): el back rechaza
 * lo que no cuadra, así que no se envía.
 */
export function programacionBody(actividad: Actividad): Record<string, unknown> {
  const body: Record<string, unknown> = {}
  if (actividad.unidadDuracionId != null) body.FK_TLV_UNIDAD_DURACION = actividad.unidadDuracionId
  if (actividad.espacioInteraccionId != null) body.FK_TLV_ESPACIO_INTERACCION = actividad.espacioInteraccionId
  const url = actividad.urlEspacioExterno?.trim()
  if (url) body.URL_ESPACIO_EXTERNO = url
  const herramientas = actividad.herramientasEspacio ?? []
  // Con Espacio interno la lista vacía también viaja: es la forma de quitar todas las herramientas.
  if (herramientas.length > 0 || actividad.espacioInteraccionValor === "INTERNO") body.HERRAMIENTAS_ESPACIO = herramientas
  return body
}

/** `aviso` del PUT de la actividad (Regla 38: la unidad nueva soltó evidencias); `undefined` si no hay. */
export function avisoDeRespuesta(respuesta: unknown): string | undefined {
  const rows = (respuesta as { rows?: { aviso?: string | null }[] } | null)?.rows
  const fila = Array.isArray(rows) ? rows[0] : (respuesta as { aviso?: string | null } | null)
  const aviso = fila?.aviso?.trim()
  return aviso ? aviso : undefined
}
