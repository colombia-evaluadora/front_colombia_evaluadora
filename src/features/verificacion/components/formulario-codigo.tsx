import { useState } from "react"

import { Turnstile } from "@/components/captcha/turnstile"
import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { MagnifyingGlassIcon } from "@/components/ui/icons"
import { Input } from "@/components/ui/input"
import { useCaptcha } from "@/hooks/use-captcha"

/** Escribir el código de verificación (U.4.COD.1 y, tras un código que no existe, U.4.RES.4). */
export function FormularioCodigo({
  inicial = "",
  onVerificar,
}: {
  inicial?: string
  onVerificar: (codigo: string) => void
}) {
  const [codigo, setCodigo] = useState(inicial)
  const [intentado, setIntentado] = useState(false)
  const captcha = useCaptcha()
  const limpio = codigo.trim()
  const vacio = intentado && !limpio

  function enviar(e: React.FormEvent) {
    e.preventDefault()
    setIntentado(true)
    if (!limpio || !captcha.ready) return
    captcha.consume()
    onVerificar(limpio)
  }

  return (
    <form noValidate className="flex flex-col gap-5" onSubmit={enviar}>
      <Field variant="outlined" data-invalid={vacio || undefined}>
        <FieldLabel htmlFor="codigo-verificacion">
          Código de verificación{" "}
          <span aria-hidden="true" data-required-mark="">
            *
          </span>
        </FieldLabel>
        <Input
          id="codigo-verificacion"
          required
          aria-invalid={vacio}
          value={codigo}
          onChange={(e) => setCodigo(e.target.value)}
          placeholder="K7QM-4XPA-9TRB"
          autoComplete="off"
          spellCheck={false}
          className="font-mono tracking-wider"
        />
        {vacio && <FieldDescription className="text-red">Escriba el código de verificación.</FieldDescription>}
      </Field>
      <Turnstile {...captcha.widget} action="verificar-documento" className="items-start" />
      <Button type="submit" className="w-full" disabled={!captcha.ready}>
        <MagnifyingGlassIcon data-icon="inline-start" />
        Verificar
      </Button>
    </form>
  )
}
