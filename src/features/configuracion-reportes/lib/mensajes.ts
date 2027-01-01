import type { SeccionesModificadas } from "@/features/configuracion-reportes/api/rows"

const SE_USA = "en los documentos que se generen desde ahora."

export const MENSAJE_ENCABEZADO_GUARDADO = `Encabezado y pie guardados. Se usarán ${SE_USA}`

/** Aviso de guardado (Regla 4): nombra la pestaña guardada; con varias a la vez, «Cambios guardados». */
export function mensajeGuardado(c: SeccionesModificadas): string {
  const pestanas = [
    c.texto && `Texto guardado. Se usará ${SE_USA}`,
    (c.firmas || c.encargados) && `Firmas guardadas. Se usarán ${SE_USA}`,
    c.presentacion && `Presentación guardada. Se usará ${SE_USA}`,
    c.numeracion && `Numeración guardada. Se usará ${SE_USA}`,
    c.opciones && `Opciones guardadas. Se usarán ${SE_USA}`,
  ].filter((m): m is string => Boolean(m))
  return pestanas.length === 1 ? pestanas[0] : `Cambios guardados. Se usarán ${SE_USA}`
}
