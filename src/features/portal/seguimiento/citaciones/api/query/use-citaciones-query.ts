import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { conParametros } from "@/features/portal/academico/api/query/consulta"
import { seguimientoKeys } from "@/features/portal/seguimiento/api/query-keys"
import type { Citacion } from "@/features/portal/seguimiento/citaciones/api/types"

interface CitacionRow {
  id: number
  fecha_hora: string
  lugar: string | null
  motivo: string | null
  estado: Citacion["estado"]
  puede_confirmar: boolean | null
}

const toCitacion = (r: CitacionRow): Citacion => ({
  id: r.id,
  fechaHora: r.fecha_hora,
  lugar: r.lugar ?? "",
  motivo: r.motivo ?? "",
  estado: r.estado,
  puedeConfirmar: r.puede_confirmar === true,
})

/** Citaciones de la matrícula elegida (W.10); W.8 las lee con `enabled` solo para el acudiente. */
export function useCitacionesQuery(matriculaId: number | null, enabled = true) {
  return useQuery({
    queryKey: seguimientoKeys.citaciones.lista(matriculaId ?? "none"),
    queryFn: async () =>
      (
        await evalCol.getRows<CitacionRow>(
          conParametros("/portal/seguimiento/citaciones", { MATRICULA: matriculaId }),
        )
      ).map(toCitacion),
    enabled: enabled && matriculaId != null,
  })
}
