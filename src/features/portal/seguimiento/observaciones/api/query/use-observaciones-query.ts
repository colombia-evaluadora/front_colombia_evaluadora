import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { conParametros } from "@/features/portal/academico/api/query/consulta"
import { seguimientoKeys } from "@/features/portal/seguimiento/api/query-keys"
import { agruparPorPeriodo, type ObservacionRow } from "@/features/portal/seguimiento/observaciones/utils/agrupar"

/** Observaciones y sugerencias de la matrícula elegida (W.9, V637), agrupadas por período. */
export function useObservacionesPortalQuery(matriculaId: number | null) {
  return useQuery({
    queryKey: seguimientoKeys.observaciones.lista(matriculaId ?? "none"),
    queryFn: async () =>
      agruparPorPeriodo(
        await evalCol.getRows<ObservacionRow>(
          conParametros("/portal/observaciones-sugerencias", { FK_TMATRICULA: matriculaId }),
        ),
      ),
    enabled: matriculaId != null,
  })
}
