import { useState } from "react"

import { PublicBand } from "@/components/public/public-page"
import { CheckCircleIcon, ClipboardTextIcon } from "@/components/ui/icons"

import type { AutorizacionEstablecimiento } from "@/features/autorizacion-datos/api/types"
import { AvisoAutorizacionPendiente } from "@/features/autorizacion-datos/components/aviso-autorizacion-pendiente"
import { DialogAutorizarDatos } from "@/features/autorizacion-datos/components/dialog-autorizar-datos"
import { TEXTO_AUTORIZACION_PENDIENTE } from "@/features/publico/consultar/ui-mappings"
import { autorizarTrasRegistro } from "@/features/publico/inscribir/api/inscripcion-publica"
import { enmascararCorreo } from "@/features/publico/inscribir/utils"

/** U.2.CON.1b/1c: la inscripción quedó registrada; si no autorizó datos, Autorizar ahora abre el modal (U.3.EST.1c). */
export function InscripcionRegistrada({
  titulo,
  breadcrumb,
  numero,
  correo,
  codigo,
  establecimientos,
  autorizacionPendiente,
}: {
  titulo: string
  breadcrumb: string[]
  numero: string
  correo: string
  /** Código del registro: el back lo acepta 30 min más para autorizar. */
  codigo: string
  establecimientos: AutorizacionEstablecimiento[]
  autorizacionPendiente: boolean
}) {
  const [abierto, setAbierto] = useState(false)
  const [autorizados, setAutorizados] = useState<number[]>([])
  const estado = establecimientos.map((e) => ({ ...e, autorizado: autorizados.includes(e.establecimientoId) }))
  const nombresAutorizados = estado.filter((e) => e.autorizado).map((e) => e.establecimiento)

  async function autorizar(ids: number[]) {
    await autorizarTrasRegistro(correo, codigo, ids)
    setAutorizados([...autorizados, ...ids])
    setAbierto(false)
  }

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
            {nombresAutorizados.length > 0 && <p>Autorizó el tratamiento de datos a {nombresAutorizados.join(", ")}.</p>}
          </div>
        </div>
        {autorizacionPendiente && estado.some((e) => !e.autorizado) && (
          <AvisoAutorizacionPendiente onAutorizar={() => setAbierto(true)}>{TEXTO_AUTORIZACION_PENDIENTE}</AvisoAutorizacionPendiente>
        )}
      </div>

      <DialogAutorizarDatos
        establecimientos={abierto ? estado : null}
        onOpenChange={(open) => !open && setAbierto(false)}
        onAutorizar={autorizar}
        descripcion={`Elija los establecimientos que podrán consultar los datos del aspirante y de su acudiente para tramitar la inscripción ${numero}.`}
        aviso="Es opcional. Sin su autorización, el establecimiento solo ve el número, el grado y las opciones de la inscripción."
      />
    </PublicBand>
  )
}
