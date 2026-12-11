import { CampoAdjunto } from "@/components/campo-adjunto"

import { MAX_SOPORTE_MB } from "@/features/academic-management/reports/utils/formato-externa"

interface CampoSoporteExternaProps {
  id: string
  /** En la planilla el título ya está en la columna: la etiqueta queda solo para lectores de pantalla. */
  etiquetaOculta?: string
  archivo: File | null
  onChange: (archivo: File | null) => void
  error?: string
  disabled?: boolean
  descripcion?: string
}

export function CampoSoporteExterna({ id, etiquetaOculta, archivo, onChange, error, disabled, descripcion }: CampoSoporteExternaProps) {
  return (
    <CampoAdjunto
      id={id}
      label={
        etiquetaOculta ? (
          <span className="sr-only">{etiquetaOculta}</span>
        ) : (
          <>
            Soporte<span className="text-red">*</span>
          </>
        )
      }
      archivos={archivo ? [archivo] : []}
      onChange={(archivos) => onChange((archivos[0] as File | undefined) ?? null)}
      accept=".pdf,.jpg,.jpeg,.png"
      maxMb={MAX_SOPORTE_MB}
      placeholder="Cargar archivo"
      descripcion={descripcion}
      error={error}
      disabled={disabled}
    />
  )
}
