import * as React from "react"

import { useAdscripcionGrupoQuery } from "@/features/academic-management/reports/api/query/use-adscripcion-query"
import { agruparAdscripcionPorMatricula } from "@/features/academic-management/reports/utils/agrupar-adscripcion"

/** Una sola llamada por grupo; `staleTime` evita repetirla al filtrar. */
export function useAdscripcionGrupo(grupoId: number, habilitado: boolean) {
  const { data } = useAdscripcionGrupoQuery(grupoId, habilitado)
  return React.useMemo(() => agruparAdscripcionPorMatricula(data ?? []), [data])
}
