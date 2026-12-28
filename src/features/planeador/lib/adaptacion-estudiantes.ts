import type { Actividad, Adaptacion } from "@/features/planeador/api/types/actividad"

/**
 * Regla 47 / Bloque 6: los estudiantes de una adaptación "Estudiantes
 * específicos" salen de los estudiantes DE LA ACTIVIDAD, nunca del roster
 * completo del grupo — `fn_actividad_validar_adaptacion_estudiantes` (sso
 * V496.1) rechaza con 23503 cualquier `pk_tmatricula` que no tenga fila
 * activa en `TACTIVIDAD_ESTUDIANTE` de esa actividad. Con
 * `asignarTodoElGrupo` la actividad es de todo el grupo, así que vale
 * cualquier matrícula; si no, solo las de `matriculasIds`.
 */
export function esEstudianteDeLaActividad(
  { asignarTodoElGrupo, matriculasIds }: Pick<Actividad, "asignarTodoElGrupo" | "matriculasIds">,
  matriculaId: number,
): boolean {
  return asignarTodoElGrupo || matriculasIds.includes(matriculaId)
}

/** Regla 48: de los estudiantes que se van a quitar, los que tienen adaptaciones. */
export function quitadosConAdaptacion(adaptaciones: Adaptacion[], antes: number[], despues: number[]): number[] {
  const quedan = new Set(despues)
  const conAdaptacion = new Set(adaptaciones.flatMap((a) => a.estudiantesIds))
  return antes.filter((id) => !quedan.has(id) && conAdaptacion.has(id))
}

/** Saca a esos estudiantes de las adaptaciones; la que se queda sin nadie se elimina. */
export function sinEstudiantesEnAdaptaciones(adaptaciones: Adaptacion[], quitados: number[]): Adaptacion[] {
  const fuera = new Set(quitados)
  return adaptaciones.flatMap((a) => {
    const estudiantesIds = a.estudiantesIds.filter((id) => !fuera.has(id))
    if (estudiantesIds.length === a.estudiantesIds.length) return [a]
    return estudiantesIds.length ? [{ ...a, estudiantesIds }] : []
  })
}

/**
 * Quita de cada adaptación los estudiantes que ya no están en la actividad
 * (el docente los sacó de "Estudiantes de la {rótulo}" después de marcarlos
 * en la adaptación). Sin esto el `PUT .../adaptaciones` arrastraba ids
 * viejos y el backend rechazaba TODO el guardado de adaptaciones.
 */
export function adaptacionesConEstudiantesDeLaActividad(
  values: Pick<Actividad, "asignarTodoElGrupo" | "matriculasIds" | "adaptaciones">,
): Adaptacion[] {
  return values.adaptaciones.map((adaptacion) => ({
    ...adaptacion,
    estudiantesIds: adaptacion.estudiantesIds.filter((id) => esEstudianteDeLaActividad(values, id)),
  }))
}
