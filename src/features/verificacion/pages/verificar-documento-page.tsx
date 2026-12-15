import { Link, Navigate, useNavigate } from "@tanstack/react-router"
import { format, parseISO } from "date-fns"
import { es } from "date-fns/locale"

import { PublicBand } from "@/components/public/public-page"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ArrowCounterClockwiseIcon, CheckCircleIcon, MagnifyingGlassIcon, ShieldCheckIcon, WarningIcon, XCircleIcon } from "@/components/ui/icons"
import { Spinner } from "@/components/ui/spinner"
import { paths } from "@/config/paths"
import { cn } from "@/lib/utils"
import { verificarDocumentoRoute } from "@/router"
import { isOfflineVerificationError } from "@/features/verificacion/api/boletin-verificacion"
import { FormularioCodigo } from "@/features/verificacion/components/formulario-codigo"
import {
  NOMBRE_DOCUMENTO_GE,
  useDocumentoVerificacion,
  type CarneVerificacion,
  type DocumentoGeVerificacion,
} from "@/features/verificacion/api/documento-verificacion"

const fecha = (iso: string | null) => {
  if (!iso) return "—"
  try {
    return format(parseISO(iso), "d 'de' MMMM 'de' yyyy", { locale: es })
  } catch {
    return iso
  }
}

type Tono = "green" | "yellow" | "red"

function Resultado({ tono, titulo, texto }: { tono: Tono; titulo: string; texto: string }) {
  const Icon = tono === "green" ? CheckCircleIcon : tono === "yellow" ? WarningIcon : XCircleIcon
  return (
    <section
      role="status"
      className={cn(
        "flex gap-3 rounded-xl border p-4 sm:p-5",
        tono === "green" && "border-green-stroke bg-green-22",
        tono === "yellow" && "border-yellow-stroke bg-yellow-22",
        tono === "red" && "border-red-stroke bg-red-22",
      )}
    >
      <Icon
        aria-hidden
        className={cn(
          "mt-0.5 size-7 shrink-0",
          tono === "green" && "text-green",
          tono === "yellow" && "text-yellow",
          tono === "red" && "text-red",
        )}
      />
      <div className="space-y-1">
        <h2 className="text-base font-semibold">{titulo}</h2>
        <p className="text-sm">{texto}</p>
      </div>
    </section>
  )
}

/** U.4.RES.4: sin datos y con el campo para volver a escribir el código. */
function NoEncontrado({ codigo }: { codigo: string }) {
  const navigate = useNavigate()
  return (
    <>
      <Resultado
        tono="red"
        titulo="Documento no encontrado"
        texto={`No hay ningún documento con el código ${codigo}. Revise que lo haya escrito bien.`}
      />
      <FormularioCodigo onVerificar={(nuevo) => navigate({ to: paths.verificarDocumento.getHref(nuevo) })} />
    </>
  )
}

/** Resultado del carné (Cobertura Educativa, Sección 2.18): el documento y si la matrícula sigue Cursando. */
function Carne({ c }: { c: CarneVerificacion }) {
  const resultado =
    c.estado === "VIGENTE"
      ? { tono: "green" as const, titulo: "Documento auténtico", texto: `Carné estudiantil emitido el ${fecha(c.emitidoEn)}.` }
      : c.estado === "REEMPLAZADO"
        ? {
            tono: "yellow" as const,
            titulo: "Reemplazado",
            texto: `Este carné es auténtico, pero se generó uno más reciente${c.reemplazadoEn ? ` el ${fecha(c.reemplazadoEn)}` : ""}.`,
          }
        : { tono: "red" as const, titulo: "Documento anulado", texto: "La matrícula de este carné fue anulada: este documento ya no es válido." }

  const filas: [string, string][] = [
    ["Tipo de documento", "Carné estudiantil"],
    ["Establecimiento", [c.institucion, c.dane ? `DANE ${c.dane}` : null].filter(Boolean).join(" · ") || "—"],
    ["Titular", [c.titular, c.documentoUltimos4 ? `documento terminado en ${c.documentoUltimos4}` : null].filter(Boolean).join(" · ") || "—"],
    ["Grado y grupo", c.gradoGrupo ?? "—"],
    ["Sede y jornada", [c.sede, c.jornada].filter(Boolean).join(" · ") || "—"],
    ["Vigencia", c.vigencia ? `Hasta el ${fecha(c.vigencia)}` : c.anio ?? "—"],
  ]
  return (
    <>
      <Resultado {...resultado} />
      {c.estado !== "ANULADO" ? (
        <Resultado
          tono={c.matriculaVigente ? "green" : "yellow"}
          titulo={c.matriculaVigente ? "Carné vigente" : "El estudiante ya no tiene matrícula vigente"}
          texto={
            c.matriculaVigente
              ? "El estudiante sigue con matrícula Cursando en el establecimiento."
              : "A la fecha de esta consulta, el estudiante no tiene matrícula Cursando en el establecimiento."
          }
        />
      ) : null}
      <dl className="grid overflow-hidden rounded-xl border bg-card text-sm sm:grid-cols-[auto_1fr]">
        {filas.map(([t, v]) => (
          <div key={t} className="contents">
            <dt className="border-b bg-muted/40 px-4 py-2.5 text-muted-foreground">{t}</dt>
            <dd className="border-b px-4 py-2.5">{v}</dd>
          </div>
        ))}
      </dl>
    </>
  )
}

/** Certificados, constancias, diplomas, actas y folios: mismo resultado y tabla que el carné. */
function DocumentoGe({ d }: { d: DocumentoGeVerificacion }) {
  if (d.estado === "NO_VALIDO") return null
  const nombre = NOMBRE_DOCUMENTO_GE[d.tipo]
  const resultado = {
    VIGENTE: { tono: "green" as const, titulo: "Documento auténtico", texto: `${nombre} emitido el ${fecha(d.emitidoEn)}.` },
    ACTUALIZADO: {
      tono: "yellow" as const,
      titulo: "Actualizado",
      texto: `Este documento es auténtico, pero los datos del titular cambiaron después de emitirlo el ${fecha(d.emitidoEn)}.`,
    },
    REEMPLAZADO: {
      tono: "yellow" as const,
      titulo: "Reemplazado",
      texto: `Este documento es auténtico, pero se generó uno más reciente${d.reemplazadoEn ? ` el ${fecha(d.reemplazadoEn)}` : ""}.`,
    },
    ANULADO: { tono: "red" as const, titulo: "Documento anulado", texto: "Este documento ya no es válido." },
  }[d.estado]
  const color = resultado.tono === "green" ? "success" : resultado.tono === "yellow" ? "warning" : "destructive"
  const filas: [string, React.ReactNode][] = [
    ["Tipo de documento", nombre],
    [
      "Estado",
      <Badge key="e" variant="soft" color={color}>
        {resultado.titulo}
      </Badge>,
    ],
    ["Establecimiento", [d.institucion, d.dane ? `DANE ${d.dane}` : null].filter(Boolean).join(" · ") || "—"],
    ["Titular", d.titular ?? "—"],
    ["Fecha de emisión", fecha(d.emitidoEn)],
  ]
  return (
    <>
      <Resultado {...resultado} />
      <dl className="grid overflow-hidden rounded-xl border bg-card text-sm sm:grid-cols-[auto_1fr]">
        {filas.map(([t, v]) => (
          <div key={t} className="contents">
            <dt className="border-b bg-muted/40 px-4 py-2.5 text-muted-foreground">{t}</dt>
            <dd className="border-b px-4 py-2.5">{v}</dd>
          </div>
        ))}
      </dl>
    </>
  )
}

/**
 * Verificación pública por código (Administración del Sistema, Sección 12.4):
 * `/verificar/<código>`, a donde apunta el QR. El boletín sigue en su página
 * (`/verificar/b/<código>`, con el PDF y el segundo factor): aquí solo se redirige.
 */
export function VerificarDocumentoPage() {
  const { codigo } = verificarDocumentoRoute.useParams()
  const query = useDocumentoVerificacion(codigo)

  if (query.data?.tipo === "BOLETIN") return <Navigate to={paths.verificarBoletin.getHref(codigo)} replace />

  const noEncontrado =
    query.data != null &&
    (query.data.tipo === null ||
      ("carne" in query.data && query.data.carne.estado === "NO_VALIDO") ||
      ("ge" in query.data && query.data.ge.estado === "NO_VALIDO"))

  return (
    <PublicBand
      icon={ShieldCheckIcon}
      title="Verificar un documento"
      subtitle={`Código ${codigo}`}
      breadcrumb={["Verificar un documento", "Resultado"]}
      width="lg"
      backToHome
      actions={
        noEncontrado ? undefined : (
          <Button variant="outline" color="neutral" nativeButton={false} render={<Link to={paths.publico.verificar.getHref()} />}>
            <MagnifyingGlassIcon data-icon="inline-start" />
            Verificar otro código
          </Button>
        )
      }
    >
      <div className="flex flex-col gap-4">
        {query.isPending && (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
            <Spinner /> Verificando documento…
          </div>
        )}
        {query.isError && (
          <div className="flex flex-col items-center gap-3 py-6 text-center">
            <p className="text-sm">
              {isOfflineVerificationError(query.error)
                ? "No pudimos verificar el documento porque no hay conexión. Intente de nuevo cuando tenga internet."
                : "No pudimos verificar el documento en este momento. Intente de nuevo en unos minutos."}
            </p>
            <Button variant="outline" color="neutral" onClick={() => query.refetch()}>
              <ArrowCounterClockwiseIcon data-icon="inline-start" />
              Reintentar
            </Button>
          </div>
        )}
        {noEncontrado && <NoEncontrado key={codigo} codigo={codigo} />}
        {!noEncontrado && query.data?.tipo === "CARNE" && <Carne c={query.data.carne} />}
        {!noEncontrado && query.data && "ge" in query.data && <DocumentoGe d={query.data.ge} />}
      </div>
    </PublicBand>
  )
}
