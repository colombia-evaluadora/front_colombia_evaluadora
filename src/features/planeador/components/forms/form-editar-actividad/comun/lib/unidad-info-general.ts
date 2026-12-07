import type { MetodoCalculo, UnidadTematica } from "@/features/planeador/api/types/unidad-tematica"

export interface DatosUnidadRapida {
  nombre: string
  contenidos: string[]
  objetivos: string[]
  descripcion: string
  enunciadosDba: { id: number; text: string }[]
  metodoCalculo: MetodoCalculo
  gradoId: number | undefined
  grado: string
  asignaturaId: number | undefined
  asignatura: string
}

/** «Información general» de una unidad creada al vuelo; el resto se completa editando la unidad. */
export function infoGeneralUnidad(data: DatosUnidadRapida) {
  return {
    nombre: data.nombre,
    area: "",
    enfoquePedagogico: "Evaluativo" as const,
    status: "programada" as const,
    fechaInicio: "",
    fechaFin: "",
    descripcion: data.descripcion,
    objetivos: data.objetivos,
    // El popover no ofrece título por sección: se guardan sin título.
    contenidos: data.contenidos.map((descripcion) => ({ descripcion })),
    metodoCalculo: data.metodoCalculo,
    grado: data.grado,
    asignatura: data.asignatura,
    gradoId: data.gradoId,
    asignaturaId: data.asignaturaId,
    enunciadosDba: data.enunciadosDba,
  }
}

/** Une las unidades del query con las creadas al vuelo que el query aún no trae (dedupe por `id`). */
export function unirUnidadesCreadas(reales: UnidadTematica[], creadas: UnidadTematica[]): UnidadTematica[] {
  return [...reales, ...creadas.filter((creada) => !reales.some((real) => real.id === creada.id))]
}
