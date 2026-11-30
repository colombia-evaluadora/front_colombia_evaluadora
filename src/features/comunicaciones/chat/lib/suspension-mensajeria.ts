/**
 * Textos de la suspensión de la mensajería (Comunicaciones 4.7, Regla 58). El aviso a la persona es
 * neutro: dice el alcance, nunca el motivo ni quién la aplicó.
 */

/** "la sede X" / "las sedes X y Y" / "todas sus sedes". */
export function alcanceSedes(sedes: string[], todas: boolean): string {
  if (todas || sedes.length === 0) return "todas sus sedes"
  if (sedes.length === 1) return `la sede ${sedes[0]}`
  return `las sedes ${sedes.slice(0, -1).join(", ")} y ${sedes[sedes.length - 1]}`
}

/** Aviso fijo de Mensajería interna mientras haya una suspensión vigente. */
export function avisoSuspension(sedes: string[], todas: boolean): string {
  return `No puede enviar mensajes internos en ${alcanceSedes(sedes, todas)}. Puede seguir recibiendo y leyendo mensajes, consultar su historial y recibir comunicados.`
}

/** En lugar del área de redacción de una conversación bloqueada. */
export const SIN_ESCRITURA_SUSPENDIDA =
  "Su mensajería está suspendida en esta sede: no puede enviar mensajes en esta conversación."

/** Origen de la suspensión en la lista del Administrador. */
export function etiquetaOrigen(origen: "DIRECTA" | "REPORTE"): string {
  return origen === "REPORTE" ? "Reporte de conversación" : "Directa"
}

/** Sedes de una suspensión en la lista ("Todas" para las anteriores a 4.7, sin sedes). */
export function etiquetaSedes(sedes: { nombre: string }[], todas: boolean): string {
  if (todas || sedes.length === 0) return "Todas"
  return sedes.map((s) => s.nombre).join(", ")
}
