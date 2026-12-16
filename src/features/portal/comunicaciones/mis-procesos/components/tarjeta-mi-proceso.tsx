import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { CheckIcon, ControlPointIcon, PersonAddIcon, BallotIcon } from "@/components/ui/icons"
import { cn } from "@/lib/utils"
import type { MiProceso } from "@/features/comunicaciones/procesos/api/procesos"
import {
  accionesMiProceso,
  cierreCorto,
  etiquetaPostulacion,
  subtituloMiProceso,
  votacionAbierta,
} from "@/features/portal/comunicaciones/mis-procesos/utils/mis-procesos"

export interface AccionesTarjeta {
  onPostular: (m: MiProceso) => void
  onSubsanar: (m: MiProceso) => void
  onRetirar: (m: MiProceso) => void
  onAceptar: (m: MiProceso) => void
  onRechazar: (m: MiProceso) => void
  onVotar: (m: MiProceso) => void
  ocupado?: boolean
}

/** M.4.POS.2 y M.4.POS.2a: una convocatoria, candidatura propuesta o votación abierta con sus acciones. */
export function TarjetaMiProceso({ m, acciones, resaltada }: { m: MiProceso; acciones: AccionesTarjeta; resaltada?: boolean }) {
  const a = accionesMiProceso(m)
  const votacion = votacionAbierta(m) && !m.postulacion
  const subtitulo = subtituloMiProceso(m)
  const estado = etiquetaPostulacion(m)

  return (
    <li
      className={cn("flex flex-wrap items-center justify-between gap-3 border-b py-4", resaltada && "bg-primary-22 px-3")}
      aria-current={resaltada ? "true" : undefined}
    >
      <div className="min-w-0 space-y-1">
        <h2 className="text-base font-semibold">{votacion ? `Votación abierta: ${m.nombre}` : m.nombre}</h2>
        {votacion && <p className="text-muted-foreground">Cierra {cierreCorto(m.votacionCierre)}</p>}
        {subtitulo && <p className="text-muted-foreground">{subtitulo}</p>}
        {m.propuestoPor && <p className="text-muted-foreground">Propuesto por: {m.propuestoPor}</p>}
        {estado && m.postulacionEstado !== "PENDIENTE" && (
          <p className="flex items-center gap-2">
            Mi postulación:
            <Badge variant="soft" color="info">
              {estado}
            </Badge>
          </p>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-end gap-2">
        {m.postulacionEstado === "PENDIENTE" && (
          <Badge variant="soft" color="warning">
            Pend. aceptación
          </Badge>
        )}
        {votacion && (
          <Badge variant="soft" color="success">
            Votación abierta
          </Badge>
        )}
        {a.subsanar && (
          <Button variant="outline" color="neutral" onClick={() => acciones.onSubsanar(m)}>
            Subsanar
          </Button>
        )}
        {a.retirar && (
          <Button variant="outline" color="neutral" onClick={() => acciones.onRetirar(m)}>
            Retirar candidatura
          </Button>
        )}
        {a.rechazar && (
          <Button variant="outline" color="neutral" disabled={acciones.ocupado} onClick={() => acciones.onRechazar(m)}>
            Rechazar
          </Button>
        )}
        {a.aceptar && (
          <Button disabled={acciones.ocupado} onClick={() => acciones.onAceptar(m)}>
            <CheckIcon data-icon="inline-start" />
            Aceptar
          </Button>
        )}
        {(a.postular || a.completar) && (
          <Button onClick={() => acciones.onPostular(m)}>
            {a.completar ? <ControlPointIcon data-icon="inline-start" /> : <PersonAddIcon data-icon="inline-start" />}
            Postularme
          </Button>
        )}
        {a.votar && (
          <Button onClick={() => acciones.onVotar(m)}>
            <BallotIcon data-icon="inline-start" />
            Votar
          </Button>
        )}
      </div>
    </li>
  )
}
