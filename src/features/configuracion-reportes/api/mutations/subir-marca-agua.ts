import { useMutation } from "@tanstack/react-query"

import { postMultipart } from "@/lib/files"
import type { MutationConfig } from "@/lib/react-query"

import { BASE_CONFIGURACION_REPORTES } from "@/features/configuracion-reportes/api/query/use-documentos-query"
import type { MarcaAguaSubida, MarcaAguaSubirVars } from "@/features/configuracion-reportes/api/types"

interface MarcaAguaRow {
  pk_tarchivo: number | string
}

/**
 * Paso 1 de la marca de agua (R.1.PRE.1): multipart por file-service (campo `ARCHIVO`, PNG de hasta 2 MB). Devuelve el
 * `pk_tarchivo` ya validado, que luego va en `PRESENTACION.MARCA_AGUA` al guardar el documento.
 */
export async function subirMarcaAgua({ id, establecimiento, archivo }: MarcaAguaSubirVars): Promise<MarcaAguaSubida> {
  const raw = await postMultipart<{ rows: MarcaAguaRow[] } | MarcaAguaRow>(
    `/eval-col${BASE_CONFIGURACION_REPORTES}/documentos/${id}/marca-agua`,
    establecimiento != null ? { ESTABLECIMIENTO: establecimiento } : {},
    { ARCHIVO: archivo },
  )
  const fila = "rows" in raw ? raw.rows[0] : raw
  return { id: Number(fila.pk_tarchivo), nombre: archivo.name }
}

export const useSubirMarcaAgua = ({ mutationConfig }: { mutationConfig?: MutationConfig<typeof subirMarcaAgua> } = {}) =>
  useMutation({ mutationFn: subirMarcaAgua, ...mutationConfig })
