

export const DEFAULT_SUBJECT_COLOR = "#64748b"

export interface Day {
  id: string
  label: string
  weekday: number
  dayId: number
}

export const DAYS: Day[] = [
  { id: "dom", label: "DOMINGO", weekday: 1, dayId: 278 },
  { id: "lun", label: "LUNES", weekday: 2, dayId: 272 },
  { id: "mar", label: "MARTES", weekday: 3, dayId: 273 },
  { id: "mie", label: "MIÉRCOLES", weekday: 4, dayId: 274 },
  { id: "jue", label: "JUEVES", weekday: 5, dayId: 275 },
  { id: "vie", label: "VIERNES", weekday: 6, dayId: 276 },
  { id: "sab", label: "SÁBADO", weekday: 7, dayId: 277 },
]

export interface JornadaBreak {
  label?: string
  startTime: string
  endTime: string
}

export interface Jornada {
  startTime: string
  endTime: string
  blocksCount: number | null
  breaks: JornadaBreak[]
}

export const DEFAULT_JORNADA: Jornada = {
  startTime: "06:45",
  endTime: "12:45",
  blocksCount: 6,
  breaks: [
    { label: "Recreo", startTime: "08:15", endTime: "09:00" },
    { label: "Refrigerio", startTime: "10:30", endTime: "11:15" },
  ],
}

