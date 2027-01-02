import * as React from "react"

import { useNotify } from "@/components/notice/notice-context"
import { toDateOnly } from "@/features/academic-management/commons/utils/fechas"
import { getErrorMessage } from "@/lib/api-client"
import { useExportarActividadesJson } from "@/features/planeador/api/mutations/exportar-actividades-json"
import { fetchTodasLasActividadesMias } from "@/features/planeador/api/query/use-actividades-mias-query"
import { usePlaneadorDocenteScope } from "@/features/planeador/hooks/use-planeador-docente-scope"
import { downloadJson } from "@/features/planeador/lib/download-json"
import { textoExportado } from "@/lib/texto-exportado"

export interface UsePlaneadorExportarJsonResult {
  importarOpen: boolean
  setImportarOpen: (open: boolean) => void
  /** `true` mientras se consulta o se exporta (deshabilita «Exportar todo»). */
  exportando: boolean
  handleExportarJson: () => Promise<void>
}

/**
 * "Exportar todo" (JSON): TODAS las actividades del docente, no las del rail (acotado por día/búsqueda/estado y
 * paginado). El endpoint exige filtro: se mandan `IDS` de una consulta aparte sin filtros.
 */
export function usePlaneadorExportarJson(
  scope: ReturnType<typeof usePlaneadorDocenteScope>,
  viendoOtroDocente: boolean,
): UsePlaneadorExportarJsonResult {
  const { notify } = useNotify()
  const [importarOpen, setImportarOpen] = React.useState(false)
  const [exportandoTodo, setExportandoTodo] = React.useState(false)
  const exportarJson = useExportarActividadesJson({
    mutationConfig: {
      onSuccess: (actividadesExportadas) => {
        downloadJson(`actividades-planeador-${toDateOnly(new Date())}.json`, actividadesExportadas)
        notify(textoExportado(actividadesExportadas.length, "JSON"))
      },
      onError: () => notify("No se pudo exportar el JSON.", { variant: "error" }),
    },
  })

  async function handleExportarJson() {
    setExportandoTodo(true)
    try {
      const todas = await fetchTodasLasActividadesMias({
        funcionario: scope.funcionario,
        sede: scope.sedeId,
        periodo: scope.periodoId,
      })
      if (todas.length === 0) {
        notify(
          viendoOtroDocente ? "El docente no tiene nada planeado para exportar." : "No tienes nada planeado para exportar.",
          { variant: "error" },
        )
        setExportandoTodo(false)
        return
      }
      exportarJson.mutate({ ids: todas.map((actividad) => actividad.id) })
    } catch (error) {
      notify(getErrorMessage(error), { variant: "error" })
    }
    setExportandoTodo(false)
  }

  return {
    importarOpen,
    setImportarOpen,
    exportando: exportandoTodo || exportarJson.isPending,
    handleExportarJson,
  }
}
