/**
 * Reserva de celdas de los resultados agregados (D.4.CON.2; informe, Reglas 11 y 31), compartida con el mock. La
 * aplica el back: las celdas reservadas llegan en `null` con su motivo y el front solo escribe «Reservado» con su
 * explicación. Está aquí para que el mock y sus pruebas usen la misma regla.
 *
 * - Una celda (cantidad de evaluaciones en firme de un nivel dentro de un grupo) con menos evaluaciones que el grupo
 *   mínimo (parámetro `GRUPO_MINIMO_RESULTADOS`, 5 por defecto, de 3 a 20) se reserva. También el 0: «0 No
 *   satisfactorio» dice algo de cada persona del grupo.
 * - Si en el grupo queda UNA sola celda reservada, con el total («Evaluaciones en firme», que siempre se muestra) se
 *   podría deducir: se reserva también la más pequeña de las demás (a igual cantidad, la primera en el orden de la
 *   escala).
 */

/** Columnas de nivel de los resultados agregados, en el orden de la escala (`ED_NIVEL_DESEMPENO`). */
export const CELDAS_NIVEL = ["sobresaliente", "satisfactorio", "no_satisfactorio"] as const
export type CeldaNivel = (typeof CELDAS_NIVEL)[number]

/** `GRUPO_MINIMO`: la celda tiene menos evaluaciones que el grupo mínimo. `DEDUCIBLE`: se reserva para que el total no deje deducir la otra. */
export type MotivoReserva = "GRUPO_MINIMO" | "DEDUCIBLE"

export interface CeldaReservada {
  celda: CeldaNivel
  motivo: MotivoReserva
}

export const GRUPO_MINIMO_DEFECTO = 5

export type ConteoNiveles = Record<CeldaNivel, number>

/** Celdas que se reservan en un grupo, en el orden de la escala. */
export function celdasReservadas(conteos: ConteoNiveles, grupoMinimo: number): CeldaReservada[] {
  const minimo = grupoMinimo > 0 ? grupoMinimo : GRUPO_MINIMO_DEFECTO
  const primarias = CELDAS_NIVEL.filter((c) => conteos[c] < minimo)
  const reservadas: CeldaReservada[] = primarias.map((celda) => ({ celda, motivo: "GRUPO_MINIMO" }))
  if (primarias.length === 1) {
    // La más pequeña de las demás (con `<` estricto gana la primera en el orden de la escala si empatan).
    let siguiente: CeldaNivel | null = null
    for (const c of CELDAS_NIVEL) {
      if (c === primarias[0]) continue
      if (siguiente == null || conteos[c] < conteos[siguiente]) siguiente = c
    }
    if (siguiente) reservadas.push({ celda: siguiente, motivo: "DEDUCIBLE" })
  }
  return CELDAS_NIVEL.flatMap((c) => reservadas.filter((r) => r.celda === c))
}

/** Los conteos con las celdas reservadas en `null`, más la lista de reservadas (la forma de la fila del back). */
export function reservarFila(conteos: ConteoNiveles, grupoMinimo: number): { valores: Record<CeldaNivel, number | null>; reservadas: CeldaReservada[] } {
  const reservadas = celdasReservadas(conteos, grupoMinimo)
  const valores = Object.fromEntries(CELDAS_NIVEL.map((c) => [c, reservadas.some((r) => r.celda === c) ? null : conteos[c]])) as Record<
    CeldaNivel,
    number | null
  >
  return { valores, reservadas }
}

/** Texto emergente de una celda «Reservado». */
export function textoReserva(motivo: MotivoReserva, grupoMinimo: number): string {
  return motivo === "GRUPO_MINIMO"
    ? `Reservado: la celda tiene menos de ${grupoMinimo} evaluaciones en firme (grupo mínimo para mostrar resultados). Se oculta para que no se pueda identificar a nadie.`
    : "Reservado: con el total de evaluaciones en firme del grupo se podría deducir la otra celda reservada."
}
