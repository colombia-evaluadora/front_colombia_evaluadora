import { useMemo } from "react"

import {
  useOrdenCuestionarioCatalogQuery,
  useRetroalimentacionCuestionarioCatalogQuery,
  useTipoPreguntaCatalogQuery,
} from "@/features/planeador/api/query/catalogos-lista-valor"

const ORDEN_FIJO = "fijo"

/** Listas del cuestionario y los valores que se aplican si el docente no elige: Fijo y la primera retroalimentación. */
export function useCuestionarioCatalogos() {
  const { data: tipos = [] } = useTipoPreguntaCatalogQuery()
  const { data: ordenes = [] } = useOrdenCuestionarioCatalogQuery()
  const { data: retroalimentaciones = [] } = useRetroalimentacionCuestionarioCatalogQuery()

  const predeterminados = useMemo(
    () => ({
      orden: (ordenes.find((o) => o.valor.trim().toLowerCase() === ORDEN_FIJO) ?? ordenes[0])?.valor,
      retroalimentacion: retroalimentaciones[0]?.valor,
    }),
    [ordenes, retroalimentaciones],
  )

  return { tipos, ordenes, retroalimentaciones, predeterminados }
}
