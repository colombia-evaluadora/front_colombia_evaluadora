import { useEffect, useState } from "react"
import { format, parseISO } from "date-fns"
import { es } from "date-fns/locale"

import { Link, Navigate } from "@tanstack/react-router"

import { HighDemandBanner, PublicBand } from "@/components/public/public-page"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { Turnstile } from "@/components/captcha/turnstile"
import { useCaptcha } from "@/hooks/use-captcha"
import {
  ArrowCounterClockwiseIcon,
  CheckCircleIcon,
  EyeIcon,
  FileDownloadOutlinedIcon,
  MagnifyingGlassIcon,
  ShieldCheckIcon,
  WarningIcon,
  XCircleIcon,
} from "@/components/ui/icons"
import { paths } from "@/config/paths"
import { esAltaDemanda } from "@/lib/alta-demanda"
import { toDigitsOnly } from "@/lib/text-input"
import { cn } from "@/lib/utils"
import { verificarBoletinRoute } from "@/router"
import {
  isOfflineVerificationError,
  pdfErrorMessage,
  useBoletinPdf,
  useBoletinVerificacion,
  type BoletinVerificacion,
} from "@/features/verificacion/api/boletin-verificacion"
import { useDocumentoVerificacion } from "@/features/verificacion/api/documento-verificacion"

const fecha = (iso: string | null) => {
  if (!iso) return "—"
  try {
    return format(parseISO(iso), "d 'de' MMMM 'de' yyyy, h:mm a", { locale: es })
  } catch {
    return iso
  }
}

function StatusCard({ data }: { data: BoletinVerificacion }) {
  const config = {
    VIGENTE: {
      tone: "green",
      Icon: CheckCircleIcon,
      title: "Boletín auténtico y vigente",
      text: `Emitido el ${fecha(data.emitidoEn)}, sin cambios desde entonces.`,
    },
    ACTUALIZADO: {
      tone: "yellow",
      Icon: WarningIcon,
      title: "Boletín auténtico, pero actualizado",
      text: `Emitido el ${fecha(data.emitidoEn)}; la información cambió el ${fecha(data.actualizadoEn)}. Abajo puedes ver la versión vigente.`,
    },
    REEMPLAZADO: {
      tone: "yellow",
      Icon: WarningIcon,
      title: "Este boletín fue reemplazado por una versión posterior",
      text: "Abajo puedes ver la versión vigente.",
    },
    NO_VALIDO: {
      tone: "red",
      Icon: XCircleIcon,
      title: "Código no válido",
      text: "No encontramos un boletín con este código. Verifica que el código esté completo o contacta a la institución.",
    },
  }[data.estado]
  const { Icon } = config
  return (
    <section
      role="status"
      className={cn(
        "flex gap-3 rounded-lg border p-4 sm:p-5",
        config.tone === "green" && "border-green-stroke bg-green-22",
        config.tone === "yellow" && "border-yellow-stroke bg-yellow-22",
        config.tone === "red" && "border-red-stroke bg-red-22",
      )}
    >
      <Icon
        aria-hidden
        className={cn(
          "mt-0.5 size-7 shrink-0",
          config.tone === "green" && "text-green",
          config.tone === "yellow" && "text-yellow",
          config.tone === "red" && "text-red",
        )}
      />
      <div className="space-y-1">
        <h2 className="text-lg leading-snug font-semibold">{config.title}</h2>
        <p className="text-sm text-muted-foreground">{config.text}</p>
      </div>
    </section>
  )
}

function Detalles({ data }: { data: BoletinVerificacion }) {
  const items: [string, string | null][] = [
    ["Institución", data.institucion],
    ["Sede", data.sede],
    ["Periodo", data.periodo],
    ["Fecha de emisión", data.emitidoEn ? fecha(data.emitidoEn) : null],
  ]
  const visibles = items.filter(([, v]) => v)
  if (visibles.length === 0) return null
  return (
    <section className="rounded-lg border p-4 sm:p-5">
      <h2 className="mb-3 text-base font-semibold">Datos del boletín</h2>
      <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
        {visibles.map(([k, v]) => (
          <div key={k} className="min-w-0">
            <dt className="text-xs text-muted-foreground">{k}</dt>
            <dd className="text-sm font-medium break-words">{v}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

/**
 * Segundo factor: los últimos 4 dígitos del documento del estudiante. Viven
 * solo en el estado local del input (ni URL ni storage) y se limpian al
 * obtener el PDF.
 */
function PdfVigente({ codigo }: { codigo: string }) {
  const [digitos, setDigitos] = useState("")
  const pdf = useBoletinPdf()
  // Captcha (Turnstile) del PDF: reporting-service lo exige antes de comparar
  // los dígitos, para frenar el barrido automatizado del segundo factor.
  const captcha = useCaptcha()
  const [url, setUrl] = useState<string | null>(null)

  useEffect(() => {
    if (!pdf.data) return
    const u = URL.createObjectURL(pdf.data)
    setUrl(u)
    return () => URL.revokeObjectURL(u)
  }, [pdf.data])

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (digitos.length !== 4 || pdf.isPending || !captcha.ready) return
    pdf.mutate(
      { codigo, ultimos4: digitos, captchaToken: captcha.consume() },
      { onSuccess: () => setDigitos("") },
    )
  }

  return (
    <section className="space-y-3 rounded-lg border p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold">Versión vigente</h2>
        {url && (
          <Button nativeButton={false} render={<a href={url} download={`boletin-${codigo}.pdf`} />}>
            <FileDownloadOutlinedIcon data-icon="inline-start" />
            Descargar PDF
          </Button>
        )}
      </div>

      {!url && (
        <form onSubmit={onSubmit} className="space-y-3" noValidate>
          <p className="text-sm">Para ver el boletín, escribe los últimos 4 dígitos del documento del estudiante.</p>
          <div className="flex items-start gap-2">
            <Field variant="outlined" className="w-40">
              <FieldLabel htmlFor="ultimos4">Últimos 4 dígitos*</FieldLabel>
              <Input
                id="ultimos4"
                inputMode="numeric"
                autoComplete="off"
                placeholder="0000"
                maxLength={4}
                value={digitos}
                onChange={(e) => setDigitos(toDigitsOnly(e.target.value, 4))}
                aria-invalid={pdf.isError || undefined}
                aria-describedby={pdf.isError ? "ultimos4-error" : undefined}
                className="text-center tracking-[0.4em]"
              />
            </Field>
            <Button type="submit" disabled={digitos.length !== 4 || pdf.isPending || !captcha.ready}>
              {pdf.isPending ? <Spinner data-icon="inline-start" /> : <EyeIcon data-icon="inline-start" />}
              Ver boletín
            </Button>
          </div>
          <Turnstile {...captcha.widget} action="boletin-pdf" className="items-start" />
          {pdf.isError && (
            <p id="ultimos4-error" role="alert" className="text-sm text-red">
              {pdfErrorMessage(pdf.error)}
            </p>
          )}
        </form>
      )}

      {url && (
        <object
          data={url}
          type="application/pdf"
          aria-label="Boletín en PDF"
          className="h-[70vh] min-h-96 w-full rounded-md border"
        >
          <p className="p-4 text-sm text-muted-foreground">
            Tu navegador no puede mostrar el PDF aquí. Usa “Descargar PDF”.
          </p>
        </object>
      )}
    </section>
  )
}

export function VerificarBoletinPage() {
  const { codigo } = verificarBoletinRoute.useParams()
  const query = useBoletinVerificacion(codigo)
  const documento = useDocumentoVerificacion(codigo)

  if (documento.data?.tipo === "DOCUMENTO")
    return <Navigate to={paths.verificarDocumento.getHref(codigo)} replace />

  return (
    // Mismo marco que el resto del sitio público: franja con título y tarjeta central.
    <PublicBand
      icon={ShieldCheckIcon}
      title="Verificación de boletín"
      subtitle={`Código ${codigo}`}
      breadcrumb={["Verificar un documento", "Boletín"]}
      width="lg"
      backToHome
      actions={
        <Button variant="outline" color="neutral" nativeButton={false} render={<Link to={paths.publico.verificar.getHref()} />}>
          <MagnifyingGlassIcon data-icon="inline-start" />
          Verificar otro código
        </Button>
      }
    >
      <div className="flex flex-col gap-4">
        {query.isPending && (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
            <Spinner /> Verificando boletín…
          </div>
        )}
        {esAltaDemanda(query.error) && <HighDemandBanner />}
        {query.isError && !esAltaDemanda(query.error) && (
          <div className="flex flex-col items-center gap-3 py-6 text-center">
            <p className="text-sm">
              {isOfflineVerificationError(query.error)
                ? "No pudimos verificar el boletín porque no hay conexión. Intenta de nuevo cuando tengas internet."
                : "No pudimos verificar el boletín en este momento. Intenta de nuevo en unos minutos."}
            </p>
            <Button variant="outline" color="neutral" onClick={() => query.refetch()}>
              <ArrowCounterClockwiseIcon data-icon="inline-start" />
              Reintentar
            </Button>
          </div>
        )}
        {query.data && (
          <>
            <StatusCard data={query.data} />
            {query.data.estado !== "NO_VALIDO" && (
              <>
                <Detalles data={query.data} />
                <PdfVigente codigo={codigo} />
              </>
            )}
          </>
        )}
      </div>
    </PublicBand>
  )
}
