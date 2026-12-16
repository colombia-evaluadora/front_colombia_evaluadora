import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { desenvolver } from "@/features/gestion-estudiantil/commons/api/jsonb"
import { conParametros } from "@/features/portal/academico/api/query/consulta"
import { seguimientoKeys } from "@/features/portal/seguimiento/api/query-keys"
import type { DatosFamilia, OpcionFamilia } from "@/features/portal/seguimiento/familia/api/types"

export const FAMILIA_BASE = "/portal/seguimiento/familia"

/** Listas del formulario (una vez por sesión): `id` viaja en los `fk_*`, `valor` decide las reglas del front. */
export function useFamiliaOpcionesQuery() {
  return useQuery({
    queryKey: seguimientoKeys.familia.opciones,
    queryFn: () => evalCol.getRows<OpcionFamilia>(`${FAMILIA_BASE}/opciones`),
    staleTime: Infinity,
  })
}

/** Caracterización de la matrícula (W.15). La lectura no crea nada: sin fila es la copia del año anterior o la hoja en blanco. */
export function useFamiliaQuery(matriculaId: number) {
  return useQuery({
    queryKey: seguimientoKeys.familia.detalle(matriculaId),
    queryFn: async () => {
      const filas = await evalCol.getRows<Record<string, unknown>>(
        conParametros(FAMILIA_BASE, { MATRICULA: matriculaId }),
      )
      return desenvolver<DatosFamilia>(filas[0], "datos", "No se encontró la información de la familia.")
    },
    refetchOnWindowFocus: false,
  })
}
