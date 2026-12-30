import { useState } from "react"

import { Button } from "@/components/ui/button"
import { FieldError } from "@/components/ui/field"
import { FilePdfIcon } from "@/components/ui/icons"

import {
  descargarDocumentoProceso,
  type DocumentoProceso,
} from "@/features/gestion-estudiantil/convivencia/api/descargar-reportes"

interface Props {
  documento: DocumentoProceso
  procesoId: number
  fkRecurso?: number
  /** Valores actuales del modal: el PDF sale con ellos aunque el acto aún no esté registrado. */
  borrador?: () => Record<string, unknown>
  children: string
}

/** Genera el PDF que se firma y luego se carga en el mismo modal. */
export function BotonDocumento({ documento, procesoId, fkRecurso, borrador, children }: Props) {
  const [error, setError] = useState("")
  const descargar = async () => {
    setError("")
    try {
      const r = await descargarDocumentoProceso(documento, procesoId, fkRecurso, borrador?.())
      if (r.status === "error") setError(r.message)
    } catch {
      setError("No se pudo descargar el documento. Intente de nuevo.")
    }
  }
  return (
    <div className="flex flex-col gap-1">
      <Button type="button" size="sm" variant="outline" color="neutral" className="w-fit" onClick={() => void descargar()}>
        <FilePdfIcon data-icon="inline-start" />
        {children}
      </Button>
      {error && <FieldError>{error}</FieldError>}
    </div>
  )
}
