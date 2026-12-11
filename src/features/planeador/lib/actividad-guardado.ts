import type { InstrumentoActividadParaForm } from "@/features/planeador/api/query/use-instrumento-actividad-form-query"
import type { SetEstudiantesResult } from "@/features/planeador/api/mutations/set-estudiantes-actividad"
import type { Actividad } from "@/features/planeador/api/types/actividad"
import type { UnidadTematica } from "@/features/planeador/api/types/unidad-tematica"
import { crearActividadVacia } from "@/features/planeador/lib/empty-actividad"
import {
  ROTULOS_POR_DEFECTO,
  capitalizar,
  conArticulo,
  conDemostrativo,
  concordancia,
  deConArticulo,
  pronombre,
} from "@/features/planeador/components/forms/form-editar-actividad/comun/lib/rotulos-texto"

/** Resumen de afectadosAdaptacion/avisosPiar (Reglas 46/48) para el aviso de éxito: NoticeProvider muestra uno solo. */
export function construirAvisoEstudiantes(resultado: SetEstudiantesResult, rotulo = ROTULOS_POR_DEFECTO.actividad): string {
  const partes: string[] = []
  if (resultado.afectadosAdaptacion.length > 0) {
    const nombres = resultado.afectadosAdaptacion.map((a) => a.estudiante).join(", ")
    partes.push(`Al salir ${deConArticulo(rotulo)}, ${nombres} también salió(salieron) de una o más adaptaciones curriculares.`)
  }
  if (resultado.avisosPiar.length > 0) {
    const nombres = resultado.avisosPiar.map((a) => a.estudiante).join(", ")
    partes.push(`${nombres} tiene(n) discapacidad registrada y no quedó(quedaron) en ${conDemostrativo(rotulo)}.`)
  }
  return partes.length > 0 ? ` ${partes.join(" ")}` : ""
}

/** FRM.7: el backend no deja quitar a un estudiante con registro de aplicación de una adaptación. */
export function esErrorQuitarEstudianteConAplicacion(detalle: string): boolean {
  return /registro de aplicaci[oó]n de una adaptaci[oó]n/i.test(detalle)
}

/**
 * FRM.7: texto literal del bloqueo cuando se quita a un estudiante con registro de aplicación (antes de
 * guardar), o `null` si no se quita a ninguno. Con «todo el grupo» nadie sale.
 */
export function mensajeQuitarEstudianteConRegistro(
  valores: Pick<Actividad, "matriculasIds" | "asignarTodoElGrupo">,
  conRegistro: { matriculaId: number; nombre: string }[] | undefined,
  rotulo = ROTULOS_POR_DEFECTO.actividad,
): string | null {
  if (valores.asignarTodoElGrupo) return null
  const quitados = (conRegistro ?? []).filter((e) => !valores.matriculasIds.includes(e.matriculaId))
  if (quitados.length === 0) return null
  return quitados
    .map(
      (e) =>
        `${e.nombre} tiene un registro de aplicación de una adaptación de ${conDemostrativo(rotulo)}. Para quitar al estudiante, trate primero ese registro en Seguimiento de adaptaciones.`,
    )
    .join(" ")
}

/** Aviso de materiales «Archivo» omitidos al guardar (actividad ya existente). */
export function avisoRecursosOmitidos(recursosOmitidos: string[]): string {
  return recursosOmitidos.length > 0
    ? ` No se guardaron estos materiales de tipo "Archivo" (sin un archivo cargado): ${recursosOmitidos.join(", ")}.`
    : ""
}

/** Fragmento de fallo de la alta cuando hay materiales «Archivo» omitidos. */
export function falloRecursosOmitidos(recursosOmitidos: string[]): string {
  return `estos materiales de tipo "Archivo", porque no tenían un archivo cargado: ${recursosOmitidos.join(", ")}`
}

/** Mensaje de la alta cuando la actividad se creó pero parte de la saga falló. */
export function mensajeCreadaConFallos(fallos: string[], rotulo = ROTULOS_POR_DEFECTO.actividad): string {
  return `${capitalizar(conArticulo(rotulo))} se creó, pero no se pudo guardar ${fallos.join("; ni ")}. Revísa${pronombre(rotulo)} y vuelve a guardar.`
}

/** Mensaje de éxito de la alta. */
export function mensajeCreada(rotulo = ROTULOS_POR_DEFECTO.actividad): string {
  return `${rotulo} cread${concordancia(rotulo)} correctamente.`
}

/** Aviso de solo lectura por falta de permiso. */
export function mensajeSinPermisoEditar(rotulo = ROTULOS_POR_DEFECTO.actividad): string {
  return `Tu usuario puede consultar ${conDemostrativo(rotulo)}, pero no tiene permiso para modificar${pronombre(rotulo)}.`
}

/** Frase de la edición cuando el PUT ya guardó los datos pero un paso posterior falló. */
export function mensajeDatosGuardadosConFallo(fallo: string, rotulo = ROTULOS_POR_DEFECTO.actividad): string {
  return `Se guardaron los datos ${deConArticulo(rotulo)}, pero no se pudo guardar ${fallo}`
}

/** Mensaje de éxito de la edición: el `aviso` del PUT (Regla 38) y los avisos de estudiantes/materiales se suman. */
export function mensajeActividadActualizada(
  avisoPut: string | undefined,
  avisoEstudiantes: string,
  avisoRecursos: string,
  rotulo = ROTULOS_POR_DEFECTO.actividad,
): string {
  return `${rotulo} actualizad${concordancia(rotulo)} correctamente.${avisoPut ? ` ${avisoPut}` : ""}${avisoEstudiantes}${avisoRecursos}`
}

/** Valores iniciales de la alta: unidad preseleccionada (con ids, evita el cruce por nombre) y fechas del calendario. */
export function crearActividadInicial(
  unidad: UnidadTematica | undefined,
  fechaInicio?: string,
  fechaCierre?: string,
): Actividad {
  let base = crearActividadVacia()
  if (unidad) {
    base = {
      ...base,
      grado: unidad.grado,
      asignatura: unidad.asignatura,
      gradoId: unidad.gradoId,
      asignaturaId: unidad.asignaturaId,
      unidad: { id: unidad.id, nombre: unidad.nombre },
    }
  }
  if (fechaInicio) base = { ...base, fechaInicio }
  if (fechaCierre) base = { ...base, fechaCierre }
  return base
}

/**
 * Actividad + instrumento guardado, listo para `defaultValues`. El spread superficial pisaba
 * requiereArchivo/requiereRespuestaTexto/descripcion reales con placeholders del instrumento.
 */
export function combinarActividadConInstrumento(
  actividad: Actividad | undefined,
  instrumentoForm: InstrumentoActividadParaForm | undefined,
): Actividad | undefined {
  if (!actividad || (actividad.esEvaluativa && !instrumentoForm)) return undefined
  return {
    ...actividad,
    ...(instrumentoForm ?? {}),
    instrumentoPersonalizado: {
      ...(instrumentoForm?.instrumentoPersonalizado ?? actividad.instrumentoPersonalizado),
      requiereArchivo: actividad.instrumentoPersonalizado.requiereArchivo,
      requiereRespuestaTexto: actividad.instrumentoPersonalizado.requiereRespuestaTexto,
      descripcion: actividad.instrumentoPersonalizado.descripcion,
    },
  }
}
