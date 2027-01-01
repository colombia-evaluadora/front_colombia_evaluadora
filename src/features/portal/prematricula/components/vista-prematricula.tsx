import { useState } from "react"

import { FichaDatos, type DatoFicha } from "@/components/ficha-datos"
import { useNotify } from "@/components/notice/notice-context"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { PencilIcon, ProhibitIcon, XIcon } from "@/components/ui/icons"

import { Aviso } from "@/features/coverage/inscripcion-reservas/components/reserva-ui"
import {
  useCancelarPrematricula,
  useCancelarTraslado,
} from "@/features/portal/prematricula/api/mutations/acciones-prematricula"
import type { Prematricula, ReservaPrematricula } from "@/features/portal/prematricula/api/types"
import { DialogConfirmarAccion } from "@/features/portal/prematricula/components/dialog-confirmar-accion"
import { fechaCorta } from "@/features/portal/prematricula/utils/fechas"
import { PantallaPrematricula } from "@/features/portal/prematricula/components/pantalla-prematricula"
import { TarjetaEstudiante } from "@/features/portal/prematricula/components/tarjeta-estudiante"

const DECISION_LABEL = {
  CONTINUA: "Continúa",
  SOLICITA_TRASLADO: "Solicita traslado",
  SE_RETIRA: "Se retira",
} as const

const primerNombre = (nombre: string) => nombre.split(" ")[0] ?? nombre

/** Qué quedó registrado: el mensaje de la decisión y la ficha (W.5.PRE.2, W.5.TRA.1). */
function resumen(p: Prematricula, r: ReservaPrematricula): { mensaje: string; datos: DatoFicha[] } {
  const quien = primerNombre(p.estudiante)
  const t = r.traslado
  const confirmada = r.confirmadaAt
    ? `Prematrícula confirmada el ${fechaCorta(r.confirmadaAt)}.`
    : "Prematrícula registrada."
  if (t && (t.estado === "PENDIENTE" || t.fueraPlataforma)) {
    const datos: DatoFicha[] = [
      { etiqueta: "Decisión", valor: DECISION_LABEL.SOLICITA_TRASLADO },
      { etiqueta: "Establecimiento de destino", valor: t.destino },
    ]
    if (!t.fueraPlataforma) {
      datos.push(
        { etiqueta: "Motivo del traslado", valor: t.motivo || "—" },
        {
          etiqueta: "Jornada y sede preferidas",
          valor: t.sedePreferida ? `${t.sedePreferida} · ${t.jornadaPreferida}` : "Sin preferencia",
        },
        {
          etiqueta: "¿Tiene hermano en el establecimiento de destino?",
          valor: t.tieneHermano ? "Sí" : "No",
        },
        {
          etiqueta: "Estado del traslado",
          valor: (
            <Badge variant="soft" color="warning">
              {t.estadoNombre || "Pendiente"}
            </Badge>
          ),
        },
        { etiqueta: "Solicitado", valor: fechaCorta(t.solicitadoAt) || "—" },
        { etiqueta: "Compartir archivos de soporte", valor: t.compartirSoportes ? "Sí" : "No" },
      )
    }
    return {
      mensaje: t.fueraPlataforma
        ? `${confirmada} ${quien} se traslada a ${t.destino}, fuera de la plataforma; su cupo se liberó.`
        : `${confirmada} ${quien} solicitó el traslado a ${t.destino}.`,
      datos,
    }
  }
  if (r.decision === "SE_RETIRA") {
    return {
      mensaje: `${confirmada} ${quien} se retira del establecimiento; su cupo se liberó.`,
      datos: [
        { etiqueta: "Decisión", valor: DECISION_LABEL.SE_RETIRA },
        { etiqueta: "Motivo de retiro", valor: r.motivoRetiro || "—" },
      ],
    }
  }
  const trasladoCancelado = t?.estado === "CANCELADO"
  const datos: DatoFicha[] = [
    { etiqueta: "Decisión", valor: DECISION_LABEL.CONTINUA },
    { etiqueta: "Grado", valor: r.grado || p.gradoSiguiente },
    { etiqueta: "Jornada", valor: r.jornada || "—" },
    { etiqueta: "Sede", valor: r.sede || "—" },
  ]
  if (trasladoCancelado) {
    datos.push({
      etiqueta: "Traslado a " + (t.destino || "otro establecimiento"),
      valor: <Badge variant="soft" color="neutral">{t.estadoNombre || "Cancelado"}</Badge>,
    })
  }
  const continua =
    r.estado === "SIN_CONTINUIDAD"
      ? `${confirmada} ${quien} continúa, pero aún no hay cupo en ${p.gradoSiguiente}: el establecimiento le avisará.`
      : `${confirmada} ${quien} continúa en ${r.establecimiento} el próximo año.`
  return {
    mensaje: trasladoCancelado ? `${continua} El traslado solicitado se canceló.` : continua,
    datos,
  }
}

/**
 * La prematrícula ya registrada (W.5.PRE.2): la decisión con la fecha hasta la cual se puede cambiar o cancelar.
 * Con el traslado Pendiente (W.5.TRA.1), Cancelar traslado. Pasado el plazo, o con la reserva ya resuelta por el
 * establecimiento (traslado aceptado, matriculada), solo lectura.
 */
export function VistaPrematricula({
  prematricula: p,
  onCambiar,
}: {
  prematricula: Prematricula
  onCambiar: () => void
}) {
  const { notify } = useNotify()
  const cancelar = useCancelarPrematricula()
  const cancelarTraslado = useCancelarTraslado()
  const [confirmar, setConfirmar] = useState<"prematricula" | "traslado" | null>(null)
  const r = p.reserva
  if (!r) return null

  const t = r.traslado
  const pendiente = t?.estado === "PENDIENTE"
  const vigente = r.estado === "RESERVADA" || r.estado === "SIN_CONTINUIDAD"
  // Se resolvió del lado del establecimiento: ya no hay nada que cambiar desde el portal.
  const resuelta = r.estado === "MATRICULADA" || r.motivoLiberacion === "TRASLADO_ACEPTADO"
  const editable = !p.plazoVencido && !resuelta && p.enLinea
  const { mensaje, datos } = resumen(p, r)

  const acciones = !editable ? undefined : pendiente ? (
    <Button
      type="button"
      variant="outline"
      color="destructive"
      size="sm"
      onClick={() => setConfirmar("traslado")}
    >
      <XIcon data-icon="inline-start" />
      Cancelar traslado
    </Button>
  ) : (
    <>
      {vigente ? (
        <Button
          type="button"
          variant="outline"
          color="destructive"
          size="sm"
          onClick={() => setConfirmar("prematricula")}
        >
          <ProhibitIcon data-icon="inline-start" />
          Cancelar prematrícula
        </Button>
      ) : null}
      <Button type="button" variant="fill" color="primary" size="sm" onClick={onCambiar}>
        <PencilIcon data-icon="inline-start" />
        Cambiar prematrícula
      </Button>
    </>
  )

  return (
    <PantallaPrematricula acciones={acciones}>
      <TarjetaEstudiante prematricula={p} />
      {r.estado === "MATRICULADA" ? (
        <Aviso tono="success">
          {primerNombre(p.estudiante)} ya tiene matrícula para el próximo año.
        </Aviso>
      ) : r.motivoLiberacion === "TRASLADO_ACEPTADO" ? (
        <Aviso tono="success">
          {t?.destino ?? "El establecimiento de destino"} aceptó el traslado.
        </Aviso>
      ) : (
        <Aviso tono="success">{mensaje}</Aviso>
      )}
      {t?.estado === "RECHAZADO" ? (
        <Aviso tono="warning">
          {t.destino} rechazó el traslado{t.motivoRechazo ? ` (${t.motivoRechazo})` : ""}. El
          estudiante conserva su reserva en este establecimiento.
        </Aviso>
      ) : null}
      {editable && p.plazo ? (
        <p className="text-sm text-muted-foreground">
          Puede cambiarla o cancelarla hasta el {fechaCorta(p.plazo)}.
        </p>
      ) : null}
      {p.plazoVencido && !resuelta ? (
        <Aviso tono="info">
          El plazo de la prematrícula venció el {fechaCorta(p.plazo)}: solo el establecimiento puede
          modificarla.
        </Aviso>
      ) : null}
      <FichaDatos datos={datos} />
      {pendiente ? (
        <Aviso tono="info">
          Mientras {t?.destino} responde, {primerNombre(p.estudiante)} conserva su reserva en este
          establecimiento educativo.
        </Aviso>
      ) : null}

      <DialogConfirmarAccion
        open={confirmar === "prematricula"}
        titulo="Cancelar prematrícula"
        accion="Cancelar prematrícula"
        icono={<ProhibitIcon data-icon="inline-start" />}
        pending={cancelar.isPending}
        error={cancelar.error}
        onClose={() => {
          cancelar.reset()
          setConfirmar(null)
        }}
        onConfirmar={() =>
          cancelar.mutate(
            { matriculaId: p.matriculaId },
            {
              onSuccess: () => {
                setConfirmar(null)
                notify("Se canceló la prematrícula y se liberó el cupo.", { variant: "success" })
              },
            },
          )
        }
      >
        Se cancelará la prematrícula de {p.estudiante} y se liberará el cupo reservado. Puede volver
        a prematricular mientras la etapa de reservas esté abierta.
      </DialogConfirmarAccion>

      <DialogConfirmarAccion
        open={confirmar === "traslado"}
        titulo={`Cancelar traslado — ${p.estudiante}`}
        accion="Cancelar traslado"
        icono={<XIcon data-icon="inline-start" />}
        pending={cancelarTraslado.isPending}
        error={cancelarTraslado.error}
        onClose={() => {
          cancelarTraslado.reset()
          setConfirmar(null)
        }}
        onConfirmar={() =>
          cancelarTraslado.mutate(
            { matriculaId: p.matriculaId, reservaId: r.id },
            {
              onSuccess: () => {
                setConfirmar(null)
                notify("Se canceló el traslado. El estudiante conserva su reserva.", {
                  variant: "success",
                })
              },
            },
          )
        }
      >
        Se retirará la solicitud de traslado hacia {t?.destino}. El estudiante conserva su reserva
        en este establecimiento.
      </DialogConfirmarAccion>
    </PantallaPrematricula>
  )
}
