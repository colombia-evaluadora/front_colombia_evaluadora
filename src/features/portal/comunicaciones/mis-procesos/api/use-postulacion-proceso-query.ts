import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { procesosKeys, type Postulacion } from "@/features/comunicaciones/procesos/api/procesos"

/** Postulación propia con sus documentos y los requisitos por subsanar; cuelga de `["procesos"]` y la invalida toda escritura. */
export function usePostulacionProcesoQuery(id: number | null | undefined) {
  return useQuery({
    queryKey: [...procesosKeys.raiz, "postulacion", id ?? "none"],
    enabled: Boolean(id),
    queryFn: async () => (await evalCol.getRows<Postulacion>(`/comunicaciones/procesos/postulaciones/${id}`))[0] ?? null,
  })
}
