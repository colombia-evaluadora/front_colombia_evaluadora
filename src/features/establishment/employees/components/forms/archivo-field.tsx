import { useRef } from "react"
import { useStore } from "@tanstack/react-form"

import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { FileTextIcon, PaperclipIcon, XIcon } from "@/components/ui/icons"
import { formatBytes } from "@/lib/image-file"
import { isFieldInvalid, toFieldErrors, useFieldContext, useFormDisabled } from "@/lib/forms"
import { cn } from "@/lib/utils"

import { pesoEnMb, problemaArchivo } from "@/features/establishment/employees/utils/archivo"

interface ArchivoFieldProps {
  label: string
  /** "PDF, Word, Excel, JPG o PNG; máximo 10 MB." */
  hint: string
  extensions: readonly string[]
  maxMb: number
  required?: boolean
}

/** Los tipos que se nombran en el mensaje de formato: lo que va antes del ";" en la ayuda. */
const tiposDeAyuda = (hint: string) => hint.split(";")[0]

/**
 * Un solo archivo, con su tipo, su peso y que no esté vacío validados al elegirlo (el back los vuelve a validar).
 * Un archivo que no sirve se queda a la vista en rojo, con el error junto al campo (E.3.DOC.2a); el formulario no
 * se envía mientras tanto (el schema usa `problemaArchivo`) y el botón principal lo deshabilita quien lo monta.
 */
export function ArchivoField({ label, hint, extensions, maxMb, required }: ArchivoFieldProps) {
  const field = useFieldContext<File | null>()
  const state = useStore(field.store, (s) => s)
  const submissionAttempts = useStore(field.form.store, (s) => s.submissionAttempts)
  const disabled = useFormDisabled()
  const input = useRef<HTMLInputElement>(null)
  const file = state.value
  const problema = problemaArchivo(file, { extensions, maxMb, tipos: tiposDeAyuda(hint) })
  const invalid = problema != null || isFieldInvalid({ state }, submissionAttempts)

  function choose(next: File) {
    field.handleChange(next)
    field.handleBlur()
  }

  return (
    <Field
      orientation="vertical"
      data-invalid={invalid || undefined}
      data-disabled={disabled || undefined}
    >
      <FieldLabel htmlFor={`${field.name}-input`}>
        {label}
        {required && " *"}
      </FieldLabel>
      <FieldDescription>{hint}</FieldDescription>
      <input
        ref={input}
        id={`${field.name}-input`}
        type="file"
        hidden
        accept={extensions.map((e) => `.${e}`).join(",")}
        onChange={(event) => {
          const next = event.target.files?.[0]
          event.target.value = ""
          if (next) choose(next)
        }}
      />
      {file ? (
        <div
          className={cn(
            "flex items-center gap-2 rounded-md border px-3 py-2 text-sm",
            problema
              ? "border-red-stroke bg-red-22 text-red"
              : "border-border bg-muted/40 text-primary",
          )}
        >
          <FileTextIcon className="size-4 shrink-0" aria-hidden />
          <span className="min-w-0 flex-1 truncate">
            {/* Con el peso pasado, el mismo formato del mensaje ("12,4 MB"). */}
            {file.name} ·{" "}
            {problema && file.size > maxMb * 1024 * 1024
              ? pesoEnMb(file.size)
              : formatBytes(file.size)}
          </span>
          {disabled ? null : (
            <Button
              type="button"
              variant="ghost"
              color="neutral"
              size="icon-sm"
              aria-label="Quitar archivo"
              onClick={() => field.handleChange(null)}
            >
              <XIcon />
            </Button>
          )}
        </div>
      ) : (
        <Button
          type="button"
          variant="outline"
          color="neutral"
          size="sm"
          className="w-fit"
          disabled={disabled}
          onClick={() => input.current?.click()}
        >
          <PaperclipIcon data-icon="inline-start" />
          Elegir archivo
        </Button>
      )}
      {problema ? (
        <FieldError>{problema}</FieldError>
      ) : invalid ? (
        <FieldError errors={toFieldErrors(state.meta.errors)} />
      ) : null}
    </Field>
  )
}
