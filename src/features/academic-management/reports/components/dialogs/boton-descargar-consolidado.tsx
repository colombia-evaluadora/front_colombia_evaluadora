import { AccionBarra } from "@/components/layout/acciones-secundarias"
import { useNotify } from "@/components/notice/notice-context"
import { FileDownloadOutlinedIcon } from "@/components/ui/icons"
import { getErrorMessage } from "@/lib/api-client"

import { useExportConsolidadoGrupo } from "@/features/academic-management/reports/api/mutations/export-informe"
import { PERIODO_FINAL_ID } from "@/features/academic-management/reports/api/types"

interface BotonDescargarConsolidadoProps {
  grupoId: number | null
  /** Los marcados en el filtro; `PERIODO_FINAL_ID` es el informe final (el back lo recibe como null). */
  periodos: number[]
}

/** Consolidado del grupo en PDF: un documento por período marcado y otro para el Final. */
export function BotonDescargarConsolidado({ grupoId, periodos }: BotonDescargarConsolidadoProps) {
  const { notify } = useNotify()
  const exportar = useExportConsolidadoGrupo()

  async function descargar() {
    if (grupoId == null) return
    for (const periodo of periodos) {
      try {
        const resultado = await exportar.mutateAsync({
          grupoId,
          periodoId: periodo === PERIODO_FINAL_ID ? null : periodo,
        })
        notify(resultado.message, { variant: resultado.status === "error" ? "error" : "success" })
      } catch (e) {
        notify(getErrorMessage(e), { variant: "error" })
      }
    }
  }

  return (
    <AccionBarra
      icono={<FileDownloadOutlinedIcon />}
      texto="Descargar consolidado del grupo"
      disabled={grupoId == null || periodos.length === 0 || exportar.isPending}
      soloEnLinea
      onClick={() => void descargar()}
    />
  )
}
