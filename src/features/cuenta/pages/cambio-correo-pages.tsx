import { Link } from "@tanstack/react-router"

import { PublicBand, PublicResult } from "@/components/public/public-page"
import { Button } from "@/components/ui/button"
import { ArrowUUpLeftIcon, CheckCircleIcon, EnvelopeIcon, LinkBreakIcon } from "@/components/ui/icons"
import { Spinner } from "@/components/ui/spinner"
import { paths } from "@/config/paths"
import { getErrorMessage } from "@/lib/api-client"
import { useConfirmarCorreo, useEstadoCambioCorreo, useNoFuiYo } from "@/features/cuenta/api/cambio-correo"
import { confirmarCorreoRoute, noFuiYoRoute } from "@/router"

/**
 * Los dos enlaces de los correos de cambio de correo (U.6.COR). Piden un clic
 * en vez de confirmar al abrir: los antivirus de correo abren los enlaces
 * solos y consumirían el token de un solo uso.
 */

function IrAlLogin() {
  return (
    <Button color="primary" nativeButton={false} render={<Link to={paths.auth.login.getHref()} />}>
      Iniciar sesión
    </Button>
  )
}

function EnlaceNoValido({ children }: { children: React.ReactNode }) {
  return (
    <PublicResult centrado icon={LinkBreakIcon} tone="error" title="Este enlace ya no es válido" actions={<IrAlLogin />}>
      {children}
    </PublicResult>
  )
}

/** U.6.COR.1 / U.6.COR.1a Confirmar el correo nuevo. */
export function ConfirmarCorreoPage() {
  const { token } = confirmarCorreoRoute.useSearch()
  const confirmar = useConfirmarCorreo()
  const estado = useEstadoCambioCorreo(token)

  return (
    <PublicBand
      icon={EnvelopeIcon}
      title="Confirmar correo nuevo"
      subtitle="El cambio de correo de su cuenta."
      points={["Enlace de un solo uso", "Vale 24 horas", "Avisamos al correo anterior"]}
      breadcrumb={["Correo"]}
      width="md"
      backToHome
    >
      {!token || confirmar.isError || (estado.data?.valid === false && !confirmar.isSuccess) ? (
        <EnlaceNoValido>
          {confirmar.isError && getErrorMessage(confirmar.error) !== "Este enlace ya no es válido."
            ? getErrorMessage(confirmar.error)
            : "Sigue vigente su correo anterior. Pida el cambio de nuevo desde Mi cuenta."}
        </EnlaceNoValido>
      ) : confirmar.isSuccess ? (
        <PublicResult centrado icon={CheckCircleIcon} tone="success" title="Correo confirmado" actions={<IrAlLogin />}>
          El correo de su cuenta ahora es {confirmar.data.maskedEmail}. Avisamos al correo anterior.
        </PublicResult>
      ) : estado.isPending ? (
        <div className="flex justify-center py-16">
          <Spinner className="size-6" />
        </div>
      ) : (
        <PublicResult
          centrado
          icon={EnvelopeIcon}
          title="Confirme su correo nuevo"
          actions={
            <Button color="primary" disabled={confirmar.isPending} onClick={() => confirmar.mutate(token)}>
              {confirmar.isPending && <Spinner data-icon="inline-start" />}
              Confirmar correo
            </Button>
          }
        >
          Pulse el botón para que {estado.data?.maskedEmail ?? "su correo nuevo"} sea el correo de su cuenta.
        </PublicResult>
      )}
    </PublicBand>
  )
}

/** U.6.COR.2 / U.6.COR.2a No fui yo — devolver el correo anterior. */
export function NoFuiYoPage() {
  const { token } = noFuiYoRoute.useSearch()
  const revertir = useNoFuiYo()

  return (
    <PublicBand
      icon={ArrowUUpLeftIcon}
      title="No fui yo"
      subtitle="Devuelva el correo anterior a su cuenta."
      points={["Enlace de un solo uso", "Vale 7 días", "Cierra todas sus sesiones"]}
      breadcrumb={["Correo"]}
      width="md"
      backToHome
    >
      {!token || revertir.isError ? (
        <EnlaceNoValido>El enlace No fui yo vale 7 días. Avise a su establecimiento.</EnlaceNoValido>
      ) : revertir.isSuccess ? (
        <PublicResult centrado icon={ArrowUUpLeftIcon} tone="success" title="Se devolvió su correo anterior" actions={<IrAlLogin />}>
          Se cerraron todas las sesiones de su cuenta. El cambio quedó registrado.
        </PublicResult>
      ) : (
        <PublicResult
          centrado
          icon={ArrowUUpLeftIcon}
          title="¿No fue usted?"
          actions={
            <Button color="primary" disabled={revertir.isPending} onClick={() => revertir.mutate(token)}>
              {revertir.isPending && <Spinner data-icon="inline-start" />}
              No fui yo
            </Button>
          }
        >
          Pulse el botón para devolver su correo anterior y cerrar todas las sesiones de su cuenta.
        </PublicResult>
      )}
    </PublicBand>
  )
}
