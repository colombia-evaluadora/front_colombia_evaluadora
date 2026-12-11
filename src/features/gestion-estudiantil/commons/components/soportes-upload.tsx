import { useId } from "react"

import { CampoAdjunto } from "@/components/campo-adjunto"

interface SoportesUploadProps {
  label: string
  archivos: File[]
  onChange: (archivos: File[]) => void
  max: number
  disabled?: boolean
  /** Reemplaza el texto de ayuda del campo. */
  ayuda?: string
  /** Tipos aceptados; por defecto PDF, JPG y PNG. */
  accept?: string
  required?: boolean
  error?: string
}

/** Soportes PDF, JPG o PNG de hasta 10 MB (3.1 y 3.2), con el campo común de adjuntos (`CampoAdjunto`). */
export function SoportesUpload({ label, archivos, onChange, max, disabled, ayuda, accept = ".pdf,.jpg,.jpeg,.png", required, error }: SoportesUploadProps) {
  const id = useId()
  return (
    <CampoAdjunto
      id={`soportes-${id}`}
      label={label}
      required={required}
      archivos={archivos}
      onChange={(a) => onChange(a as File[])}
      accept={accept}
      max={max}
      descripcion={ayuda}
      error={error}
      disabled={disabled}
    />
  )
}
