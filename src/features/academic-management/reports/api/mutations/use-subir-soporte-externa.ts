import { useMutation } from "@tanstack/react-query"

import { postMultipart } from "@/lib/files"

interface SoporteRow {
  pk_tarchivo: number
}

async function subirSoporte(archivo: File): Promise<number> {
  const raw = await postMultipart<{ rows: SoporteRow[] } | SoporteRow>(
    "/eval-col/informes/externa/soporte",
    {},
    { SOPORTE: archivo },
  )
  const fila = "rows" in raw ? raw.rows[0] : raw
  return fila.pk_tarchivo
}

/** Sube un soporte de nota externa y devuelve su `pk_tarchivo`, para enviarlo como FK_TARCHIVO. */
export function useSubirSoporteExternaMutation() {
  return useMutation({ mutationFn: subirSoporte })
}
