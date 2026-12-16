import { useState } from "react"

import { useNotify } from "@/components/notice/notice-context"
import { getErrorMessage } from "@/lib/api-client"

import { useGenerarDocumentoCreado } from "@/features/configuracion-reportes/api/mutations/generar-documento-creado"
import type { DocumentoCreado, GenerarDocumentoVars } from "@/features/configuracion-reportes/api/types-plantillas"
import { mensajeGenerado } from "@/features/configuracion-reportes/lib/generar"

export interface ParaGenerar {
  documento: DocumentoCreado
  registro: GenerarDocumentoVars["registro"]
  nombre: string
  detalle: string
  establecimiento?: number | null
}

/** «Generar [Nombre]»: con Dirigida a abre su modal (`enModal`); sin él, descarga el PDF directo. */
export function useGenerarDocumento() {
  const { notify } = useNotify()
  const directo = useGenerarDocumentoCreado()
  const [enModal, setEnModal] = useState<ParaGenerar | null>(null)

  const generar = (para: ParaGenerar) => {
    if (para.documento.dirigidaA) {
      setEnModal(para)
      return
    }
    directo.mutate(
      { documentoId: para.documento.id, registro: para.registro, establecimiento: para.establecimiento },
      {
        onSuccess: () => notify(mensajeGenerado(para.documento.nombre, para.nombre), { variant: "success" }),
        onError: (error) => notify(getErrorMessage(error), { variant: "error" }),
      },
    )
  }

  return { generar, generando: directo.isPending, enModal, cerrarModal: () => setEnModal(null) }
}
