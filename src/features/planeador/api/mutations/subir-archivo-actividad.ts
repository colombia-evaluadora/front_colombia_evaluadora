import { postMultipart } from "@/lib/files"
import { unwrapRow, type RowsEnvelope } from "@/lib/response-envelope"

/** Sube un archivo de la actividad y devuelve su `FK_TARCHIVO`. El nombre lleva la extensión real: el backend infiere el `Content-Type` por ella. */
export async function subirArchivoActividad(actividadId: number, file: File, background?: boolean): Promise<number> {
  const respuesta = await postMultipart<RowsEnvelope<{ fk_tarchivo: number }> | { fk_tarchivo: number }>(
    `/eval-col/planeador/actividades/${actividadId}/adaptaciones/archivo`,
    {},
    { ARCHIVO: file },
    { background },
  )
  return unwrapRow<{ fk_tarchivo: number }>(respuesta).fk_tarchivo
}
