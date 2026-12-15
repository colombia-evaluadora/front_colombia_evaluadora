import { Navigate, useNavigate } from "@tanstack/react-router"

import { PublicBand } from "@/components/public/public-page"
import { Button } from "@/components/ui/button"
import { ArrowCounterClockwiseIcon, ShieldCheckIcon } from "@/components/ui/icons"
import { Spinner } from "@/components/ui/spinner"
import { paths } from "@/config/paths"
import { verificarDocumentoRoute } from "@/router"

import { isOfflineVerificationError } from "@/features/verificacion/api/boletin-verificacion"
import {
  comprobarArchivo,
  useDocumentoVerificacion,
  verContenido,
} from "@/features/verificacion/api/documento-verificacion"
import { NoEncontrado } from "@/features/verificacion/components/no-encontrado"
import { VistaDocumento } from "@/features/verificacion/components/vista-documento"

/** Verificación pública por código (Administración del Sistema 12.4): a donde apunta el QR. */
export function VerificarDocumentoPage() {
  const { codigo } = verificarDocumentoRoute.useParams()
  const navigate = useNavigate()
  const query = useDocumentoVerificacion(codigo)

  if (query.data?.tipo === "BOLETIN_SIN_COPIA")
    return <Navigate to={paths.verificarBoletin.getHref(codigo)} replace />
  if (query.data?.tipo === "NO_ENCONTRADO")
    return (
      <NoEncontrado codigo={codigo} onVerificar={(c) => navigate({ to: paths.verificarDocumento.getHref(c) })} />
    )
  if (query.data)
    return (
      <VistaDocumento
        key={codigo}
        documento={query.data.documento}
        onOtroCodigo={() => navigate({ to: paths.publico.verificar.getHref() })}
        ver={(numero, token) => verContenido(codigo, numero, token)}
        comprobar={(archivo) => comprobarArchivo(codigo, archivo)}
      />
    )

  return (
    <PublicBand
      icon={ShieldCheckIcon}
      title="Verificar un documento"
      subtitle={`Código ${codigo}`}
      breadcrumb={["Verificar un documento"]}
      width="md"
      backToHome
    >
      {query.isError ? (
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
      ) : (
        <div className="text-muted-foreground flex items-center justify-center gap-2 py-16 text-sm">
          <Spinner /> Verificando documento…
        </div>
      )}
    </PublicBand>
  )
}
