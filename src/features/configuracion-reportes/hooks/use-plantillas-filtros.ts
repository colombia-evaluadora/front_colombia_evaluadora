import { configuracionReportesPlantillasRoute } from "@/router"

import type { PlantillasBaseSearch } from "@/features/configuracion-reportes/api/schema-plantillas"
import type { PestanaPlantillas } from "@/features/configuracion-reportes/api/types-plantillas"

/** Pestaña y filtros de Plantillas base en la URL. Aplicar un filtro vuelve a la página 0 y cambiar de pestaña los limpia. */
export function usePlantillasFiltros() {
  const search = configuracionReportesPlantillasRoute.useSearch()
  const navigate = configuracionReportesPlantillasRoute.useNavigate()

  const filtrar = ({ buscar, valores }: { buscar: string; valores: Record<string, string> }) =>
    navigate({
      search: (prev) =>
        ({
          ...prev,
          buscar: buscar || undefined,
          ...Object.fromEntries(Object.entries(valores).map(([clave, valor]) => [clave, valor || undefined])),
          page: 0,
        }) as PlantillasBaseSearch,
      replace: true,
    })

  const elegirPestana = (pestana: PestanaPlantillas) =>
    navigate({ search: (prev) => ({ pestana, page: 0, pageSize: prev.pageSize ?? 10 }), replace: true })

  return { search, filtrar, elegirPestana }
}
