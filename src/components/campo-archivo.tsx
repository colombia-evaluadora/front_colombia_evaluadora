import { useRef } from "react"

import { MarcoOpciones } from "@/components/marco-opciones"
import { ACTIONS_BUTTON_HOVER_CLASS } from "@/components/table-row-actions"
import { Button } from "@/components/ui/button"
import { PaperclipIcon, UploadSimpleIcon, XIcon } from "@/components/ui/icons"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

/**
 * Campo para adjuntar un archivo, con el diseño de la plataforma (CLAUDE.md §13): recuadro con label flotante
 * (`MarcoOpciones`), el archivo elegido con su clip (o «Sin archivo adjunto») y a la derecha «Adjuntar» con ícono
 * («Cambiar» si ya hay uno) más la × para quitarlo. El `<input type="file">` nativo queda oculto: su botón y su
 * texto («Ningún archivo seleccionado») no siguen el diseño y se cortaban en los modales.
 */
export function CampoArchivo({
  id,
  label,
  required,
  archivo,
  onChange,
  accept,
  descripcion,
  error,
  disabled,
  textoBoton = "Adjuntar",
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
  /** Texto del botón sin archivo (el prototipo dice «Cargar archivo» en algunos diálogos). */
  textoBoton?: string
}) {
  const input = useRef<HTMLInputElement>(null)
  return (
    <MarcoOpciones
      id={`${id}-marco`}
      label={label}
      required={required}
      error={error}
      descripcion={descripcion}
      contentClassName="flex-nowrap gap-x-3"
    >
      <input
        ref={input}
        id={id}
        type="file"
        accept={accept}
        className="sr-only"
        tabIndex={-1}
        aria-labelledby={`${id}-marco-label`}
        disabled={disabled}
        onChange={(e) => {
          onChange(e.target.files?.[0] ?? null)
          // Permite volver a elegir el mismo archivo después de quitarlo.
          e.target.value = ""
        }}
      />
      {archivo ? (
        <span className="flex min-w-0 flex-1 items-center gap-2">
          <PaperclipIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          <span className="truncate" title={archivo.name}>
            {archivo.name}
          </span>
        </span>
      ) : (
        <span className="min-w-0 flex-1 text-muted-foreground">Sin archivo adjunto</span>
      )}
      <span className={cn("flex shrink-0 items-center gap-1", ACTIONS_BUTTON_HOVER_CLASS)}>
        {archivo ? (
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  color="neutral"
                  size="icon-sm"
                  aria-label={`Quitar ${archivo.name}`}
                  disabled={disabled}
                  onClick={() => onChange(null)}
                />
              }
            >
              <XIcon />
            </TooltipTrigger>
            <TooltipContent>Quitar</TooltipContent>
          </Tooltip>
        ) : null}
        <Button type="button" variant="outline" color="neutral" size="xs" disabled={disabled} onClick={() => input.current?.click()}>
          <UploadSimpleIcon data-icon="inline-start" />
          {archivo ? "Cambiar" : textoBoton}
        </Button>
      </span>
    </MarcoOpciones>
  )
}
