/**
 * Color del tipo: Positivo verde, Negativo rojo, el resto azul. Acepta el código (POSITIVO, NEGATIVO, NEUTRO) o
 * el nombre de la lista («Negativo»): el catálogo de anotaciones solo trae `tipo_nombre` y con la comparación
 * exacta todo salía azul.
 */
export function colorDeTipo(tipo: string | null | undefined): "success" | "destructive" | "info" {
  const t = tipo?.trim().toUpperCase()
  if (t === "POSITIVO") return "success"
  if (t === "NEGATIVO") return "destructive"
  return "info"
}

export const OBSERVACION_RESERVADA = "Reservada: es una situación Tipo II o III (información sensible)."

/** Tipo II/III ajena: el back la manda sin Observación (Reglas 1 y 16), como en el boletín. */
export function esObservacionReservada(a: { confidencial: boolean; observacion: string | null }) {
  return a.confidencial && a.observacion == null
}

export const MENSAJES = {
  creada: (n: number) => (n > 1 ? `Se guardaron ${n} anotaciones.` : "Anotación guardada."),
  modificada: "Anotación guardada.",
  anulada: "Anotación anulada.",
} as const
