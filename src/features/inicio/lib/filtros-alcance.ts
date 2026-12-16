import type { FiltrosDisponibles, FiltrosInicio, OpcionFiltro } from "@/features/inicio/api/types/inicio"

const enOpciones = (valor: number | null, opciones: OpcionFiltro[] | null) =>
  valor != null && opciones?.some((o) => o.id === valor) ? valor : null

/** Una URL vieja (de otro rol o sesión) puede traer ids fuera del alcance: el back los rechaza, así que valen «Todos». */
export const filtrosEnAlcance = (f: FiltrosInicio, d: FiltrosDisponibles): FiltrosInicio => ({
  ...f,
  establecimiento: enOpciones(f.establecimiento, d.establecimiento),
  sede: enOpciones(f.sede, d.sede),
  jornada: enOpciones(f.jornada, d.jornada),
  nivelEducativo: enOpciones(f.nivelEducativo, d.nivelEducativo),
  gradoGrupo: enOpciones(f.gradoGrupo, d.gradoGrupo),
})
