import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { CheckIcon, XIcon } from "@/components/ui/icons"

import type { SolicitudEstudiante } from "@/features/planeador/api/types/aprobacion"
import { etiquetaNota } from "@/features/planeador/lib/aprobacion-correccion"
import { notaFinalOriginal } from "@/features/planeador/lib/aprobacion-recuperacion"

interface TablaRecuperacionProps {
  solicitudes: SolicitudEstudiante[]
  esRefuerzo: boolean
  puedeDecidir: boolean
  ocupado: boolean
  tooltip?: string
  onAprobar: (s: SolicitudEstudiante) => void
  onRechazar: (s: SolicitudEstudiante) => void
}

/** A.2.APR.4: una nota de recuperación por estudiante, con su decisión. */
export function TablaRecuperacion({ solicitudes, esRefuerzo, puedeDecidir, ocupado, tooltip, onAprobar, onRechazar }: TablaRecuperacionProps) {
  return (
    <div className="overflow-x-auto rounded-md border border-border">
      <table className="w-full text-sm">
        <thead className="bg-muted text-left">
          <tr>
            <th className="px-3 py-2 font-semibold">Estudiante</th>
            <th className="px-3 py-2 text-right font-semibold">{esRefuerzo ? "Nota original" : "Nota final original"}</th>
            <th className="px-3 py-2 text-right font-semibold">Nota de recuperación</th>
            <th className="px-3 py-2 text-right font-semibold">
              {esRefuerzo ? "Nota con la recuperación" : "Nota final con la recuperación"}
            </th>
            <th className="px-3 py-2 font-semibold">Decisión</th>
          </tr>
        </thead>
        <tbody>
          {solicitudes.map((s) => {
            const pendiente = s.estado === "PENDIENTE"
            return (
              <tr key={s.pkSolicitud} className="border-t border-border">
                <td className="px-3 py-2 font-semibold">{s.estudiante}</td>
                <td className="px-3 py-2 text-right tabular-nums">{etiquetaNota(notaFinalOriginal(s))}</td>
                <td
                  className={
                    pendiente
                      ? "border border-orange-stroke bg-orange-22 px-3 py-2 text-right font-semibold tabular-nums"
                      : "px-3 py-2 text-right font-semibold tabular-nums"
                  }
                >
                  {etiquetaNota(s.propuesto?.notaRecuperacion)}
                </td>
                <td className="px-3 py-2 text-right tabular-nums">
                  {etiquetaNota(notaFinalOriginal(s))} → <b>{etiquetaNota(s.propuesto?.notaFinal)}</b>
                </td>
                <td className="px-3 py-2">
                  {pendiente ? (
                    puedeDecidir && (
                      <span className="flex items-center gap-1.5">
                        <Button
                          variant="outline"
                          color="destructive"
                          size="xs"
                          title={tooltip}
                          disabled={ocupado}
                          onClick={() => onRechazar(s)}
                        >
                          <XIcon data-icon="inline-start" />
                          Rechazar
                        </Button>
                        <Button variant="outline" color="primary" size="xs" title={tooltip} disabled={ocupado} onClick={() => onAprobar(s)}>
                          <CheckIcon data-icon="inline-start" />
                          Aprobar
                        </Button>
                      </span>
                    )
                  ) : s.estado === "APROBADA" ? (
                    <Badge variant="soft" color="success">
                      Aprobado
                    </Badge>
                  ) : (
                    <Badge variant="soft" color="destructive" title={s.motivoResolucion ?? undefined}>
                      Rechazado
                    </Badge>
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
