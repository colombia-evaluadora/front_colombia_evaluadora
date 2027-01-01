import { useEffect, useState } from "react"
import { Link } from "@tanstack/react-router"

import { Turnstile } from "@/components/captcha/turnstile"
import { HighDemandBanner } from "@/components/public/public-page"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { EnvelopeIcon, InfoIcon, MagnifyingGlassIcon, WarningIcon } from "@/components/ui/icons"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { env } from "@/config/env"
import { useCaptcha } from "@/hooks/use-captcha"
import { paths } from "@/config/paths"
import { MENSAJE_ALTA_DEMANDA } from "@/lib/alta-demanda"
import { getErrorMessage } from "@/lib/api-client"
import { toDigitsOnly } from "@/lib/text-input"

import { SEGUNDOS_REENVIO } from "@/features/publico/inscribir/datos-demo"
import {
  consultarInscripcion,
  pedirCodigoConsulta,
  type CredencialesConsulta,
} from "@/features/publico/consultar/api/consulta-publica"
import { EJEMPLOS_DEMO, type InscripcionConsulta } from "@/features/publico/consultar/datos-demo"

/**
 * U.3 paso 1: número de inscripción + documento del aspirante + código que llega al
 * correo del acudiente (sso V426, `/eval-col/public/service`). No revela si la
 * inscripción existe (Regla 31): el código "se envía" siempre y el error es el mismo.
 */
export function FormularioConsulta({
  onEncontrada,
}: {
  onEncontrada: (i: InscripcionConsulta, credenciales: CredencialesConsulta) => void
}) {
  const [numero, setNumero] = useState("")
  const [documento, setDocumento] = useState("")
  const [codigo, setCodigo] = useState("")
  const captcha = useCaptcha()
  const [enviado, setEnviado] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [consultando, setConsultando] = useState(false)
  const [espera, setEspera] = useState(0)
  const [intentado, setIntentado] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (espera <= 0) return
    const t = window.setTimeout(() => setEspera((s) => s - 1), 1000)
    return () => window.clearTimeout(t)
  }, [espera])

  const puedeEnviar = Boolean(numero && documento.length >= 3) && espera === 0 && !enviando && captcha.ready
  const reloj = `${Math.floor(espera / 60)}:${String(espera % 60).padStart(2, "0")}`

  async function enviarCodigo() {
    setError(null)
    setEnviando(true)
    try {
      await pedirCodigoConsulta(numero, documento, captcha.consume())
      setEnviado(true)
      // Un código por minuto (sso): el botón espera lo mismo que en Inscribir.
      setEspera(SEGUNDOS_REENVIO)
    } catch (e) {
      setError(getErrorMessage(e))
    } finally {
      setEnviando(false)
    }
  }

  async function consultar(e: React.FormEvent) {
    e.preventDefault()
    setIntentado(true)
    setError(null)
    if (!numero || !documento || codigo.length !== 6) return
    const credenciales = { numero, documento, codigo }
    setConsultando(true)
    try {
      const r = await consultarInscripcion(credenciales)
      if (!r.encontrada) {
        setError(r.mensaje)
        return
      }
      onEncontrada(r.inscripcion, credenciales)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setConsultando(false)
    }
  }

  const invalido = (v: unknown) => intentado && !v

  return (
    <form noValidate onSubmit={(e) => void consultar(e)} className="flex flex-col gap-5">
      {env.ENABLE_API_MOCKING && (
        <Alert variant="info">
          <InfoIcon />
          <AlertDescription>
            Vista previa con datos de ejemplo (cualquier código de 6 dígitos):{" "}
            {EJEMPLOS_DEMO.map((d) => `${d.numero} / ${d.documento}`).join(" · ")}.
          </AlertDescription>
        </Alert>
      )}

      {error === MENSAJE_ALTA_DEMANDA && <HighDemandBanner />}
      {error && error !== MENSAJE_ALTA_DEMANDA && (
        <Alert variant="destructive">
          <WarningIcon />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Field variant="outlined" data-invalid={invalido(numero) || undefined}>
        <FieldLabel htmlFor="consulta-numero">
          Número de inscripción <span data-required-mark="">*</span>
        </FieldLabel>
        <Input
          id="consulta-numero"
          inputMode="numeric"
          autoComplete="off"
          placeholder="Agregar"
          value={numero}
          aria-invalid={invalido(numero)}
          onChange={(e) => setNumero(toDigitsOnly(e.target.value, 10))}
        />
      </Field>

      <Field variant="outlined" data-invalid={invalido(documento) || undefined}>
        <FieldLabel htmlFor="consulta-documento">
          Documento del aspirante <span data-required-mark="">*</span>
        </FieldLabel>
        <Input
          id="consulta-documento"
          autoComplete="off"
          placeholder="Agregar"
          value={documento}
          aria-invalid={invalido(documento)}
          onChange={(e) => setDocumento(e.target.value.replace(/[^A-Za-z0-9]/g, "").slice(0, 20))}
        />
      </Field>

      <div className="flex flex-col gap-1.5">
        <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-start">
          <Field variant="outlined" className="flex-1" data-invalid={(intentado && codigo.length !== 6) || undefined}>
            <FieldLabel htmlFor="consulta-codigo">
              Código de verificación <span data-required-mark="">*</span>
            </FieldLabel>
            <Input
              id="consulta-codigo"
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="Digite el código"
              value={codigo}
              aria-invalid={intentado && codigo.length !== 6}
              onChange={(e) => setCodigo(toDigitsOnly(e.target.value, 6))}
            />
          </Field>
          <Button
            type="button"
            variant="outline"
            color="neutral"
            className="self-start sm:mt-2"
            disabled={!puedeEnviar}
            onClick={() => void enviarCodigo()}
          >
            {enviando ? <Spinner data-icon="inline-start" /> : <EnvelopeIcon data-icon="inline-start" />}
            {espera > 0 ? `Reenviar (${reloj})` : enviado ? "Reenviar código" : "Enviar código"}
          </Button>
        </div>
        <FieldDescription className={intentado && codigo.length !== 6 ? "text-red" : undefined}>
          {intentado && codigo.length !== 6
            ? "Digite los 6 dígitos del código."
            : enviado
              ? "Si los datos coinciden, lo enviamos al correo del acudiente. Vence en 15 minutos."
              : "Si los datos coinciden, enviaremos el código al correo registrado."}
        </FieldDescription>
      </div>

      <div className="flex flex-col gap-1.5">
        <Turnstile {...captcha.widget} action="consultar-inscripcion" className="items-start" />
      </div>

      <Button type="submit" className="w-full" disabled={consultando}>
        {consultando ? <Spinner data-icon="inline-start" /> : <MagnifyingGlassIcon data-icon="inline-start" />}
        Consultar
      </Button>

      <div className="text-muted-foreground flex flex-wrap items-center justify-between gap-2 text-xs">
        <span>Los campos marcados con * son obligatorios</span>
        <span>
          ¿Ya tiene cuenta?{" "}
          <Link to={paths.auth.login.getHref()} className="text-primary font-medium hover:underline">
            Iniciar sesión
          </Link>
        </span>
      </div>
    </form>
  )
}
