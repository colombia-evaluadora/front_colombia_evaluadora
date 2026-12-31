import { useForm } from "@tanstack/react-form"

import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { UserIcon } from "@/components/ui/icons"
import { toEmailInput } from "@/lib/text-input"

import { forgotPasswordFormSchema, type ForgotPasswordFormValues } from "@/features/auth/api/schema"

interface ForgotPasswordFormProps {
  id: string
  onSubmit: (values: ForgotPasswordFormValues) => void
}

export function ForgotPasswordForm({ id, onSubmit }: ForgotPasswordFormProps) {
  const form = useForm({
    defaultValues: { email: "" },
    validators: {
      onChange: forgotPasswordFormSchema,
    },
    onSubmit: ({ value }) => onSubmit(value),
  })

  return (
    <form
      id={id}
      onSubmit={(e) => {
        e.preventDefault()
        form.handleSubmit()
      }}
    >
      <FieldGroup>
        <form.Field name="email">
          {(field) => {
            const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
            return (
              <Field variant="outlined" data-invalid={isInvalid}>
                <FieldLabel htmlFor={field.name}>Número de documento</FieldLabel>
                <InputGroup className="rounded-sm border-input has-[[data-slot=input-group-control]:focus-visible]:border-ring has-[[data-slot=input-group-control]:focus-visible]:ring-2 has-[[data-slot=input-group-control]:focus-visible]:ring-ring/20 has-[[data-slot][aria-invalid=true]]:border-red">
                  <InputGroupAddon align="inline-start" className="ml-2">
                    <UserIcon className="size-4 text-muted-foreground" />
                  </InputGroupAddon>
                  <InputGroupInput placeholder="Ingrese su número de documento"
                    id={field.name}
                    name={field.name}
                    type="text"
                    inputMode="text"
                    autoComplete="username"
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(toEmailInput(e.target.value))}
                    aria-invalid={isInvalid}
                  />
                </InputGroup>
                {isInvalid ? (
                  <FieldError errors={field.state.meta.errors} />
                ) : (
                  <FieldDescription>
                    Sin puntos ni espacios.
                  </FieldDescription>
                )}
              </Field>
            )
          }}
        </form.Field>
      </FieldGroup>
    </form>
  )
}
