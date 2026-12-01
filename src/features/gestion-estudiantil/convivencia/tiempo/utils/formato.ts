/** Fecha `YYYY-MM-DD` del servidor como «3 nov» (sin pasar por UTC, que corre el día). */
export function diaCorto(fecha: string): string {
  const [a, m, d] = fecha.slice(0, 10).split("-").map(Number)
  return new Date(a, m - 1, d).toLocaleDateString("es-CO", { day: "numeric", month: "short" }).replace(".", "")
}

export const semanaDel = (fecha: string) => `Semana del ${diaCorto(fecha)}`

/** Días del mapa de calor en el orden en que se dibujan (lunes primero); `dia` 1 = domingo. */
export const DIAS_MAPA: Array<{ dia: number; nombre: string; corto: string }> = [
  { dia: 2, nombre: "Lunes", corto: "Lun" },
  { dia: 3, nombre: "Martes", corto: "Mar" },
  { dia: 4, nombre: "Miércoles", corto: "Mié" },
  { dia: 5, nombre: "Jueves", corto: "Jue" },
  { dia: 6, nombre: "Viernes", corto: "Vie" },
  { dia: 7, nombre: "Sábado", corto: "Sáb" },
  { dia: 1, nombre: "Domingo", corto: "Dom" },
]

const hh = (h: number) => `${String(h).padStart(2, "0")}:00`

/** Franja de dos horas que empieza en `inicio`: «08:00 a 10:00». */
export const rotuloFranja = (inicio: number) => `${hh(inicio)} a ${hh((inicio + 2) % 24)}`
