import { useState } from "react"
import { useForm } from "@tanstack/react-form"
import type { EnlaceContrasena, RequisitosServidor } from "@/features/auth/api/requisitos-contrasena"
import { ReglasContrasena } from "@/features/auth/components/reglas-contrasena"
import { useRequisitosServidor } from "@/features/auth/hooks/use-requisitos-servidor"
import {
  EyeIcon,
  EyeSlashIcon,
  InfoIcon,
  LockIcon,
} from "@/components/ui/icons"

import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"

import { restorePasswordFormSchema, type RestorePasswordFormValues } from "@/features/auth/api/schema"

interface RestorePasswordFormProps {
  id: string
  onSubmit: (values: { password: string; confirmPassword: string }) => void
  /** Enlace del correo: con él el SSO comprueba los requisitos que el front no puede. */
  enlace?: EnlaceContrasena
  /** Avisa si se cumplen todos los requisitos y la confirmación coincide (U.6.OLV.1). */
  onListoChange?: (listo: boolean) => void
}

/** Un requisito sin comprobar no bloquea: al guardar, el SSO los revisa todos. */
function estaListo(values: RestorePasswordFormValues, servidor: RequisitosServidor | undefined) {
  return (
    restorePasswordFormSchema.safeParse(values).success &&
    servidor?.sinDatosPersonales !== false &&
    servidor?.distintaDeUltimas !== false
  )
}

export function RestorePasswordForm({ id, onSubmit, enlace, onListoChange }: RestorePasswordFormProps) {
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  const form = useForm({
    defaultValues: {
      password: "",
      confirmPassword: "",
    },
    validators: {
      onChange: restorePasswordFormSchema,
    },
    onSubmit: ({ value }) => onSubmit(value),
    listeners: {
      onChange: ({ formApi }) =>
        onListoChange?.(estaListo(formApi.state.values, servidor.requisitosDe(formApi.state.values.password))),
    },
  })
  const servidor = useRequisitosServidor(enlace, (requisitos) =>
    onListoChange?.(estaListo(form.state.values, requisitos)),
  )

  return (
    <form
      id={id}
      onSubmit={(e) => {
        e.preventDefault()
        form.handleSubmit()
      }}
    >
      <FieldGroup>
        <form.Field name="password">
          {(field) => {
            const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
            return (
              <Field variant="outlined" data-invalid={isInvalid}>
                <FieldLabel htmlFor={field.name}>Nueva contraseña</FieldLabel>
                <InputGroup className="rounded-sm border-input has-[[data-slot=input-group-control]:focus-visible]:border-ring has-[[data-slot=input-group-control]:focus-visible]:ring-2 has-[[data-slot=input-group-control]:focus-visible]:ring-ring/20 has-[[data-slot][aria-invalid=true]]:border-red">
                  <InputGroupAddon align="inline-start" className="ml-2">
                    <LockIcon className="size-4 text-muted-foreground" />
                  </InputGroupAddon>
                  <InputGroupInput
                    id={field.name}
                    name={field.name}
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Ingrese su nueva contraseña"
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => {
                      field.handleChange(e.target.value)
                      servidor.consultar(e.target.value)
                    }}
                    aria-invalid={isInvalid}
                    aria-describedby={isInvalid ? `${field.name}-error` : undefined}
                  />
                  <InputGroupAddon align="inline-end" className="mr-2">
                    <InputGroupButton
                      size="icon-xs"
                      className="text-muted-foreground hover:text-primary"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                      aria-pressed={showPassword}
                    >
                      {showPassword ? <EyeSlashIcon /> : <EyeIcon />}
                    </InputGroupButton>
                  </InputGroupAddon>
                </InputGroup>
                {/* Requisitos siempre a la vista, marcados al cumplirse (U.6.ESC.1a): ellos dicen qué falta. El error
                    escrito solo aparece con el campo vacío, que la lista no explica. */}
                {isInvalid && !field.state.value ? (
                  <FieldError id={`${field.name}-error`} errors={field.state.meta.errors} />
                ) : null}
                <ReglasContrasena
                  valor={field.state.value}
                  id={isInvalid ? `${field.name}-error` : undefined}
                  servidor={servidor.requisitosDe(field.state.value)}
                />
              </Field>
            )
          }}
        </form.Field>
        <form.Field name="confirmPassword">
          {(field) => {
            const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
            // El `.refine` del schema apunta su error a este campo, así que
            // "válido y con contenido" ya significa que coinciden.
            const matches = !isInvalid && field.state.value.length > 0
            return (
              <Field variant="outlined" data-invalid={isInvalid}>
                <FieldLabel htmlFor={field.name}>Confirmar contraseña</FieldLabel>
                <InputGroup className="rounded-sm border-input has-[[data-slot=input-group-control]:focus-visible]:border-ring has-[[data-slot=input-group-control]:focus-visible]:ring-2 has-[[data-slot=input-group-control]:focus-visible]:ring-ring/20 has-[[data-slot][aria-invalid=true]]:border-red">
                  <InputGroupAddon align="inline-start" className="ml-2">
                    <LockIcon className="size-4 text-muted-foreground" />
                  </InputGroupAddon>
                  <InputGroupInput
                    id={field.name}
                    name={field.name}
                    type={showConfirmPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Repita su nueva contraseña"
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                    aria-invalid={isInvalid}
                  />
                  <InputGroupAddon align="inline-end" className="mr-2">
                    <InputGroupButton
                      className="text-muted-foreground hover:text-primary"
                      size="icon-xs"
                      onClick={() => setShowConfirmPassword((v) => !v)}
                      aria-label={showConfirmPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                      aria-pressed={showConfirmPassword}
                    >
                      {showConfirmPassword ? <EyeSlashIcon /> : <EyeIcon />}
                    </InputGroupButton>
                  </InputGroupAddon>
                </InputGroup>
                {isInvalid && <FieldError errors={field.state.meta.errors} />}
                {matches && (
                  <p className="text-green flex items-center gap-1 text-sm">
                    <InfoIcon className="size-5 shrink-0" aria-hidden="true" />
                    Las contraseñas coinciden
                  </p>
                )}
              </Field>
            )
          }}
        </form.Field>
      </FieldGroup>
    </form>
  )
}
