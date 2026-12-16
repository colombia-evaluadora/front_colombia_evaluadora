import { useMutation } from "@tanstack/react-query"

import { postMultipart } from "@/lib/files"
import type { MutationConfig } from "@/lib/react-query"

import { ENCABEZADO_URL } from "@/features/configuracion-reportes/api/query/use-encabezado-query"
import type { MembreteSubido, MembreteSubirVars } from "@/features/configuracion-reportes/api/types"

interface MembreteRow {
  pk_tarchivo: number | string
}

/**
 * Paso 1 del membrete propio (R.1.ENC.2): multipart por file-service (campo `ARCHIVO`; PNG, JPG o SVG de hasta 2 MB).
 * Devuelve el `pk_tarchivo` ya validado, que luego va en `FK_MEMBRETE` al guardar el encabezado y pie.
 */
export async function subirMembrete({ establecimiento, archivo }: MembreteSubirVars): Promise<MembreteSubido> {
  const raw = await postMultipart<{ rows: MembreteRow[] } | MembreteRow>(
    `/eval-col${ENCABEZADO_URL}/membrete`,
    establecimiento != null ? { ESTABLECIMIENTO: establecimiento } : {},
    { ARCHIVO: archivo },
  )
  const fila = "rows" in raw ? raw.rows[0] : raw
  return { id: Number(fila.pk_tarchivo), nombre: archivo.name }
}

export const useSubirMembrete = ({ mutationConfig }: { mutationConfig?: MutationConfig<typeof subirMembrete> } = {}) =>
  useMutation({ mutationFn: subirMembrete, ...mutationConfig })
