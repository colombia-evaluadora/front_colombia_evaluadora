import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { conParametros } from "@/features/portal/academico/api/query/consulta"
import { constanciaKeys } from "@/features/portal/constancia/api/query-keys"
import type { Constancia, MotivoNoDisponible } from "@/features/portal/constancia/api/types"

interface ConstanciaRow {
  estudiante: string | null
  establecimiento: string | null
  grado: string | null
  grupo: string | null
  jornada: string | null
  anio: number | null
  estado: string | null
  disponible: boolean | null
  motivo: MotivoNoDisponible | null
  dirigida_a_defecto: string | null
}

const toConstancia = (r: ConstanciaRow): Constancia => ({
  estudiante: r.estudiante ?? "",
  establecimiento: r.establecimiento ?? "",
  grado: r.grado ?? "",
  grupo: r.grupo ?? "",
  jornada: r.jornada ?? "",
  anio: r.anio,
  estado: r.estado ?? "Cursando",
  disponible: r.disponible === true,
  motivo: r.motivo,
  dirigidaADefecto: r.dirigida_a_defecto ?? "",
})

/** Lo que la pantalla Constancia de estudio (W.7) necesita de la matrícula elegida. */
export function useConstanciaQuery(matriculaId: number | null) {
  return useQuery({
    queryKey: constanciaKeys.detalle(matriculaId ?? "none"),
    queryFn: async () => {
      const [fila] = await evalCol.getRows<ConstanciaRow>(
        conParametros("/portal/matricula/constancia", { MATRICULA: matriculaId }),
      )
      return fila ? toConstancia(fila) : null
    },
    enabled: matriculaId != null,
    staleTime: 5 * 60_000,
  })
}
