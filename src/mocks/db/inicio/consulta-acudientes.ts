/**
 * Detalle de la consulta de los acudientes del grupo 7°A (H.1.RGR.1b): una fila por estudiante y acudiente, con
 * las semanas con consulta efectiva en las últimas cuatro, la fecha de la última y la situación. Las 8 primeras
 * filas son las del prototipo; las demás, verosímiles. Cuadra con la tarjeta: 20 en 3 o 4 semanas, 5 en 1 o 2
 * semanas y 3 sin consultas (28 acudientes).
 */

export interface ConsultaAcudienteRow {
  estudiante: string
  acudiente: string
  /** Semanas con consulta efectiva en las últimas cuatro (0 a 4). */
  semanas: number
  /** Fecha ISO de la última consulta; null si no consultó. */
  ultima_consulta: string | null
  /** 3_4: 3 o 4 semanas · 1_2: 1 o 2 semanas · SIN: sin consultas. */
  situacion: "3_4" | "1_2" | "SIN"
}

export const CONSULTA_ACUDIENTES_7A: ConsultaAcudienteRow[] = [
  { estudiante: "Sara Gil Moreno", acudiente: "Rosa Moreno", semanas: 4, ultima_consulta: "2026-11-12", situacion: "3_4" },
  { estudiante: "Mateo Díaz Ruiz", acudiente: "Luis Díaz", semanas: 1, ultima_consulta: "2026-10-28", situacion: "1_2" },
  { estudiante: "Luis Pérez Soto", acudiente: "Ana Soto", semanas: 0, ultima_consulta: null, situacion: "SIN" },
  { estudiante: "Ana Ruiz Gómez", acudiente: "Martha Gómez", semanas: 3, ultima_consulta: "2026-11-11", situacion: "3_4" },
  { estudiante: "Tomás Ruiz Gómez", acudiente: "Martha Gómez", semanas: 3, ultima_consulta: "2026-11-11", situacion: "3_4" },
  { estudiante: "Valeria Mora Peña", acudiente: "Pedro Mora", semanas: 2, ultima_consulta: "2026-11-05", situacion: "1_2" },
  { estudiante: "Juan Ríos Vega", acudiente: "Claudia Vega", semanas: 0, ultima_consulta: null, situacion: "SIN" },
  { estudiante: "Camila Torres Ardila", acudiente: "Jorge Torres", semanas: 4, ultima_consulta: "2026-11-12", situacion: "3_4" },
  { estudiante: "Camila Rojas León", acudiente: "Diana León", semanas: 4, ultima_consulta: "2026-11-10", situacion: "3_4" },
  { estudiante: "Andrés Mora Castillo", acudiente: "Gloria Castillo", semanas: 3, ultima_consulta: "2026-11-09", situacion: "3_4" },
  { estudiante: "Valentina Cruz Ospina", acudiente: "Hernán Cruz", semanas: 2, ultima_consulta: "2026-11-03", situacion: "1_2" },
  { estudiante: "Samuel Herrera Díaz", acudiente: "Paula Díaz", semanas: 4, ultima_consulta: "2026-11-12", situacion: "3_4" },
  { estudiante: "Isabella Gómez Rivas", acudiente: "Carlos Gómez", semanas: 4, ultima_consulta: "2026-11-11", situacion: "3_4" },
  { estudiante: "Daniel Castro Peña", acudiente: "Lucía Peña", semanas: 3, ultima_consulta: "2026-11-10", situacion: "3_4" },
  { estudiante: "Mariana López Vargas", acudiente: "Sandra Vargas", semanas: 4, ultima_consulta: "2026-11-12", situacion: "3_4" },
  { estudiante: "Santiago Ramírez Gil", acudiente: "Fernando Ramírez", semanas: 3, ultima_consulta: "2026-11-06", situacion: "3_4" },
  { estudiante: "Gabriela Ortiz Medina", acudiente: "Adriana Medina", semanas: 4, ultima_consulta: "2026-11-12", situacion: "3_4" },
  { estudiante: "Nicolás Vargas Rueda", acudiente: "Óscar Vargas", semanas: 1, ultima_consulta: "2026-10-23", situacion: "1_2" },
  { estudiante: "Sofía Martínez Arias", acudiente: "Liliana Arias", semanas: 4, ultima_consulta: "2026-11-11", situacion: "3_4" },
  { estudiante: "Emilio Sánchez Rojas", acudiente: "Beatriz Rojas", semanas: 3, ultima_consulta: "2026-11-09", situacion: "3_4" },
  { estudiante: "Antonella Jiménez Cano", acudiente: "Ricardo Jiménez", semanas: 4, ultima_consulta: "2026-11-10", situacion: "3_4" },
  { estudiante: "Jerónimo Restrepo Luna", acudiente: "Mónica Luna", semanas: 0, ultima_consulta: null, situacion: "SIN" },
  { estudiante: "Lucía Moreno Paz", acudiente: "Javier Moreno", semanas: 3, ultima_consulta: "2026-11-05", situacion: "3_4" },
  { estudiante: "Martín Aguilar Toro", acudiente: "Elena Toro", semanas: 4, ultima_consulta: "2026-11-12", situacion: "3_4" },
  { estudiante: "Salomé Quintero Ríos", acudiente: "Andrea Ríos", semanas: 2, ultima_consulta: "2026-11-04", situacion: "1_2" },
  { estudiante: "Felipe Navarro Cruz", acudiente: "Rodrigo Navarro", semanas: 3, ultima_consulta: "2026-11-11", situacion: "3_4" },
  { estudiante: "Manuela Salazar Vélez", acudiente: "Natalia Vélez", semanas: 4, ultima_consulta: "2026-11-12", situacion: "3_4" },
  { estudiante: "Tomás Giraldo Mejía", acudiente: "Esteban Giraldo", semanas: 3, ultima_consulta: "2026-11-10", situacion: "3_4" },
]
