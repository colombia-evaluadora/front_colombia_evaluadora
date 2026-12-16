import { useState } from "react"

import { useNotify } from "@/components/notice/notice-context"
import { Skeleton } from "@/components/ui/skeleton"
import { getErrorMessage } from "@/lib/api-client"
import { DialogoTexto } from "@/features/comunicaciones/procesos/components/dialogos"
import { useAccionProceso, useMisProcesosQuery } from "@/features/comunicaciones/procesos/api/procesos"
import type { MiProceso } from "@/features/comunicaciones/procesos/api/procesos"
import { Aviso } from "@/features/coverage/inscripcion-reservas/components/reserva-ui"
import { DialogoRetirarCandidatura } from "@/features/portal/comunicaciones/mis-procesos/components/dialogo-retirar-candidatura"
import { TarjetaMiProceso } from "@/features/portal/comunicaciones/mis-procesos/components/tarjeta-mi-proceso"
import { visibleEnMisProcesos } from "@/features/portal/comunicaciones/mis-procesos/utils/mis-procesos"
import { avisarExito } from "@/features/portal/utils/avisos"

interface Props {
  resaltado?: number
  onPostular: (eleccion: number) => void
  onSubsanar: (eleccion: number) => void
  onVotar: (eleccion: number) => void
}

/** M.4.POS.2: convocatorias, mi postulación, candidatura propuesta y votación abierta. */
export function ListaMisProcesos({ resaltado, onPostular, onSubsanar, onVotar }: Props) {
  const { notify } = useNotify()
  const mios = useMisProcesosQuery()
  const accion = useAccionProceso()
  const [retirar, setRetirar] = useState<MiProceso | null>(null)
  const [rechazar, setRechazar] = useState<MiProceso | null>(null)

  if (mios.isPending) return <Skeleton className="h-40 w-full" />
  if (mios.isError) return <Aviso tono="warning">{getErrorMessage(mios.error)}</Aviso>
  const filas = mios.data.filter(visibleEnMisProcesos)
  if (filas.length === 0) return <p className="text-muted-foreground">No tiene convocatorias ni elecciones habilitadas.</p>

  const aceptar = (m: MiProceso) =>
    accion.mutate(
      { ruta: `/postulaciones/${m.postulacion}/aceptar` },
      {
        onSuccess: () => avisarExito(notify, "Candidatura aceptada. Complete y presente su postulación."),
        onError: (e) => notify(getErrorMessage(e), { variant: "error" }),
      },
    )

  return (
    <>
      <ul className="flex flex-col">
        {filas.map((m) => (
          <TarjetaMiProceso
            key={m.eleccion}
            m={m}
            resaltada={m.proceso === resaltado || m.eleccion === resaltado}
            acciones={{
              onPostular: (x) => onPostular(x.eleccion),
              onSubsanar: (x) => onSubsanar(x.eleccion),
              onRetirar: setRetirar,
              onAceptar: aceptar,
              onRechazar: setRechazar,
              onVotar: (x) => onVotar(x.eleccion),
              ocupado: accion.isPending,
            }}
          />
        ))}
      </ul>
      {retirar && (
        <DialogoRetirarCandidatura
          m={retirar}
          onCerrar={() => setRetirar(null)}
          onHecho={() => {
            setRetirar(null)
            avisarExito(notify, "Candidatura retirada.")
          }}
        />
      )}
      {rechazar && (
        <DialogoTexto
          titulo="Rechazar candidatura"
          descripcion="Rechaza la candidatura propuesta."
          accion={`/postulaciones/${rechazar.postulacion}/rechazar`}
          onCerrar={() => setRechazar(null)}
          onHecho={() => {
            setRechazar(null)
            avisarExito(notify, "Candidatura rechazada.")
          }}
        />
      )}
    </>
  )
}
