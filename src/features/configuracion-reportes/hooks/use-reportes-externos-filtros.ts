import { configuracionReportesExternosRoute } from "@/router"

import type { ReportesExternosSearch } from "@/features/configuracion-reportes/api/schema-reportes-externos"
import type { PestanaReportes } from "@/features/configuracion-reportes/api/types-reportes-externos"

/** Pestaña y filtros de Reportes externos en la URL. Aplicar un filtro vuelve a la página 0 y cambiar de pestaña los limpia. */
export function useReportesExternosFiltros() {
  const search = configuracionReportesExternosRoute.useSearch()
  const navigate = configuracionReportesExternosRoute.useNavigate()

  const filtrar = ({ buscar, valores }: { buscar: string; valores: Record<string, string> }) =>
    navigate({
      search: (prev) =>
        ({
          ...prev,
          buscar: buscar || undefined,
          estado: valores.estado || undefined,
          unidad: valores.unidad ? Number(valores.unidad) : undefined,
          page: 0,
        }) as ReportesExternosSearch,
      replace: true,
    })

  const elegirPestana = (pestana: PestanaReportes) =>
    navigate({ search: (prev) => ({ pestana, page: 0, pageSize: prev.pageSize ?? 10 }), replace: true })

  const elegirVersion = (version: number | undefined) => navigate({ search: (prev) => ({ ...prev, version }), replace: true })

  return { search, filtrar, elegirPestana, elegirVersion }
}
