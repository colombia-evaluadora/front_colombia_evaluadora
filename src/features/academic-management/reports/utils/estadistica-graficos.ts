const MAXIMOS: Record<string, number> = { CINCO: 5, DIEZ: 10, CIEN: 100 }

/** Máximo del eje según el formato de calificación; sin formato conocido, el mayor valor visto. */
export function maximoEscala(formato: string | null, valores: number[]): number {
  return MAXIMOS[formato ?? ""] ?? Math.max(1, ...valores.map((v) => Math.ceil(v)))
}

/** Posición en % de un valor sobre un eje de 0 al máximo. */
export const posicion = (valor: number, maximo: number): number =>
  Math.min(100, Math.max(0, (valor / maximo) * 100))

/** Orden descendente con puesto de competición (1, 1, 3); los valores nulos quedan al final sin puesto. */
export function rankingCompeticion<T>(filas: T[], valor: (fila: T) => number | null): { puesto: number | null; fila: T }[] {
  const ordenadas = [...filas].sort((a, b) => (valor(b) ?? -Infinity) - (valor(a) ?? -Infinity))
  let puesto = 0
  let anterior: number | null = null
  return ordenadas.map((fila, i) => {
    const v = valor(fila)
    if (v == null) return { puesto: null, fila }
    if (v !== anterior) puesto = i + 1
    anterior = v
    return { puesto, fila }
  })
}

/** Etiqueta de estado de matrícula entre paréntesis: «(Ret)». */
export const marcaEstado = (marca: string | null): string => (marca ? `(${marca.replace(/[()]/g, "")})` : "")
