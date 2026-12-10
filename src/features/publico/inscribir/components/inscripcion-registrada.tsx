import { useNavigate } from "@tanstack/react-router"

import { PublicBand } from "@/components/public/public-page"
import { CheckCircleIcon, ClipboardTextIcon } from "@/components/ui/icons"
import { paths } from "@/config/paths"

import { AvisoAutorizacionPendiente } from "@/features/autorizacion-datos/components/aviso-autorizacion-pendiente"
import { TEXTO_AUTORIZACION_PENDIENTE } from "@/features/publico/consultar/ui-mappings"
import { enmascararCorreo } from "@/features/publico/inscribir/utils"

/** U.2.CON.1b/1c: la inscripción quedó registrada; si no autorizó datos, el aviso lleva a Consultar. */
export function InscripcionRegistrada({
  titulo,
  breadcrumb,
  numero,
  correo,
  autorizacionPendiente,
}: {
  titulo: string
  breadcrumb: string[]
  numero: string
  correo: string
  autorizacionPendiente: boolean
}) {
  const navigate = useNavigate()

  return (
    <PublicBand
      icon={ClipboardTextIcon}
      title={titulo}
      subtitle="Inscripción registrada"
      breadcrumb={breadcrumb}
      width="xl"
      backToHome
    >
      <div className="flex flex-col gap-4">
        <div role="status" className="border-green-stroke bg-green-22 flex items-start gap-3 rounded-md border px-4 py-3">
          <CheckCircleIcon className="text-green mt-0.5 size-5 shrink-0" aria-hidden />
          <div className="flex flex-col gap-1 text-sm">
            <p className="font-semibold">Inscripción {numero} registrada.</p>
            <p>Le enviamos el comprobante a {enmascararCorreo(correo)}.</p>
          </div>
        </div>
        {autorizacionPendiente && (
          <AvisoAutorizacionPendiente onAutorizar={() => navigate({ to: paths.publico.consultarInscripcion.getHref() })}>
            {TEXTO_AUTORIZACION_PENDIENTE}
          </AvisoAutorizacionPendiente>
        )}
      </div>
    </PublicBand>
  )
}
