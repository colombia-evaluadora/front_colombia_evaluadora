import {
  articuloDefinidoRotulo,
  articuloIndefinidoRotulo,
  demostrativoRotulo,
  pluralizarRotulo,
  deArticuloRotulo,
  terminacionRotulo,
} from "@/features/academic-management/commons/utils/rotulos"

/** Rótulos del referente vigente que usa el formulario de actividad. */
export interface RotulosReferente {
  /** `INSTRUMENTO` del referente: «Unidad temática», «Proyecto pedagógico»… */
  unidad: string
  unidadPlural: string
  /** `ROTULO_EJECUCION`: «Actividad», «Experiencia»… */
  actividad: string
  actividadPlural: string
  /** `ROTULO_AREA`: «Asignatura», «Dimensiones»… */
  area: string
  /** `NIVEL_1_ETIQUETA` (enunciado/DBA). */
  nivel1: string
  /** `NIVEL_2_ETIQUETA` (evidencia). */
  nivel2: string
}

/** Valores mientras carga el referente o si no hay ninguno aplicable. */
export const ROTULOS_POR_DEFECTO: RotulosReferente = {
  unidad: "Unidad temática",
  unidadPlural: "Unidades temáticas",
  actividad: "Actividad",
  actividadPlural: "Actividades",
  area: "Asignatura",
  nivel1: "Enunciado",
  nivel2: "Evidencia",
}

/** Plural en minúscula para mitad de frase: «evidencia» → «evidencias». */
export function plural(rotulo: string): string {
  return enMinuscula(pluralizarRotulo(rotulo))
}

/** Mitad de frase: «actividad», «Proyecto pedagógico» → «proyecto pedagógico». */
export function enMinuscula(rotulo: string): string {
  return rotulo.charAt(0).toLowerCase() + rotulo.slice(1)
}

/** Inicio de frase o etiqueta: «evidencias» → «Evidencias». */
export function capitalizar(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

/** «la actividad» / «el proyecto». */
export function conArticulo(rotulo: string): string {
  return `${articuloDefinidoRotulo(rotulo)} ${enMinuscula(rotulo)}`
}

/** «de la actividad» / «del proyecto». */
export function deConArticulo(rotulo: string): string {
  return `${deArticuloRotulo(rotulo)} ${enMinuscula(rotulo)}`
}

/** «una actividad» / «un proyecto». */
export function conIndefinido(rotulo: string): string {
  return `${articuloIndefinidoRotulo(rotulo)} ${enMinuscula(rotulo)}`
}

/** «esta actividad» / «este proyecto». */
export function conDemostrativo(rotulo: string): string {
  return `${demostrativoRotulo(rotulo)} ${enMinuscula(rotulo)}`
}

/** Pronombre átono de objeto directo: «la» / «lo» («márquela» / «márquelo»). */
export function pronombre(rotulo: string): "la" | "lo" {
  return articuloDefinidoRotulo(rotulo) === "la" ? "la" : "lo"
}

/** «todas las actividades» / «todos los proyectos». */
export function todosLos(rotulo: string): string {
  return `${articuloDefinidoRotulo(rotulo) === "la" ? "todas las" : "todos los"} ${plural(rotulo)}`
}

/** «a» / «o»: concordancia de participios («creada» / «creado»). */
export function concordancia(rotulo: string): "a" | "o" {
  return terminacionRotulo(rotulo)
}

/** Arma los rótulos con lo que haya llegado; lo ausente cae al valor por defecto. */
export function armarRotulos(parcial: {
  unidad?: string | null
  actividad?: string | null
  actividadPlural?: string | null
  unidadPlural?: string | null
  area?: string | null
  nivel1?: string | null
  nivel2?: string | null
}): RotulosReferente {
  const d = ROTULOS_POR_DEFECTO
  return {
    unidad: parcial.unidad || d.unidad,
    unidadPlural: parcial.unidadPlural || d.unidadPlural,
    actividad: parcial.actividad || d.actividad,
    actividadPlural: parcial.actividadPlural || d.actividadPlural,
    area: parcial.area || d.area,
    nivel1: parcial.nivel1 || d.nivel1,
    nivel2: parcial.nivel2 || d.nivel2,
  }
}
