import {
  ArrowLeftIcon,
  ArrowRightIcon,
  LinkBreakIcon,
  PasswordIcon,
  ShieldIcon,
  WarningCircleIcon,
} from "@/components/ui/icons"
import { useState } from "react"
import { Link, useSearch } from "@tanstack/react-router"

import { HighDemandBanner } from "@/components/public/public-page"
import { Button } from "@/components/ui/button"
import {
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Spinner } from "@/components/ui/spinner"
import { Turnstile } from "@/components/captcha/turnstile"
import { paths } from "@/config/paths"
import { esAltaDemanda } from "@/lib/alta-demanda"
import { useCaptcha } from "@/hooks/use-captcha"

import { useRestorePassword } from "@/features/auth/api/mutations/restore-password"
import { usePasswordResetLink } from "@/features/auth/hooks/use-password-reset-link"
import { RestorePasswordForm } from "@/features/auth/components/forms/form-restore-password"
import { ContrasenaEstablecida } from "@/features/auth/components/contrasena-establecida"
import type { RestorePasswordFormValues } from "@/features/auth/api/schema"

const RESTORE_PASSWORD_FORM_ID = "restore-password-form"

export function RestorePasswordPage() {
  // U.6.ESC.3: al guardar, la confirmación «Contraseña establecida» en su propia pantalla.
  const [establecida, setEstablecida] = useState(false)
  const token = useSearch({
    from: "/_auth/restore-password",
    select: (s) => s.token,
  })

  // El estado del enlace se resuelve antes de mostrar el formulario, para no
  // hacer escribir una contraseña que el submit va a rechazar igual.
  // Un solo widget para la pantalla: la consulta del estado consume el primer
  // token y el envío del formulario el siguiente (cada uno reinicia el widget).
  const captcha = useCaptcha()
  const { isChecking, isInvalid, isExpired, remainingLabel } = usePasswordResetLink(
    token,
    captcha,
  )

  const restorePasswordMutation = useRestorePassword({
    mutationConfig: {
      onSuccess: () => setEstablecida(true),
    },
  })

  const [listo, setListo] = useState(false)
  function handleSubmit(values: RestorePasswordFormValues) {
    if (!token || !captcha.ready) return
    restorePasswordMutation.mutate({
      token,
      password: values.password,
      captchaToken: captcha.consume(),
    })
  }

  return (
    <>
      {establecida ? (
        <ContrasenaEstablecida descripcion="Ya puede iniciar sesión." />
      ) : isInvalid || isExpired ? (
        <>
          <CardHeader className="text-center">
            <div className="relative mx-auto size-20">
              <div className="bg-red/10 flex size-20 items-center justify-center rounded-full">
                <LinkBreakIcon className="text-red size-9" aria-hidden="true" />
              </div>
              <WarningCircleIcon
                weight="fill"
                className="text-red bg-card absolute right-0 bottom-0 size-7 rounded-full"
                aria-hidden="true"
              />
            </div>
            <CardTitle>Este enlace ya no es válido</CardTitle>
            <CardDescription>Pida uno nuevo con ¿Olvidó su contraseña?</CardDescription>
          </CardHeader>
          <CardFooter className="flex flex-col gap-2">
            <Button
              render={<Link to={paths.auth.forgotPassword.path} />}
              nativeButton={false}
              color="primary"
              className="w-full"
            >
              ¿Olvidó su contraseña?
            </Button>
            <Button render={<Link to={paths.auth.login.path} />} nativeButton={false} variant="ghost" color="primary">
              Volver a iniciar sesión
            </Button>
          </CardFooter>
        </>
      ) : isChecking ? (
        <CardContent className="flex flex-col items-center gap-4 py-10">
          <Spinner className="size-6" />
          <Turnstile {...captcha.widget} action="restore-password" />
        </CardContent>
      ) : (
        <>
          <CardHeader className="text-center">
            <div className="bg-primary/10 mx-auto flex size-14 items-center justify-center rounded-full">
              <PasswordIcon className="text-primary size-7" aria-hidden="true" />
            </div>
            <CardTitle>Establecer contraseña</CardTitle>
            <CardDescription>
              Elija una contraseña fácil de recordar para usted, pero difícil de descubrir para otros.
              {remainingLabel !== null && (
                <>
                  <br />
                  Este enlace vence en{" "}
                  <span
                    className="font-semibold tabular-nums"
                    // Solo el tiempo se relee; sin esto un lector de
                    // pantalla anunciaría la frase entera cada segundo.
                    aria-live="polite"
                  >
                    {remainingLabel}
                  </span>
                </>
              )}
            </CardDescription>
          </CardHeader>

          <CardContent>
            {esAltaDemanda(restorePasswordMutation.error) && (
              <div className="mb-4">
                <HighDemandBanner />
              </div>
            )}
            <RestorePasswordForm
              id={RESTORE_PASSWORD_FORM_ID}
              onSubmit={handleSubmit}
              enlace={token ? { token, activacion: false } : undefined}
              onListoChange={setListo}
            />
            <Turnstile {...captcha.widget} action="restore-password" className="mt-4" />
          </CardContent>

          <CardFooter className="flex flex-col gap-2">
            <Button
              type="submit"
              color="primary"
              form={RESTORE_PASSWORD_FORM_ID}
              disabled={!listo || restorePasswordMutation.isPending || !captcha.ready}
              className="w-full"
            >
              Guardar contraseña
              {restorePasswordMutation.isPending ? (
                <Spinner data-icon="inline-end" />
              ) : (
                <ArrowRightIcon data-icon="inline-end" />
              )}
            </Button>

            {/* Mismo tratamiento que en "Olvidaste tu contraseña": es el mismo
                botón del mismo flujo, así que no puede cambiar de estilo según
                la pantalla. */}
            <Button
              render={<Link to={paths.auth.login.path} />}
              nativeButton={false}
              variant="ghost"
              color="primary"
            >
              <ArrowLeftIcon data-icon="inline-start" />
              Volver a iniciar sesión
            </Button>
            <p className="text-muted-foreground inline-flex items-start text-center text-xs">
              <ShieldIcon className="size-5 shrink-0" aria-hidden="true" />
              Su seguridad es importante. Nunca comparta su contraseña con nadie.
            </p>
          </CardFooter>
        </>
      )}
    </>
  )
}
