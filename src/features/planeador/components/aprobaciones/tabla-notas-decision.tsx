import type { SolicitudEstudiante } from "@/features/planeador/api/types/aprobacion"
import { etiquetaNota } from "@/features/planeador/lib/aprobacion-correccion"
import { notaFinalOriginal } from "@/features/planeador/lib/aprobacion-recuperacion"

/** Resumen de las notas que se deciden en bloque: nota de recuperación y nota final resultante. */
export function TablaNotasDecision({ solicitudes, esRefuerzo }: { solicitudes: SolicitudEstudiante[]; esRefuerzo: boolean }) {
  return (
    <div className="overflow-x-auto rounded-md border border-border">
      <table className="w-full text-sm">
        <thead className="bg-muted text-left">
          <tr>
            <th className="px-3 py-2 font-semibold">Estudiante</th>
            <th className="px-3 py-2 text-right font-semibold">Nota de recuperación</th>
            <th className="px-3 py-2 text-right font-semibold">{esRefuerzo ? "Nota con la recuperación" : "Nota final con la recuperación"}</th>
          </tr>
        </thead>
        <tbody>
          {solicitudes.map((s) => (
            <tr key={s.pkSolicitud} className="border-t border-border">
              <td className="px-3 py-2 font-semibold">{s.estudiante}</td>
              <td className="px-3 py-2 text-right tabular-nums">{etiquetaNota(s.propuesto?.notaRecuperacion)}</td>
              <td className="px-3 py-2 text-right tabular-nums">
                {etiquetaNota(notaFinalOriginal(s))} → <b>{etiquetaNota(s.propuesto?.notaFinal)}</b>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
