/** Filtros de la lista de estudiantes del desglose (H.1.IND.3): ids como texto, `""` = todas o todos. */
export interface FiltrosEstudiantes {
  sede: string
  grado: string
}

export const FILTROS_ESTUDIANTES_VACIOS: FiltrosEstudiantes = { sede: "", grado: "" }

interface Opcion {
  value: string
  label: string
}

export const aOpciones = (lista: { id: number; nombre: string }[] = []): Opcion[] =>
  lista.map((o) => ({ value: String(o.id), label: o.nombre }))

export const filtrosEstudiantes = (sede: number | null, grado: number | null): FiltrosEstudiantes => ({
  sede: sede ? String(sede) : "",
  grado: grado ? String(grado) : "",
})

/** Membrete del Exportar: la celda, lo buscado y la Sede y el Grado elegidos. */
export function membreteEstudiantes(titulo: string | undefined, texto: string, filtros: FiltrosEstudiantes, sedes: Opcion[], grados: Opcion[]) {
  const nombre = (opciones: Opcion[], valor: string) => opciones.find((o) => o.value === valor)?.label
  return [
    titulo,
    texto && `Buscar: ${texto}`,
    filtros.sede && `Sede: ${nombre(sedes, filtros.sede)}`,
    filtros.grado && `Grado: ${nombre(grados, filtros.grado)}`,
  ]
    .filter(Boolean)
    .join(" · ")
}
