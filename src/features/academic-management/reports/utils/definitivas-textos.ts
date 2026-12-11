const plural = (n: number, singular: string, pluralForma: string) => `${n} ${n === 1 ? singular : pluralForma}`

/** LIS.3a: estudiantes devueltos por el guardado y asignaturas distintas guardadas; sin detalle, los de la vista previa. */
export function contarGuardadas(
  filas: { detalle: { asignatura: string; resultado: string }[] }[],
  respaldo: { estudiantes: number; asignaturas: number },
): { estudiantes: number; asignaturas: number } {
  const asignaturas = new Set(
    filas.flatMap((f) => f.detalle.filter((d) => d.resultado === "guardada").map((d) => d.asignatura)),
  ).size
  return {
    estudiantes: filas.length > 0 ? filas.length : respaldo.estudiantes,
    asignaturas: asignaturas > 0 ? asignaturas : respaldo.asignaturas,
  }
}

/** DEF.1/DEF.2: el botón cuenta las notas que quedarán Sin calificar. */
export function textoBotonGuardarDefinitivas(sinCalificar: number): string {
  if (sinCalificar <= 0) return "Guardar definitivas"
  return `Guardar definitivas con ${plural(sinCalificar, "nota", "notas")} Sin calificar`
}

/** LIS.3a. */
export function mensajeDefinitivasGuardadas(input: {
  grupo: string
  periodo: string
  estudiantes: number
  asignaturas: number
}): string {
  return `Definitivas de ${input.grupo} · ${input.periodo} guardadas: ${plural(input.estudiantes, "estudiante", "estudiantes")} y ${plural(input.asignaturas, "asignatura", "asignaturas")}.`
}

/** DEF.1: «Hay 1 solicitud de aprobación pendiente en 6°A (Taller de fracciones · Aritmética).» */
export function textoSolicitudesPendientes(
  grupo: string,
  solicitudes: { actividadOSesion: string; asignatura: string }[],
): string {
  const detalle = solicitudes.map((s) => `${s.actividadOSesion} · ${s.asignatura}`).join("; ")
  const cuantas =
    solicitudes.length === 1
      ? "1 solicitud de aprobación pendiente"
      : `${solicitudes.length} solicitudes de aprobación pendientes`
  return `Hay ${cuantas} en ${grupo} (${detalle}).`
}

/** PEN.1: el conteo del aviso por período finalizado. */
export function textoAvisoPendientes(r: { responsables: number; grupos: number }): string {
  const quienes =
    r.responsables === 1 ? "1 Responsable de enseñanza tiene" : `${r.responsables} Responsables de enseñanza tienen`
  return `${quienes} asignaturas sin actividades o resultados pendientes de registrar en ${plural(r.grupos, "grupo", "grupos")}. Si se guardan las definitivas, esas notas quedarán Sin calificar.`
}
