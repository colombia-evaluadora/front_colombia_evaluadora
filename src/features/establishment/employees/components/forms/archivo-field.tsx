import { useStore } from "@tanstack/react-form"

import { CampoAdjunto } from "@/components/campo-adjunto"
import { isFieldInvalid, toFieldErrors, useFieldContext, useFormDisabled } from "@/lib/forms"

import { problemaArchivo } from "@/features/establishment/employees/utils/archivo"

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
 * Un solo archivo del formulario con el campo común (`CampoAdjunto`). El peso no lo filtra el campo: un archivo que
 * pesa de más se queda a la vista con el error (E.3.DOC.2a) y el schema (`problemaArchivo`) no deja enviar.
 */
export function ArchivoField({ label, hint, extensions, maxMb, required }: ArchivoFieldProps) {
  const field = useFieldContext<File | null>()
  const state = useStore(field.store, (s) => s)
  const submissionAttempts = useStore(field.form.store, (s) => s.submissionAttempts)
  const disabled = useFormDisabled()
  const file = state.value
  const problema = problemaArchivo(file, { extensions, maxMb, tipos: tiposDeAyuda(hint) })
  const errorSchema = isFieldInvalid({ state }, submissionAttempts) ? toFieldErrors(state.meta.errors)[0]?.message : undefined

  return (
    <CampoAdjunto
      id={`${field.name}-input`}
      label={label}
      required={required}
      archivos={file ? [file] : []}
      onChange={(a) => {
        field.handleChange((a[0] as File | undefined) ?? null)
        field.handleBlur()
      }}
      accept={extensions.map((e) => `.${e}`).join(",")}
      maxMb={Number.POSITIVE_INFINITY}
      descripcion={hint}
      error={problema ?? errorSchema}
      disabled={disabled}
    />
  )
}
