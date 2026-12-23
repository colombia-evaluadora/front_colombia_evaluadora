import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { conParametros, dia } from "@/features/portal/academico/api/query/consulta"
import type { Anotacion } from "@/features/portal/seguimiento/anotaciones/api/types"
import { seguimientoKeys } from "@/features/portal/seguimiento/api/query-keys"

interface AnotacionRow {
  id: number
  tipo: Anotacion["tipo"]
  fecha: string
  codigo: string | null
  titulo: string | null
  detalle: string | null
  valoracion: Anotacion["valoracion"]
  situacion: Anotacion["situacion"]
  registrado_por: string | null
}

const toAnotacion = (r: AnotacionRow): Anotacion => ({
  id: r.id,
  tipo: r.tipo,
  fecha: dia(r.fecha),
  codigo: r.codigo,
  titulo: r.titulo ?? "",
  detalle: r.detalle,
  valoracion: r.valoracion,
  situacion: r.situacion,
  registradoPor: r.registrado_por,
})

/** Anotaciones y reconocimientos de la matrícula elegida, por fecha descendente (W.8). */
export function useAnotacionesQuery(matriculaId: number | null) {
  return useQuery({
    queryKey: seguimientoKeys.anotaciones.lista(matriculaId ?? "none"),
    queryFn: async () =>
      (
        await evalCol.getRows<AnotacionRow>(
          conParametros("/portal/seguimiento/anotaciones", { MATRICULA: matriculaId }),
        )
      ).map(toAnotacion),
    enabled: matriculaId != null,
  })
}
