import { z } from "zod"

import { fileTooLarge, maxLength, minLength, required } from "@/lib/forms/messages"
import type {
  DecisionPrematricula,
  OpcionCatalogo,
  Prematricula,
} from "@/features/portal/prematricula/api/types"

/** Destino fuera de la plataforma: solo se pide su nombre (W.5.PRE.1; sso V505). */
export const DESTINO_OTRO = "OTRO"
export const OBSERVACION_MAX = 500
export const NOMBRE_DESTINO_MAX = 150
export const SOPORTE_MAX_MB = 10
export const SOPORTE_EXTENSIONES = [".pdf", ".jpg", ".jpeg", ".png"]

export interface PrematriculaFormValues {
  decision: DecisionPrematricula | ""
  motivoRetiroId: number | null
  /** Id del establecimiento de destino, `DESTINO_OTRO` o vacío. */
  destino: string
  nombreDestino: string
  motivoTrasladoId: number | null
  /** "sede|jornada" o vacío (es opcional). */
  preferida: string
  tieneHermano: boolean
  documentoHermano: string
  observacion: string
  compartirSoportes: boolean
  soporte: File | null
  autorizaDatos: boolean
}

/**
 * Valores con que abre el formulario. Con una reserva, lo que ya decidió la familia (para Cambiar prematrícula) o,
 * si la creó el establecimiento con Reservar cupos, Continúa marcado (W.5.PRE.1a). Una reserva cancelada por la
 * familia vuelve a abrir vacía. Con No renovación del cupo nunca se marca Continúa (W.5.EXC.1).
 */
export function valoresIniciales(p: Prematricula): PrematriculaFormValues {
  const r = p.reserva
  const t = r?.traslado
  const cancelada = r?.motivoLiberacion === "FAMILIA_DESISTE"
  const trasladoVigente = t != null && (t.estado === "PENDIENTE" || t.fueraPlataforma)
  const decision: DecisionPrematricula | "" =
    !r || cancelada
      ? ""
      : trasladoVigente
        ? "SOLICITA_TRASLADO"
        : r.decision === "SE_RETIRA"
          ? "SE_RETIRA"
          : p.noRenovacion
            ? ""
            : "CONTINUA"
  const conTraslado = decision === "SOLICITA_TRASLADO" && t != null
  return {
    decision,
    motivoRetiroId: decision === "SE_RETIRA" ? (r?.motivoRetiroId ?? null) : null,
    destino: conTraslado ? (t.fueraPlataforma ? DESTINO_OTRO : String(t.destinoId ?? "")) : "",
    nombreDestino: conTraslado && t.fueraPlataforma ? t.destino : "",
    motivoTrasladoId: conTraslado ? t.motivoId : null,
    preferida:
      conTraslado && t.sedePreferidaId != null && t.jornadaPreferidaId != null
        ? `${t.sedePreferidaId}|${t.jornadaPreferidaId}`
        : "",
    tieneHermano: conTraslado ? t.tieneHermano : false,
    documentoHermano: conTraslado ? t.documentoHermano : "",
    observacion: conTraslado ? t.observacion : "",
    compartirSoportes: conTraslado ? t.compartirSoportes : false,
    soporte: null,
    autorizaDatos: false,
  }
}

const DOCUMENTO_HERMANO = /^[A-Za-z0-9]{5,20}$/

/** Mismas reglas que `fn_reserva_validar_traslado` y `fn_reserva_validar_motivo_retiro` (sso V505). */
export const prematriculaSchema = z.custom<PrematriculaFormValues>().superRefine((v, ctx) => {
  const issue = (path: keyof PrematriculaFormValues, message: string) =>
    ctx.addIssue({ code: "custom", path: [path], message })
  if (!v.decision) issue("decision", "Indique qué hará el estudiante el próximo año.")
  if (v.decision === "SE_RETIRA" && v.motivoRetiroId == null)
    issue("motivoRetiroId", required("El motivo de retiro"))
  if (v.decision !== "SOLICITA_TRASLADO") return

  if (!v.destino) {
    issue("destino", required("El establecimiento de destino"))
    return
  }
  if (v.destino === DESTINO_OTRO) {
    const n = v.nombreDestino.trim().length
    if (n === 0) issue("nombreDestino", required("El nombre del establecimiento"))
    else if (n < 3) issue("nombreDestino", minLength(3, "El nombre del establecimiento"))
    else if (n > NOMBRE_DESTINO_MAX)
      issue("nombreDestino", maxLength(NOMBRE_DESTINO_MAX, "El nombre del establecimiento"))
    return // Fuera de la plataforma no se piden los demás datos.
  }
  if (v.motivoTrasladoId == null) issue("motivoTrasladoId", required("El motivo del traslado"))
  if (v.tieneHermano && !DOCUMENTO_HERMANO.test(v.documentoHermano)) {
    issue(
      "documentoHermano",
      "El documento debe tener de 5 a 20 dígitos o letras, sin puntos ni espacios.",
    )
  }
  const obs = v.observacion.trim().length
  if (obs > 0 && obs < 10) issue("observacion", minLength(10, "La observación"))
  if (obs > OBSERVACION_MAX) issue("observacion", maxLength(OBSERVACION_MAX, "La observación"))
  if (v.soporte && v.soporte.size > SOPORTE_MAX_MB * 1024 * 1024) {
    issue("soporte", fileTooLarge(SOPORTE_MAX_MB, v.soporte.size))
  }
  // Pendiente con el jefe: el prototipo la marca opcional, pero hoy el back (V505) la exige.
  if (!v.autorizaDatos)
    issue("autorizaDatos", "Debe autorizar el tratamiento de datos para enviar el traslado.")
})

/** Cuerpo de `POST /prematricula/:ID`: la decisión por su id y el traslado como texto JSON (JSONB). */
export function toGuardarBody(v: PrematriculaFormValues, decisiones: OpcionCatalogo[]) {
  const decision = decisiones.find((d) => d.valor === v.decision)
  const traslado =
    v.decision !== "SOLICITA_TRASLADO"
      ? undefined
      : v.destino === DESTINO_OTRO
        ? { NOMBRE_ESTABLECIMIENTO_DESTINO: v.nombreDestino.trim() }
        : {
            FK_TESTABLECIMIENTO_DESTINO: Number(v.destino),
            FK_TLV_MOTIVO_TRASLADO: v.motivoTrasladoId,
            FK_TSEDE_PREFERIDA: v.preferida ? Number(v.preferida.split("|")[0]) : undefined,
            FK_TLV_JORNADA_PREFERIDA: v.preferida ? Number(v.preferida.split("|")[1]) : undefined,
            TIENE_HERMANO: v.tieneHermano,
            DOCUMENTO_HERMANO: v.tieneHermano ? v.documentoHermano : undefined,
            COMPARTIR_SOPORTES: v.compartirSoportes,
            OBSERVACION: v.observacion.trim() || undefined,
            AUTORIZA_DATOS: v.autorizaDatos,
          }
  return {
    FK_TLV_DECISION: decision?.id,
    FK_TLV_MOTIVO_RETIRO: v.decision === "SE_RETIRA" ? (v.motivoRetiroId ?? undefined) : undefined,
    TRASLADO: traslado ? JSON.stringify(traslado) : undefined,
  }
}
