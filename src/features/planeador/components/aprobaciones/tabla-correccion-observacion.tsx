import { cn } from "@/lib/utils"

import type { SolicitudEstudiante } from "@/features/planeador/api/types/aprobacion"

const CAMBIADA = "border border-orange-stroke bg-orange-22"

function texto(valor: string | null | undefined): string {
  return valor?.trim() ? valor : "—"
}

function Celda({ nuevo, anterior }: { nuevo: string | null | undefined; anterior: string | null | undefined }) {
  const cambio = texto(nuevo) !== texto(anterior)
  return (
    <td className={cn("px-3 py-2 align-top", cambio && CAMBIADA)}>
      {cambio ? (
        <>
          <span className="block font-bold">{texto(nuevo)}</span>
          <span className="block text-xs text-muted-foreground line-through">{texto(anterior)}</span>
        </>
      ) : (
        texto(nuevo)
      )}
    </td>
  )
}

/** Observación formativa corregida: la nueva arriba y la anterior tachada, más Momento/Enlace si cambian. */
export function TablaCorreccionObservacion({ solicitudes }: { solicitudes: SolicitudEstudiante[] }) {
  const cambia = (campo: "momento" | "enlace") =>
    solicitudes.some((s) => texto(s.propuesto?.[campo]) !== texto(s.anterior?.[campo]))
  const conMomento = cambia("momento")
  const conEnlace = cambia("enlace")
  const columnas = 2 + Number(conMomento) + Number(conEnlace)

  return (
    <div className="overflow-x-auto rounded-md border border-border">
      <table className="w-full text-sm">
        <thead className="bg-muted text-left">
          <tr>
            <th className="px-3 py-2 font-semibold">Estudiante</th>
            <th className="px-3 py-2 font-semibold">Observación</th>
            {conMomento && <th className="px-3 py-2 font-semibold">Momento</th>}
            {conEnlace && <th className="px-3 py-2 font-semibold">Enlace</th>}
          </tr>
        </thead>
        <tbody>
          {solicitudes.map((s) => (
            <ObservacionFila key={s.pkSolicitud} s={s} conMomento={conMomento} conEnlace={conEnlace} columnas={columnas} />
          ))}
        </tbody>
      </table>
    </div>
  )
}

function ObservacionFila({
  s,
  conMomento,
  conEnlace,
  columnas,
}: {
  s: SolicitudEstudiante
  conMomento: boolean
  conEnlace: boolean
  columnas: number
}) {
  return (
    <>
      <tr className="border-t border-border">
        <td className="px-3 py-2 align-top font-semibold">{s.estudiante}</td>
        <Celda nuevo={s.propuesto?.observacion} anterior={s.anterior?.observacion} />
        {conMomento && <Celda nuevo={s.propuesto?.momento} anterior={s.anterior?.momento} />}
        {conEnlace && <Celda nuevo={s.propuesto?.enlace} anterior={s.anterior?.enlace} />}
      </tr>
      {s.motivo && (
        <tr className="bg-muted/40">
          <td colSpan={columnas} className="px-3 py-2 text-sm">
            <span className="font-semibold">Motivo de la corrección:</span> {s.motivo}
          </td>
        </tr>
      )}
    </>
  )
}
