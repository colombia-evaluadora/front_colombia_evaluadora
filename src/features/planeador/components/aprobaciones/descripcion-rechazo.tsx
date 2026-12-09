import * as React from "react"

import type { SolicitudAprobacion, SolicitudEstudiante } from "@/features/planeador/api/types/aprobacion"
import { resumenCambio } from "@/features/planeador/lib/aprobacion-correccion"
import { textoRechazarNotas } from "@/features/planeador/lib/aprobacion-recuperacion"
import type { Rechazo } from "@/features/planeador/lib/aprobacion-textos"
import { TIPO_CORRECCION_OBSERVACION } from "@/features/planeador/lib/solicitudes-pendientes"

const MOTIVO_FINAL =
  "Lo que registró el Responsable de enseñanza no se borra. El rechazo es final: si hace falta, el Responsable de enseñanza hace una corrección nueva, que crea otra solicitud."

interface DescripcionRechazoProps {
  rechazo: Rechazo | null
  solicitud: SolicitudAprobacion
  porResolver: SolicitudEstudiante[]
  columnas: Parameters<typeof resumenCambio>[0]
}

/** Qué se rechaza y qué pasa con lo rechazado, según sea una corrección, una nota o todas las notas. */
export function DescripcionRechazo({ rechazo, solicitud, porResolver, columnas }: DescripcionRechazoProps) {
  if (rechazo?.modo === "todo") return <>{textoRechazarNotas(porResolver.length)}</>
  if (rechazo?.modo === "fila") {
    return (
      <>
        La nota de recuperación de <b>{rechazo.solicitud.estudiante}</b> no se integrará a los cálculos y seguirá vigente el valor anterior. Lo
        que registró el Responsable de enseñanza no se borra. El rechazo es final: si hace falta, hace una corrección nueva, que crea otra
        solicitud.
      </>
    )
  }
  const esObservacion = solicitud.tipo === TIPO_CORRECCION_OBSERVACION
  return (
    <>
      La corrección de{" "}
      {porResolver.map((s, i) => {
        const { criterio, anterior, nuevo } = resumenCambio(columnas, s)
        return (
          <React.Fragment key={s.pkSolicitud}>
            {i > 0 && ", "}
            <b>{s.estudiante}</b>
            {!esObservacion && criterio && (
              <>
                {" "}
                en <b>{criterio}</b>
              </>
            )}
            {!esObservacion && (
              <>
                {" "}
                (<i>{anterior} → {nuevo}</i>)
              </>
            )}
          </React.Fragment>
        )
      })}{" "}
      no se integrará a los cálculos y seguirá vigente el valor anterior. {MOTIVO_FINAL}
    </>
  )
}
