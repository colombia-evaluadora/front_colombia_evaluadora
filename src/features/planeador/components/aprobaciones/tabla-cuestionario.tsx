import { Button } from "@/components/ui/button"
import { CheckIcon, XIcon } from "@/components/ui/icons"
import { cn } from "@/lib/utils"

import type { SolicitudEstudiante } from "@/features/planeador/api/types/aprobacion"
import { CAMBIADA } from "@/features/planeador/components/aprobaciones/tabla-correccion-resultado"
import {
  intentoCuestionario,
  motivoCuestionario,
  resultadoAnteriorCuestionario,
  resultadoPropuestoCuestionario,
} from "@/features/planeador/lib/aprobacion-cuestionario"

function Propuesto({ solicitud }: { solicitud: SolicitudEstudiante }) {
  const { anterior, nuevo } = resultadoPropuestoCuestionario(solicitud)
  return anterior == null ? <b>{nuevo}</b> : <span>{anterior} → <b>{nuevo}</b></span>
}

interface TablaCuestionarioProps {
  solicitudes: SolicitudEstudiante[]
  puedeDecidir: boolean
  ocupado: boolean
  tooltip: string | undefined
  onAprobar: (s: SolicitudEstudiante) => void
  onRechazar: (s: SolicitudEstudiante) => void
}

/** A.2.APR.5: resultado anterior y propuesto de cada estudiante, con la decisión por fila. */
export function TablaCuestionario({ solicitudes, puedeDecidir, ocupado, tooltip, onAprobar, onRechazar }: TablaCuestionarioProps) {
  return (
    <div className="overflow-x-auto rounded-md border border-border">
      <table className="w-full text-sm">
        <thead className="bg-muted text-left">
          <tr>
            <th className="px-3 py-2 font-semibold">Estudiante</th>
            <th className="px-3 py-2 text-right font-semibold">Resultado anterior</th>
            <th className="px-3 py-2 text-right font-semibold">Resultado propuesto</th>
            <th className="px-3 py-2 font-semibold">Intento o medio alternativo</th>
            <th className="px-3 py-2 font-semibold">Motivo</th>
            <th className="px-3 py-2 font-semibold">Decisión</th>
          </tr>
        </thead>
        <tbody>
          {solicitudes.map((s) => {
            const decidible = s.estado === "PENDIENTE"
            return (
              <tr key={s.pkSolicitud} className="border-t border-border">
                <td className="px-3 py-2 font-semibold">{s.estudiante}</td>
                <td className="px-3 py-2 text-right tabular-nums">{resultadoAnteriorCuestionario(s)}</td>
                <td className={cn("px-3 py-2 text-right tabular-nums", decidible && CAMBIADA)}>
                  <Propuesto solicitud={s} />
                </td>
                <td className="px-3 py-2">{intentoCuestionario(s)}</td>
                <td className="px-3 py-2">{motivoCuestionario(s)}</td>
                <td className="px-3 py-2">
                  {decidible ? (
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        color="destructive"
                        size="sm"
                        title={tooltip}
                        disabled={!puedeDecidir || ocupado}
                        onClick={() => onRechazar(s)}
                      >
                        <XIcon data-icon="inline-start" />
                        Rechazar
                      </Button>
                      <Button
                        variant="outline"
                        color="primary"
                        size="sm"
                        title={tooltip}
                        disabled={!puedeDecidir || ocupado}
                        onClick={() => onAprobar(s)}
                      >
                        <CheckIcon data-icon="inline-start" />
                        Aprobar
                      </Button>
                    </div>
                  ) : (
                    <span className="text-muted-foreground">{s.estado === "APROBADA" ? "Aprobada" : "Rechazada"}</span>
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

/** Resumen de lo que se decide en bloque (diálogos 5a y 5b). */
export function TablaDecisionCuestionario({ solicitudes }: { solicitudes: SolicitudEstudiante[] }) {
  return (
    <div className="overflow-x-auto rounded-md border border-border">
      <table className="w-full text-sm">
        <thead className="bg-muted text-left">
          <tr>
            <th className="px-3 py-2 font-semibold">Estudiante</th>
            <th className="px-3 py-2 text-right font-semibold">Resultado propuesto</th>
            <th className="px-3 py-2 font-semibold">Intento</th>
          </tr>
        </thead>
        <tbody>
          {solicitudes.map((s) => (
            <tr key={s.pkSolicitud} className="border-t border-border">
              <td className="px-3 py-2 font-semibold">{s.estudiante}</td>
              <td className="px-3 py-2 text-right tabular-nums">
                <Propuesto solicitud={s} />
              </td>
              <td className="px-3 py-2">{intentoCuestionario(s)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
