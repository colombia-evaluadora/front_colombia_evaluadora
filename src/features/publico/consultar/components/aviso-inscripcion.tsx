import type { ReactNode } from "react"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { CheckIcon, InfoIcon, WarningIcon } from "@/components/ui/icons"

import type { InscripcionConsulta } from "@/features/publico/consultar/datos-demo"
import { lugarDe } from "@/features/publico/consultar/utils"

/** El aviso de la parte superior: qué tiene que hacer la familia y hasta cuándo. */
export function avisoDe(insc: InscripcionConsulta, trabajando: boolean, acusar: () => void): ReactNode {
  const propuesta = insc.opciones.find((o) => o.numero == null)
  const elegida = insc.opciones.find((o) => o.elegida)
  const caja = (variant: "info" | "warning", texto: ReactNode, accion?: ReactNode) => (
    <Alert variant={variant}>
      {variant === "warning" ? <WarningIcon /> : <InfoIcon />}
      <AlertDescription className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <span className="flex-1">{texto}</span>
        {accion && <span className="shrink-0">{accion}</span>}
      </AlertDescription>
    </Alert>
  )

  switch (insc.estado) {
    case "POR_ELEGIR":
      return caja(
        "warning",
        <>
          Elija antes del <strong>{insc.plazo}</strong> (24 horas). Si no elige, queda la opción admitida de mayor
          preferencia.
        </>,
      )
    case "INSCRITA":
    case "EN_LISTA_ESPERA":
      return insc.sorteo
        ? caja(
            "info",
            <>
              El sorteo de {insc.sorteo.establecimiento} se ejecuta el <strong>{insc.sorteo.fecha}</strong>. Hasta
              entonces puede ampliar o editar sus opciones.
            </>,
          )
        : null
    case "UBICACION_PROPUESTA":
      return propuesta
        ? caja(
            "warning",
            <>
              Se propone la ubicación en {lugarDe(propuesta)}. Confírmela o recházela antes del{" "}
              <strong>{insc.plazo}</strong> (plazo de 24 horas).
            </>,
          )
        : null
    case "UBICADO":
      return insc.ubicacionPorAcusar
        ? caja(
            "info",
            `Se le reservó un cupo en ${propuesta ? lugarDe(propuesta) : "el establecimiento"}. Confirme que recibió esta notificación; después la matrícula se completa con la asignación de grupo.`,
            <Button disabled={trabajando} onClick={acusar}>
              <CheckIcon data-icon="inline-start" />
              Confirmar
            </Button>,
          )
        : caja("info", "Tiene un cupo reservado. La matrícula se completa con la asignación de grupo.")
    case "ADMITIDA":
      return caja(
        "info",
        <>
          Eligió {elegida ? lugarDe(elegida) : "su opción"}. El establecimiento le informará cómo completar la
          matrícula.
        </>,
      )
    case "EN_REDISTRIBUCION":
      return caja(
        "info",
        "La inscripción está En redistribución: la secretaría de educación buscará otra ubicación y le avisará.",
      )
    case "SIN_CUPO":
      return caja(
        "info",
        "No quedó admitido en sus opciones. Puede comunicarse con la secretaría de educación para conocer otras opciones.",
      )
    case "ANULADA":
      return caja(
        "info",
        "La inscripción fue anulada. Sus opciones quedaron Descartadas y las reservas se liberaron.",
      )
  }
}
