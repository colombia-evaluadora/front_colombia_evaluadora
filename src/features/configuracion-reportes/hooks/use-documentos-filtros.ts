import { configuracionReportesDocumentosRoute } from "@/router"

import type { EstadoDocumento, OrdenDocumento, PestanaPagina } from "@/features/configuracion-reportes/api/types"

/** Filtros del listado de Documentos en la URL; aplicar vuelve a la página 0. */
export function useDocumentosFiltros() {
  const search = configuracionReportesDocumentosRoute.useSearch()
  const navigate = configuracionReportesDocumentosRoute.useNavigate()

  const filtrar = ({ buscar, valores }: { buscar: string; valores: Record<string, string> }) =>
    navigate({
      search: (prev) => ({
        ...prev,
        buscar: buscar || undefined,
        modulo: valores.modulo || undefined,
        estado: (valores.estado || undefined) as EstadoDocumento | undefined,
        page: 0,
      }),
      replace: true,
    })

  const elegirEstablecimiento = (id: number | null) =>
    navigate({
      search: (prev) => ({ ...prev, establecimiento: id ?? undefined, page: 0 }),
      replace: true,
    })

  const paginar = (cambio: { page?: number; pageSize?: number }) => navigate({ search: (prev) => ({ ...prev, ...cambio }), replace: true })

  const ordenar = (orden: OrdenDocumento | undefined, desc: boolean) =>
    navigate({ search: (prev) => ({ ...prev, orden, desc: orden ? desc : undefined, page: 0 }), replace: true })

  const elegirPestana = (pestana: PestanaPagina) => navigate({ search: (prev) => ({ ...prev, pestana }), replace: true })

  return { search, filtrar, elegirEstablecimiento, paginar, ordenar, elegirPestana }
}
