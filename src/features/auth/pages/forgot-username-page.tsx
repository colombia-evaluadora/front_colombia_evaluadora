import Axios from "axios"
import { Link } from "@tanstack/react-router"

import { Turnstile } from "@/components/captcha/turnstile"
import { HighDemandBanner } from "@/components/public/public-page"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  EnvelopeIcon,
  IdentificationCardIcon,
  ShieldIcon,
} from "@/components/ui/icons"
import { Spinner } from "@/components/ui/spinner"
import { paths } from "@/config/paths"
import { useCaptcha } from "@/hooks/use-captcha"

import { useForgotUsername } from "@/features/auth/api/mutations/forgot-username"
import type { ForgotUsernameFormValues } from "@/features/auth/api/schema"
import { ForgotUsernameForm } from "@/features/auth/components/forms/form-forgot-username"

const FORGOT_USERNAME_FORM_ID = "forgot-username-form"

/** El usuario llega al correo registrado; la pantalla responde igual exista o no la cuenta. */
export function ForgotUsernamePage() {
  const forgotUsernameMutation = useForgotUsername()
  const captcha = useCaptcha()
  const enviado = forgotUsernameMutation.isSuccess

  function handleSubmit(values: ForgotUsernameFormValues) {
    if (!captcha.ready) return
    forgotUsernameMutation.mutate({ documento: values.document.trim(), captchaToken: captcha.consume() })
  }

  return (
    <>
      <CardHeader className="text-center">
        <div className="bg-primary/10 mx-auto flex size-14 items-center justify-center rounded-full">
          <IdentificationCardIcon className="text-primary size-7" aria-hidden="true" />
        </div>
        <CardTitle>¿No recuerda su usuario?</CardTitle>
        <CardDescription>
          Escriba su número de documento y le enviaremos su usuario al correo registrado.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {enviado ? (
          <Alert>
            <EnvelopeIcon aria-hidden="true" />
            <AlertTitle>Revise su correo</AlertTitle>
            <AlertDescription>
              Si el número corresponde a una cuenta activa, enviamos el usuario al correo registrado.
              Revise también el correo no deseado. También puede ingresar con su número de documento.
            </AlertDescription>
          </Alert>
        ) : (
          <>
            {Axios.isAxiosError(forgotUsernameMutation.error) &&
              forgotUsernameMutation.error.response?.status === 429 && <HighDemandBanner />}
            <ForgotUsernameForm id={FORGOT_USERNAME_FORM_ID} onSubmit={handleSubmit} />
            <Turnstile {...captcha.widget} action="forgot-username" />
          </>
        )}
      </CardContent>

      <CardFooter className="flex flex-col gap-2">
        {!enviado && (
          <Button
            type="submit"
            color="primary"
            form={FORGOT_USERNAME_FORM_ID}
            disabled={forgotUsernameMutation.isPending || !captcha.ready}
            className="w-full"
          >
            Enviar usuario
            {forgotUsernameMutation.isPending ? (
              <Spinner data-icon="inline-end" />
            ) : (
              <ArrowRightIcon data-icon="inline-end" />
            )}
          </Button>
        )}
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
          Nunca comparta su contraseña con nadie.
        </p>
      </CardFooter>
    </>
  )
}
