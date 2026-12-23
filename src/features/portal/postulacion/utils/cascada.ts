import type {
  ConvocatoriaOpciones,
  CupoConvocatoria,
  OpcionesPostulacion,
} from "@/features/portal/postulacion/api/types"

/** Lo elegido en la cascada Establecimiento → especialidad → cupo (ids como texto, "" sin elegir). */
export interface SeleccionCupo {
  convocatoriaId: string
  especialidadId: string
  cupoId: string
}

export const cuposDe = (c: ConvocatoriaOpciones | undefined, especialidadId: string) =>
  c?.cupos.filter((q) => String(q.especialidadId) === especialidadId) ?? []

const unico = (cupos: CupoConvocatoria[]) => (cupos.length === 1 ? String(cupos[0].id) : "")

/**
 * Con un cupo actual (Cambiar cupo) abre en él; si no, deja elegido lo que no ofrece duda: el único
 * establecimiento, la especialidad de la matrícula principal y el único cupo de esa especialidad.
 */
export function seleccionInicial(
  opciones: OpcionesPostulacion,
  cupoActual: number | null,
): SeleccionCupo {
  const conCupo = cupoActual
    ? opciones.convocatorias.find((c) => c.cupos.some((q) => q.id === cupoActual))
    : undefined
  const convocatoria =
    conCupo ?? (opciones.convocatorias.length === 1 ? opciones.convocatorias[0] : undefined)
  if (!convocatoria) return { convocatoriaId: "", especialidadId: "", cupoId: "" }

  const actual = conCupo?.cupos.find((q) => q.id === cupoActual)
  const principal = convocatoria.especialidades.find(
    (e) => e.id === opciones.especialidadPrincipalId,
  )
  const especialidadId = actual ? String(actual.especialidadId) : principal ? String(principal.id) : ""
  return {
    convocatoriaId: String(convocatoria.id),
    especialidadId,
    cupoId: actual ? String(actual.id) : especialidadId ? unico(cuposDe(convocatoria, especialidadId)) : "",
  }
}

/** Al cambiar un nivel se vacían los siguientes; un cupo único de la nueva especialidad queda elegido. */
export function elegirEspecialidad(
  convocatoria: ConvocatoriaOpciones | undefined,
  s: SeleccionCupo,
  especialidadId: string,
): SeleccionCupo {
  return { ...s, especialidadId, cupoId: unico(cuposDe(convocatoria, especialidadId)) }
}

export const elegirConvocatoria = (convocatoriaId: string): SeleccionCupo => ({
  convocatoriaId,
  especialidadId: "",
  cupoId: "",
})
