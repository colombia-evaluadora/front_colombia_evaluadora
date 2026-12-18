import { createFormHook } from "@tanstack/react-form"

import { enfocarPrimerError } from "@/lib/forms/enfocar-primer-error"
import {
  fieldContext,
  formContext,
  useFieldContext,
  useFormContext,
} from "@/lib/forms/form-context"
import {
  CheckboxField,
  DateField,
  NumberField,
  SelectField,
  TextareaField,
  TextField,
  TimeField,
} from "@/lib/forms/fields"

/**
 * Hook de formularios de la app. `useAppForm` + `<form.AppField>` exponen
 * los campos registrados como `field.TextField`, `field.SelectField`, etc.
 * (ver `fields.tsx`), que ya traen label, error, estado inválido y
 * `disabled` del `FormDisabledProvider`.
 *
 * `useFieldContext`/`useFormContext` comparten los mismos contextos, así un
 * componente propio (un combobox, un campo muy particular) puede leer el
 * `field` actual sin recibirlo por props: basta con montarlo dentro de
 * `<form.AppField>`.
 */
const { useAppForm: useAppFormBase, withForm } = createFormHook({
  fieldContext,
  formContext,
  fieldComponents: {
    TextField,
    TextareaField,
    NumberField,
    SelectField,
    DateField,
    CheckboxField,
    TimeField,
  },
  formComponents: {},
})

/**
 * `useAppForm` con el comportamiento común de Guardar con errores (patrón P.2): además del `onSubmitInvalid` propio
 * del formulario, si lo tiene, lleva el foco al primer campo inválido.
 */
const useAppForm = ((opciones: Parameters<typeof useAppFormBase>[0]) =>
  useAppFormBase({
    ...opciones,
    onSubmitInvalid: (props: never) => {
      ;(opciones.onSubmitInvalid as ((p: never) => void) | undefined)?.(props)
      enfocarPrimerError()
    },
  } as Parameters<typeof useAppFormBase>[0])) as unknown as typeof useAppFormBase

export { useAppForm, withForm }

export { useFieldContext, useFormContext }
export { isFieldInvalid, toFieldErrors } from "@/lib/forms/field-state"
export { FormDisabledContext, useFormDisabled } from "@/lib/forms/form-disabled-context"
export { FormDisabledProvider } from "@/lib/forms/form-disabled-provider"
