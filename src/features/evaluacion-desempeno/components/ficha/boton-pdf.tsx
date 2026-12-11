import { useState } from "react"

import { useNotify } from "@/components/notice/notice-context"
import { Button } from "@/components/ui/button"
import { FilePdfIcon } from "@/components/ui/icons"
import { Spinner } from "@/components/ui/spinner"
import { downloadReport, type ReportKey } from "@/lib/report-client"

/**
 * Descarga un documento de la evaluación por el `reporting-service` (D.2.DOC.1 y 2): «Protocolo (PDF)», con
 * calificaciones, solo para el evaluador y el evaluado; «Edicto (PDF)», sin calificaciones. La descarga empieza sola;
 * si falla, el aviso de la página dice por qué.
 */
export function BotonPdf({ clave, filtros, children }: { clave: Extract<ReportKey, "ed-protocolo" | "ed-edicto">; filtros: Record<string, unknown>; children: string }) {
  const { notify } = useNotify()
  const [pendiente, setPendiente] = useState(false)
  const descargar = async () => {
    setPendiente(true)
    const r = await downloadReport(clave, { format: "pdf", filters: filtros })
    setPendiente(false)
    if (r.status === "error") notify(r.message, { variant: "error" })
  }
  return (
    <Button size="sm" variant="outline" color="neutral" disabled={pendiente} onClick={() => void descargar()}>
      {pendiente ? <Spinner data-icon="inline-start" /> : <FilePdfIcon data-icon="inline-start" />}
      {children}
    </Button>
  )
}
