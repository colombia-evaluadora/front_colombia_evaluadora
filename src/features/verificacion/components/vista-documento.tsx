import { useState, type ReactNode } from "react"
import { format } from "date-fns"

import { Turnstile } from "@/components/captcha/turnstile"
import { PublicBand } from "@/components/public/public-page"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import {
  ArrowLeftIcon,
  CheckCircleFillIcon,
  EyeIcon,
  FileTextIcon,
  MagnifyingGlassIcon,
  ShieldCheckIcon,
  WarningCircleIcon,
  XCircleIcon,
} from "@/components/ui/icons"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { useCaptcha } from "@/hooks/use-captcha"
import { cn } from "@/lib/utils"

import { ComprobarArchivo } from "@/features/verificacion/components/comprobar-archivo"
import type { DocumentoResultado, ResultadoContenido } from "@/features/verificacion/api/documento-verificacion"

interface VistaDocumentoProps {
  documento: DocumentoResultado
  onOtroCodigo: () => void
  /** Ver el contenido con el número de documento completo; tira si el servicio falla. */
  ver: (numero: string, captchaToken: string | null) => Promise<ResultadoContenido>
  /** Si la huella SHA-256 es la de un PDF entregado con el código. */
  comprobar: (archivo: File) => Promise<boolean>
  /** Vista previa con mocks: la copia de ejemplo, en vez de las páginas del servicio. */
  copiaDemo?: ReactNode
}

/** Resultado de la verificación (U.4.RES.1 a U.4.RES.5) y sus dos comprobaciones (U.4.CNT). */
export function VistaDocumento({ documento, onOtroCodigo, ver, comprobar, copiaDemo }: VistaDocumentoProps) {
  const [vista, setVista] = useState<"resultado" | "contenido" | "archivo" | "copia">("resultado")
  const [paginas, setPaginas] = useState<string[]>([])

  function ir(v: typeof vista) {
    setVista(v)
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  return (
    <PublicBand
      icon={ShieldCheckIcon}
      title="Verificar un documento"
      subtitle="Resultado de la verificación."
      breadcrumb={["Verificar un documento"]}
      width={vista === "copia" ? "xl" : "md"}
      backToHome
    >
      <div className="flex flex-col gap-5">
        <div className="-mx-6 -mt-6 flex flex-wrap items-center justify-between gap-2 border-b px-6 py-3">
          <p className="text-muted-foreground text-sm">
            Código <span className="text-foreground font-mono font-semibold break-all">{documento.codigo}</span>
          </p>
          {vista === "resultado" ? (
            <Button variant="outline" color="neutral" onClick={onOtroCodigo}>
              <MagnifyingGlassIcon data-icon="inline-start" />
              Verificar otro código
            </Button>
          ) : (
            <Button variant="outline" color="neutral" onClick={() => ir("resultado")}>
              <ArrowLeftIcon data-icon="inline-start" />
              Volver al resultado
            </Button>
          )}
        </div>

        {vista === "resultado" && (
          <>
            <EstadoDocumento documento={documento} />
            <DetalleDocumento detalle={documento.detalle} />
            <div className="grid gap-4 sm:grid-cols-2">
              {documento.conArchivo && (
                <div className="flex flex-col gap-2">
                  <p className="text-sm font-semibold">¿Tiene el PDF?</p>
                  <Button variant="outline" color="neutral" className="w-full" onClick={() => ir("archivo")}>
                    <FileTextIcon data-icon="inline-start" />
                    Comprobar el archivo
                  </Button>
                </div>
              )}
              {documento.conContenido && (
                <div className="flex flex-col gap-2">
                  <p className="text-sm font-semibold">¿Tiene el documento impreso?</p>
                  <Button variant="outline" color="neutral" className="w-full" onClick={() => ir("contenido")}>
                    <EyeIcon data-icon="inline-start" />
                    Ver el contenido
                  </Button>
                </div>
              )}
            </div>
          </>
        )}
        {vista === "archivo" && <ComprobarArchivo comprobar={comprobar} />}
        {vista === "contenido" && (
          <VerContenido
            bloqueadoInicial={documento.bloqueadoHasta}
            ver={ver}
            onAutorizado={(p) => {
              setPaginas(p)
              ir("copia")
            }}
          />
        )}
        {vista === "copia" && (copiaDemo ?? <Copia documento={documento} paginas={paginas} />)}
      </div>
    </PublicBand>
  )
}

const PLATAFORMA = "Lo emitió la plataforma Colombia Evaluadora"

function EstadoDocumento({ documento }: { documento: DocumentoResultado }) {
  const ui = {
    VIGENTE: {
      tono: "green",
      Icono: CheckCircleFillIcon,
      titulo: documento.carne ? "Carné vigente" : "Documento auténtico",
      etiqueta: "Vigente",
      texto: documento.carne
        ? `${PLATAFORMA} y el estudiante tiene matrícula vigente en el establecimiento.`
        : `${PLATAFORMA} y es la versión vigente.`,
    },
    SIN_MATRICULA: {
      tono: "yellow",
      Icono: WarningCircleIcon,
      titulo: "El estudiante ya no tiene matrícula vigente",
      etiqueta: "Sin matrícula",
      texto: `${PLATAFORMA}, pero hoy el estudiante no tiene matrícula vigente en el establecimiento.`,
    },
    ACTUALIZADO: {
      tono: "yellow",
      Icono: WarningCircleIcon,
      titulo: "Documento auténtico, con datos que cambiaron",
      etiqueta: "Actualizado",
      texto: `${PLATAFORMA}, pero la información cambió después de generarlo. Pida el documento actualizado al establecimiento.`,
    },
    REEMPLAZADO: {
      tono: "yellow",
      Icono: WarningCircleIcon,
      titulo: "Documento reemplazado",
      etiqueta: "Reemplazado",
      texto: `Existe una versión más reciente${documento.reemplazadoEl ? `, generada el ${documento.reemplazadoEl}` : ""}. Pida el documento actualizado al establecimiento.`,
    },
    ANULADO: {
      tono: "red",
      Icono: XCircleIcon,
      titulo: "Documento anulado",
      etiqueta: "Anulado",
      texto: "Este documento ya no es válido. Pida al establecimiento un documento vigente.",
    },
  }[documento.estado]
  const { Icono } = ui

  return (
    <section
      role="status"
      className={cn(
        "flex gap-3 rounded-lg border p-4",
        ui.tono === "green" && "border-green-stroke bg-green-22",
        ui.tono === "yellow" && "border-yellow-stroke bg-yellow-22",
        ui.tono === "red" && "border-red-stroke bg-red-22",
      )}
    >
      <Icono
        aria-hidden
        className={cn(
          "mt-0.5 size-6 shrink-0",
          ui.tono === "green" && "text-green",
          ui.tono === "yellow" && "text-yellow",
          ui.tono === "red" && "text-red",
        )}
      />
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-base font-semibold">{ui.titulo}</h2>
          <Badge variant="soft" color={ui.tono === "green" ? "success" : ui.tono === "yellow" ? "warning" : "destructive"}>
            {ui.etiqueta}
          </Badge>
        </div>
        <p className="text-sm">{ui.texto}</p>
      </div>
    </section>
  )
}

function DetalleDocumento({ detalle }: { detalle: DocumentoResultado["detalle"] }) {
  return (
    <dl className="overflow-hidden rounded-lg border text-sm">
      {detalle.map((d) => (
        <div key={d.etiqueta} className="grid grid-cols-[minmax(0,14rem)_1fr] border-b last:border-b-0">
          <dt className="bg-muted/40 text-muted-foreground border-r px-4 py-3">{d.etiqueta}</dt>
          <dd className="px-4 py-3">{d.valor}</dd>
        </div>
      ))}
    </dl>
  )
}

const intentosQuedan = (n: number) =>
  `El número no corresponde. ${n === 1 ? "Queda 1 intento" : `Quedan ${n} intentos`}.`

/** U.4.CNT.1 y U.4.CNT.3: el número completo del estudiante; al quinto intento errado, 24 horas bloqueado. */
function VerContenido({
  bloqueadoInicial,
  ver,
  onAutorizado,
}: {
  bloqueadoInicial: string | null
  ver: VistaDocumentoProps["ver"]
  onAutorizado: (paginas: string[]) => void
}) {
  const [numero, setNumero] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [bloqueadoHasta, setBloqueadoHasta] = useState(bloqueadoInicial)
  const [consultando, setConsultando] = useState(false)
  const captcha = useCaptcha()
  const bloqueado = bloqueadoHasta != null

  function enviar(e: React.FormEvent) {
    e.preventDefault()
    if (bloqueado || consultando || !captcha.ready) return
    if (!numero) {
      setError("Escriba el número de documento.")
      return
    }
    setConsultando(true)
    setError(null)
    ver(numero, captcha.consume())
      .then((r) => {
        if (r.autorizado) {
          onAutorizado(r.paginas)
          return
        }
        setNumero("")
        if (r.bloqueadoHasta) setBloqueadoHasta(r.bloqueadoHasta)
        else setError(intentosQuedan(r.intentosRestantes))
      })
      .catch((err: unknown) =>
        setError(err instanceof Error ? err.message : "No fue posible consultar. Intente de nuevo."),
      )
      .finally(() => setConsultando(false))
  }

  return (
    <form noValidate onSubmit={enviar} className="flex flex-col gap-5">
      <h2 className="text-base font-semibold">Ver el contenido</h2>

      {bloqueadoHasta && (
        <Alert variant="destructive">
          <XCircleIcon />
          <AlertTitle>Ver el contenido está bloqueado para este código durante 24 horas</AlertTitle>
          <AlertDescription>
            Se superaron los 5 intentos con un número de documento errado. Vuelva a intentarlo después del{" "}
            {format(new Date(bloqueadoHasta), "dd/MM/yyyy 'a las' HH:mm")}.
          </AlertDescription>
        </Alert>
      )}

      <Field variant="outlined" data-invalid={Boolean(error) || undefined}>
        <FieldLabel htmlFor="documento-completo">
          Número de documento completo del estudiante <span data-required-mark="">*</span>
        </FieldLabel>
        <Input placeholder="Agregar"
          id="documento-completo"
          kind="documento-alfanumerico"
          maxLength={20}
          autoComplete="off"
          value={numero}
          disabled={bloqueado || consultando}
          aria-invalid={Boolean(error)}
          onChange={(e) => {
            setNumero(e.target.value)
            setError(null)
          }}
        />
        {error ? (
          <FieldDescription role="alert" className="text-red">
            {error}
          </FieldDescription>
        ) : (
          !bloqueado && <FieldDescription>Sin puntos ni espacios. Tiene 5 intentos.</FieldDescription>
        )}
      </Field>
      {!bloqueado && <Turnstile {...captcha.widget} action="documento-contenido" className="items-start" />}
      <div className="flex justify-end">
        <Button type="submit" disabled={bloqueado || consultando || !captcha.ready}>
          {consultando ? <Spinner data-icon="inline-start" /> : <EyeIcon data-icon="inline-start" />}
          Ver contenido
        </Button>
      </div>
    </form>
  )
}

function resumenCopia({ detalle }: DocumentoResultado) {
  const dato = (etiqueta: string) => detalle.find((d) => d.etiqueta === etiqueta)?.valor
  const titular = (dato("Titular") ?? dato("Estudiante"))?.replace(/ \(.*\)$/, "")
  const generado = dato("Generado")?.split(" ")[0]
  return [dato("Documento"), titular, generado && `emitido el ${generado}`].filter(Boolean).join(" · ")
}

/** U.4.CNT.2 y U.4.CNT.4: la copia emitida en pantalla, sin descargar ni imprimir. */
function Copia({ documento, paginas }: { documento: DocumentoResultado; paginas: string[] }) {
  return (
    <div className="flex flex-col gap-4">
      {documento.estado === "REEMPLAZADO" && (
        <Alert variant="warning">
          <WarningCircleIcon />
          <AlertTitle>Existe una versión más reciente</AlertTitle>
          <AlertDescription>
            Este documento se reemplazó por uno generado{documento.reemplazadoEl ? ` el ${documento.reemplazadoEl}` : " después"}. Pida
            el documento actualizado al establecimiento.
          </AlertDescription>
        </Alert>
      )}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Badge variant="soft" color={documento.estado === "REEMPLAZADO" ? "warning" : "success"}>
          {documento.estado === "REEMPLAZADO" ? "Copia reemplazada" : "Copia verificada"} · solo lectura
        </Badge>
        <p className="text-muted-foreground text-sm">{resumenCopia(documento)}</p>
      </div>
      <div className="flex flex-col gap-4 print:hidden">
        {paginas.map((p, i) => (
          <img
            key={p.slice(-48)}
            src={`data:image/png;base64,${p}`}
            alt={`Página ${i + 1} de ${paginas.length} del documento`}
            draggable={false}
            onContextMenu={(e) => e.preventDefault()}
            className="w-full border"
          />
        ))}
      </div>
    </div>
  )
}
