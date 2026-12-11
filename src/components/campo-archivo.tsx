import { CampoAdjunto } from "@/components/campo-adjunto"

/** Un solo archivo con el campo común de adjuntos (`CampoAdjunto`); se mantiene la firma para quienes ya lo usan. */
export function CampoArchivo({
  id,
  label,
  required,
  archivo,
  onChange,
  accept = "",
  descripcion,
  error,
  disabled,
  textoBoton,
}: {
  id: string
  label: string
  required?: boolean
  archivo: File | null
  onChange: (archivo: File | null) => void
  /** p. ej. ".pdf,.jpg,.jpeg,.png" */
  accept?: string
  descripcion?: string
  error?: string
  disabled?: boolean
  /** Texto del campo vacío (el prototipo dice «Cargar archivo» en algunos diálogos). */
  textoBoton?: string
}) {
  return (
    <CampoAdjunto
      id={id}
      label={label}
      required={required}
      archivos={archivo ? [archivo] : []}
      onChange={(a) => onChange((a[0] as File | undefined) ?? null)}
      accept={accept}
      maxMb={Number.POSITIVE_INFINITY}
      placeholder={textoBoton}
      descripcion={descripcion}
      error={error}
      disabled={disabled}
    />
  )
}
