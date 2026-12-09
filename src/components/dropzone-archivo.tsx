import {
  FileUpload,
  FileUploadDropzone,
  FileUploadItem,
  FileUploadItemDelete,
  FileUploadItemMetadata,
  FileUploadItemPreview,
  FileUploadList,
} from "@/components/ui/file-upload"
import { ImageIcon } from "@/components/ui/icons"
import { cn } from "@/lib/utils"

/**
 * Zona para adjuntar **un** archivo con arrastrar y soltar o clic (prototipo de Comunicaciones: borde punteado,
 * ícono, «Adjuntar archivo» en negrita y debajo los formatos y el límite). Al elegir muestra el archivo con la
 * opción de quitarlo. Sobre `FileUpload` de `ui/file-upload`.
 *
 * Tipo y tamaño los valida el schema del formulario (para mostrar su mensaje debajo): un archivo que no
 * cumple `accept` también se entrega por `onChange` en lugar de descartarse en silencio.
 */
export function DropzoneArchivo({
  id,
  label,
  required,
  archivo,
  onChange,
  accept,
  descripcion,
  error,
  disabled,
  titulo = "Adjuntar archivo",
}: {
  id: string
  /** Label accesible de la zona (p. ej. «Soporte»). */
  label: string
  required?: boolean
  archivo: File | null
  onChange: (archivo: File | null) => void
  /** p. ej. ".pdf,.jpg,.jpeg,.png" (filtra el selector del sistema). */
  accept?: string
  /** Texto debajo del título: formatos, cantidad y límite. */
  descripcion?: string
  error?: string
  disabled?: boolean
  titulo?: string
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <FileUpload
        id={id}
        label={label}
        required={required}
        value={archivo ? [archivo] : []}
        onValueChange={(files) => onChange(files.at(-1) ?? null)}
        onFileReject={(file) => onChange(file)}
        accept={accept}
        maxFiles={1}
        disabled={disabled}
        invalid={Boolean(error)}
      >
        {!archivo && (
          <FileUploadDropzone
            aria-invalid={error ? true : undefined}
            className={cn("flex-col gap-1 border-dashed p-5 text-center", error && "border-red")}
          >
            <ImageIcon aria-hidden className="size-6 text-muted-foreground" />
            <p className="text-sm font-semibold">
              {titulo}
              {required && <span className="text-red"> *</span>}
            </p>
            {descripcion && <p className="text-xs text-muted-foreground">{descripcion}</p>}
          </FileUploadDropzone>
        )}
        <FileUploadList>
          {archivo && (
            <FileUploadItem value={archivo}>
              <FileUploadItemPreview />
              <FileUploadItemMetadata />
              <FileUploadItemDelete />
            </FileUploadItem>
          )}
        </FileUploadList>
      </FileUpload>
      {error && <p role="alert" className="text-sm text-red">{error}</p>}
    </div>
  )
}
