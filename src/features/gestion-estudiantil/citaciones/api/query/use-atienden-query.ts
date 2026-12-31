import { keepPreviousData, useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"

import { citacionesKeys } from "@/features/gestion-estudiantil/citaciones/api/query-keys"
import type { FuncionarioInvolucrable } from "@/features/gestion-estudiantil/convivencia/api/types"

const LIMITE = 50

/** Quienes atienden alguna citación visible para el usuario: opciones del filtro «Quién atiende». */
export function useAtiendenFiltroQuery() {
  return useQuery({
    queryKey: [...citacionesKeys.all, "atienden-filtro"] as const,
    queryFn: () =>
      evalCol.getRows<{ fk_tfuncionario: number; nombre: string }>("/gestion-estudiantil/citaciones/opciones/atienden"),
    staleTime: 30_000,
  })
}

/** Candidatos a «Quién atiende» (funcionarios del establecimiento de la matrícula). Sin matrícula queda deshabilitado. */
export function useAtiendenQuery(matricula: number | null, search: string) {
  const q = search.trim().slice(0, 100)
  return useQuery({
    queryKey: [...citacionesKeys.all, "atienden", matricula, q] as const,
    queryFn: () => {
      const params = new URLSearchParams({ MATRICULA: String(matricula), LIMITE: String(LIMITE) })
      if (q) params.set("SEARCH", q)
      return evalCol.getRows<FuncionarioInvolucrable>(`/gestion-estudiantil/citaciones/opciones/funcionarios?${params}`)
    },
    enabled: matricula != null,
    staleTime: 30_000,
    placeholderData: keepPreviousData,
  })
}
