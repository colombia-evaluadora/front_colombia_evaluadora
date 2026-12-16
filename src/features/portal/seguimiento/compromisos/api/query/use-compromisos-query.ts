import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { conParametros, dia } from "@/features/portal/academico/api/query/consulta"
import { seguimientoKeys } from "@/features/portal/seguimiento/api/query-keys"
import type { Compromiso, ItemCompromiso } from "@/features/portal/seguimiento/compromisos/api/types"

interface CompromisoRow {
  id: number
  tipo: Compromiso["tipo"]
  estado: Compromiso["estado"]
  fecha: string
  fecha_revision: string | null
  puede_aceptar: boolean | null
  items: Array<{
    orden: number
    descripcion: string | null
    responsable: ItemCompromiso["responsable"]
    plazo: string | null
  }> | null
}

const toCompromiso = (r: CompromisoRow): Compromiso => ({
  id: r.id,
  tipo: r.tipo,
  estado: r.estado,
  fecha: dia(r.fecha),
  fechaRevision: r.fecha_revision ? dia(r.fecha_revision) : null,
  puedeAceptar: r.puede_aceptar === true,
  items: (r.items ?? [])
    .map((i) => ({
      orden: i.orden,
      descripcion: i.descripcion ?? "",
      responsable: i.responsable,
      plazo: i.plazo ? dia(i.plazo) : null,
    }))
    .sort((a, b) => a.orden - b.orden),
})

/** Compromisos de la matrícula elegida, del más reciente al más antiguo (W.11). */
export function useCompromisosQuery(matriculaId: number | null) {
  return useQuery({
    queryKey: seguimientoKeys.compromisos.lista(matriculaId ?? "none"),
    queryFn: async () =>
      (
        await evalCol.getRows<CompromisoRow>(
          conParametros("/portal/seguimiento/compromisos", { MATRICULA: matriculaId }),
        )
      ).map(toCompromiso),
    enabled: matriculaId != null,
  })
}
