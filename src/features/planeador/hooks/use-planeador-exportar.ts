import { parToString, type ActividadTab, type ActividadTabPair } from "@/features/planeador/api/query/use-actividades-tabs-query"
import { useUnidadesTabsQuery } from "@/features/planeador/api/query/use-unidades-tabs-query"
import { usePlaneadorDocenteScope } from "@/features/planeador/hooks/use-planeador-docente-scope"
import {
  usePlaneadorExportarJson,
  type UsePlaneadorExportarJsonResult,
} from "@/features/planeador/hooks/use-planeador-exportar-json"
import { rotuloCompuesto } from "@/features/planeador/lib/rotulos-compuestos"
import { resolverRotuloUnidad } from "@/features/planeador/lib/unidad-instrumento-label"
import { statusToEstadoDerivado } from "@/features/planeador/lib/estado-derivado"
import type { ActividadStatus } from "@/features/planeador/api/types/actividad"

interface Params {
  /** Pestañas de rótulo del nivel elegido (todas con «Todos los niveles»). */
  tabs: ActividadTab[]
  /** Pares del nivel elegido; con «Todos los niveles» son los de todas las pestañas. */
  pares: ActividadTabPair[] | undefined
  buscar: string | undefined
  estado: ActividadStatus | undefined
  instrumento: number | undefined
  viendoOtroDocente: boolean
}

/** Filtros del reporte `planeador-actividades` (sin `dia`, con alcance e instrumento), encabezados de la pestaña y el intercambio JSON. */
export function usePlaneadorExportar({ tabs, pares, buscar, estado, instrumento, viendoOtroDocente }: Params) {
  const scope = usePlaneadorDocenteScope()
  const { data: unidadTabs } = useUnidadesTabsQuery()
  const json: UsePlaneadorExportarJsonResult = usePlaneadorExportarJson(scope, viendoOtroDocente)

  const filtros = {
    SEARCH: buscar,
    ESTADOS: estado ? [statusToEstadoDerivado(estado)] : undefined,
    GRADO_ASIGNATURA_PARES: pares?.length ? pares.map(parToString) : undefined,
    FUNCIONARIO: scope.funcionario,
    SEDE: scope.sedeId,
    PERIODO: scope.periodoId,
    INSTRUMENTO: instrumento,
  }
  // El reporte trae fijos "Actividad"/"Unidad tematica": se reemplazan por los rótulos reales.
  const rotulos = tabs.length
    ? {
        actividad: rotuloCompuesto(tabs.map((t) => t.rotulo)) ?? tabs[0].rotulo,
        unidad:
          rotuloCompuesto(tabs.map((t) => resolverRotuloUnidad(t.referenteId, t.gradoIds[0], unidadTabs))) ??
          resolverRotuloUnidad(undefined, undefined, unidadTabs),
        asignatura: rotuloCompuesto(
          tabs.map((t) => unidadTabs?.find((u) => u.referenteId === t.referenteId)?.rotuloArea),
        ),
      }
    : undefined

  return { ...json, filtros, rotulos, puedeExportarReporte: scope.funcionario == null }
}
