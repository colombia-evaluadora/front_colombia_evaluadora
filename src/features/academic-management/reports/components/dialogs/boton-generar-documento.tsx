import * as React from "react"

import { useNotify } from "@/components/notice/notice-context"
import { Button } from "@/components/ui/button"
import { FileTextIcon, SpinnerIcon } from "@/components/ui/icons"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { getErrorMessage } from "@/lib/api-client"
import { useOnlineOnly } from "@/lib/offline/use-online-only"

import {
  useExportDocumentoInforme,
  type DocumentoInforme,
} from "@/features/academic-management/reports/api/mutations/export-informe"
import { DialogAvisoBloqueo } from "@/features/academic-management/reports/components/dialogs/dialog-aviso-bloqueo"

export interface PeriodoDocumento {
  id: number
  nombre: string
}

interface BotonGenerarDocumentoProps {
  documento: DocumentoInforme
  /** Texto sin el contador: «Generar informe final» → «Generar informe final (3)». */
  etiqueta: string
  grupoId: number | null
  matriculaIds: number[]
  /** Los documentos de período piden un período por llamada; el final cubre el año y va sin períodos. */
  periodos?: PeriodoDocumento[]
  primario?: boolean
}

/** Genera un PDF por documento (informe final, narrativo de período o final); un 422 (Regla 83) abre el aviso «No se puede generar el informe». */
export function BotonGenerarDocumento({
  documento,
  etiqueta,
  grupoId,
  matriculaIds,
  periodos,
  primario = true,
}: BotonGenerarDocumentoProps) {
  const soloEnLinea = useOnlineOnly("El informe se genera en el servidor; necesitas conexión para descargarlo.")
  const { notify } = useNotify()
  const exportar = useExportDocumentoInforme()
  const [bloqueo, setBloqueo] = React.useState<string | null>(null)

  const sinPeriodos = documento === "narrativo-periodo" && (periodos?.length ?? 0) === 0
  const n = matriculaIds.length
  const disabled = n === 0 || grupoId == null || sinPeriodos || exportar.isPending || soloEnLinea.disabled

  async function generar() {
    if (grupoId == null) return
    const destinos = documento === "final" || documento === "narrativo-final" ? [undefined] : (periodos ?? [])
    const fallidos: string[] = []
    // Un período sin resultado no detiene a los demás: se nombran todos al final.
    const bloqueos: string[] = []
    for (const periodo of destinos) {
      try {
        const resultado = await exportar.mutateAsync({
          documento,
          grupoId,
          matriculaIds,
          periodoId: periodo?.id,
          periodoNombre: periodo?.nombre,
        })
        if (resultado.noSePuede) {
          bloqueos.push(resultado.message)
          continue
        }
        if (resultado.status === "error") fallidos.push(resultado.message)
        else notify(resultado.message)
      } catch (e) {
        fallidos.push(getErrorMessage(e))
      }
    }
    if (bloqueos.length > 0) setBloqueo(bloqueos.join(" "))
    if (fallidos.length > 0) notify(`No se pudo generar — ${fallidos.join(" · ")}`, { variant: "error" })
  }

  return (
    <>
      <DialogAvisoBloqueo
        open={bloqueo != null}
        onOpenChange={(open) => !open && setBloqueo(null)}
        titulo="No se puede generar el informe"
      >
        {bloqueo}
      </DialogAvisoBloqueo>
      <Tooltip>
        <TooltipTrigger render={<span className="inline-flex" />}>
          <Button
            type="button"
            color="primary"
            variant={primario ? "fill" : "outline"}
            size="sm"
            disabled={disabled}
            aria-busy={exportar.isPending}
            onClick={() => void generar()}
          >
            {exportar.isPending ? (
              <SpinnerIcon data-icon="inline-start" className="animate-spin" />
            ) : (
              <FileTextIcon data-icon="inline-start" />
            )}
            {etiqueta} ({n})
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          {soloEnLinea.tooltip ??
            (sinPeriodos
              ? "Marque al menos un período."
              : n === 0
                ? "Seleccione uno o varios estudiantes en la tabla."
                : `${etiqueta} de los estudiantes seleccionados.`)}
        </TooltipContent>
      </Tooltip>
    </>
  )
}
