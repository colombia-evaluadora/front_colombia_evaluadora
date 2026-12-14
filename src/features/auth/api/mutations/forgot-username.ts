import { useMutation } from "@tanstack/react-query"

import { env } from "@/config/env"
import { api } from "@/lib/api-client"
import { captchaHeaders } from "@/lib/captcha"
import type { MutationConfig } from "@/lib/react-query"

/** Pide que el usuario llegue al correo registrado. El backend responde igual exista o no la cuenta. */
function forgotUsername({
  documento,
  captchaToken,
}: {
  documento: string
  /** Token de Turnstile (`useCaptcha().consume()`), un solo uso. */
  captchaToken: string | null
}): Promise<void> {
  return api.get("/sso-admin/forgotUsername", {
    params: { documento, app: env.NAME },
    headers: captchaHeaders(captchaToken),
  })
}

interface UseForgotUsernameOptions {
  mutationConfig?: MutationConfig<typeof forgotUsername>
}

export function useForgotUsername({ mutationConfig }: UseForgotUsernameOptions = {}) {
  return useMutation({
    mutationFn: forgotUsername,
    ...mutationConfig,
  })
}
