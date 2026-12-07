import { useState } from "react"

import { useCreateUnidad } from "@/features/planeador/api/mutations/create-unidad"
import { useUnidadesQuery } from "@/features/planeador/api/query/use-unidades-query"
import type { UnidadTematica } from "@/features/planeador/api/types/unidad-tematica"
import { infoGeneralUnidad, unirUnidadesCreadas, type DatosUnidadRapida } from "@/features/planeador/components/forms/form-editar-actividad/comun/lib/unidad-info-general"

export interface UseUnidadesActividadResult {
  unidades: UnidadTematica[]
  /** Crea la unidad en el backend y la devuelve con su id real para asignarla de una. */
  crearUnidad: (data: DatosUnidadRapida) => Promise<UnidadTematica>
}

/**
 * Unidades del query más las creadas al vuelo (ya persistidas, con id real): se guardan acá para
 * que aparezcan en el `<Select>` sin esperar el refetch.
 */
export function useUnidadesActividad(): UseUnidadesActividadResult {
  const { data: unidadesResult } = useUnidadesQuery()
  const [unidadesCreadas, setUnidadesCreadas] = useState<UnidadTematica[]>([])
  const createUnidadMutation = useCreateUnidad()
  const unidades = unirUnidadesCreadas(unidadesResult?.rows ?? [], unidadesCreadas)

  async function crearUnidad(data: DatosUnidadRapida): Promise<UnidadTematica> {
    const info = infoGeneralUnidad(data)
    const { id } = await createUnidadMutation.mutateAsync(info)
    const nueva: UnidadTematica = { ...info, id, criterios: [], actividades: [] }
    setUnidadesCreadas((prev) => [...prev, nueva])
    return nueva
  }

  return { unidades, crearUnidad }
}
