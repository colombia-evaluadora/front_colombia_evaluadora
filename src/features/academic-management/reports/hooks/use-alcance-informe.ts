import { useJornadasInformeQuery } from "@/features/academic-management/reports/api/query/use-cascada-query"
import type { FiltrosInforme } from "@/features/academic-management/reports/components/informe-filtros"

/** Regla 80: el alcance (solo sus grupos, ve informes) lo calcula el backend por jornada; sin jornada elegida, vale lo común a todas. */
export function useAlcanceInforme(filtros: FiltrosInforme) {
  const jornadas = useJornadasInformeQuery(filtros.sedeId, filtros.anio)
  const lista = jornadas.data ?? []
  const elegida = lista.find((j) => j.id === filtros.jornadaId)
  return {
    soloSusGrupos: elegida ? elegida.soloSusGrupos : lista.length > 0 && lista.every((j) => j.soloSusGrupos),
    puedeVerInformes: elegida ? elegida.puedeVerInformes : true,
  }
}
