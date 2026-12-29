import type { useRecuperacionConfigQuery } from "@/features/planeador/api/query/use-configuracion-actividad-query"
import type { OpcionEstudiante } from "@/features/planeador/components/forms/form-editar-actividad/comun/components/estudiantes-actividad-selector"

type ConfigRecuperacion = NonNullable<ReturnType<typeof useRecuperacionConfigQuery>["data"]>

/** `grupo_codigo` viene `null` en los datos reales: se prioriza `grupo_nombre`. */
export function grupoLabel(grupo: { grupoCodigo: string; grupoNombre: string }): string {
  return grupo.grupoCodigo || grupo.grupoNombre
}

/** «A y B» / «A, B y C». */
export function unirConY(nombres: string[]): string {
  if (nombres.length <= 1) return nombres.join("")
  return `${nombres.slice(0, -1).join(", ")} y ${nombres[nombres.length - 1]}`
}

/** Comparación tolerante (trim + mayúsculas). */
export function mismoNombre(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase()
}

interface GrupoDocente {
  grupoId: number
  gradoId: number
  gradoNombre: string
  grupoCodigo: string
  grupoNombre: string
}
interface ParGradoAsignatura {
  gradoId: number
  gradoNombre: string
  asignaturaId: number
  asignaturaNombre: string
}

export interface EstadoContexto {
  gradoId: number | undefined
  grupoId: number | undefined
  asignaturaId: number | undefined
  grado: string
  asignatura: string
}

/**
 * El detalle real no trae `fk_tgrado`: se resuelve cruzando `grupoId` con `docentes/grupos`, o por asignatura
 * con `docentes/grado-asignatura`, o por nombres (alta desde una Unidad sin ids reales). Devuelve los campos del
 * form a completar, o `null` si no hay nada que completar.
 */
export function completarContexto(
  estado: EstadoContexto,
  docenteGrupos: GrupoDocente[],
  gradoGrupos: { grupoId: number; grupoCodigo: string }[],
  docenteGradoAsignatura: ParGradoAsignatura[],
): Record<string, unknown> | null {
  const { gradoId, grupoId, asignaturaId, grado, asignatura } = estado
  // `gradoId` ya resuelto: solo falta `grupoId`. Con varios grupos del grado se deja elegir (Regla 23).
  if (gradoId != null) {
    if (grupoId != null) return null
    const delGrado = docenteGrupos.filter((g) => g.gradoId === gradoId)
    if (delGrado.length > 1) return null
    const combo = delGrado[0]
    if (combo) return { grupoId: combo.grupoId, grupo: grupoLabel(combo) }
    // Sin grupos del docente en este grado: el del establecimiento, si es único.
    if (gradoGrupos.length === 1) return { grupoId: gradoGrupos[0].grupoId, grupo: gradoGrupos[0].grupoCodigo }
    return null
  }
  if (grupoId != null) {
    const combo = docenteGrupos.find((g) => g.grupoId === grupoId)
    if (combo) return { gradoId: combo.gradoId, grado: combo.gradoNombre }
  }
  if (asignaturaId != null) {
    const par = docenteGradoAsignatura.find((p) => p.asignaturaId === asignaturaId)
    if (par) return { gradoId: par.gradoId, grado: par.gradoNombre }
  }
  if (grado && asignatura) {
    const par = docenteGradoAsignatura.find(
      (p) => mismoNombre(p.gradoNombre, grado) && mismoNombre(p.asignaturaNombre, asignatura),
    )
    if (par) {
      const delGrado = docenteGrupos.filter((g) => g.gradoId === par.gradoId)
      const combo = delGrado.length === 1 ? delGrado[0] : undefined
      return {
        gradoId: par.gradoId,
        asignaturaId: par.asignaturaId,
        ...(combo ? { grupoId: combo.grupoId, grupo: grupoLabel(combo) } : {}),
      }
    }
  }
  return null
}

/** Opciones del selector de estudiantes en una recuperación, según su modalidad (FRM.2, FRM.3 y FRM.4). */
export function opcionesEstudiantesRecuperacion(
  modo: string,
  config: ConfigRecuperacion | undefined,
): OpcionEstudiante[] {
  if (modo === "PERIODO") {
    return (config?.candidatosNivelacion ?? []).map((c) => ({
      id: c.pkTmatricula,
      nombre: c.estudiante,
      deshabilitado: !c.habilitado,
      motivo: c.motivoDeshabilitado ?? undefined,
      etiquetas: [
        { texto: c.indicador, tono: c.debeNivelar ? ("warning" as const) : ("muted" as const) },
        ...(c.enOtraRecuperacion ? [{ texto: "En otra recuperación", tono: "info" as const }] : []),
      ],
    }))
  }
  if (modo === "NOTA_FINAL") {
    return (config?.candidatosHabilitacion ?? []).map((c) => ({
      id: c.pkTmatricula,
      nombre: c.estudiante,
      deshabilitado: !c.habilitado,
      motivo: c.motivoDeshabilitado ?? undefined,
      detalle: c.notaFinal != null ? `Nota final ${String(c.notaFinal).replace(".", ",")}` : undefined,
      etiquetas: c.reprobadaPorInasistencia
        ? [{ texto: "Reprobada por inasistencia", tono: "warning" as const }]
        : [
            { texto: c.indicador, tono: c.debeNivelar ? ("warning" as const) : ("muted" as const) },
            ...(c.recuperacionEnCurso ? [{ texto: "En otra recuperación", tono: "info" as const }] : []),
          ],
    }))
  }
  if (modo === "ACTIVIDAD") {
    return (config?.origen?.estudiantes ?? []).map((e) => ({
      id: e.pkTmatricula,
      nombre: e.estudiante,
      deshabilitado: !e.habilitado,
      motivo: e.motivoDeshabilitado ?? undefined,
      etiquetas: [
        ...(e.resultado
          ? [{ texto: e.resultado, tono: e.resultado === "Aprobatoria" ? ("success" as const) : ("destructive" as const) }]
          : []),
        ...(e.recuperacionEnCurso ? [{ texto: "En otra recuperación", tono: "info" as const }] : []),
      ],
    }))
  }
  return []
}

/**
 * Resultado de elegir estudiantes en el selector: en recuperación la lista va tal cual; fuera de ella, todos los
 * del grupo principal equivalen a «todo el grupo» (un solo significado para «todos»).
 */
export function seleccionEstudiantes(
  ids: number[],
  esRecuperacion: boolean,
  idsPrincipal: number[],
): { matriculasIds: number[]; asignarTodoElGrupo: boolean } {
  if (esRecuperacion) return { matriculasIds: ids, asignarTodoElGrupo: false }
  const propios = ids.filter((id) => idsPrincipal.includes(id))
  if (idsPrincipal.length > 0 && propios.length === idsPrincipal.length) {
    return { matriculasIds: [], asignarTodoElGrupo: true }
  }
  return { matriculasIds: propios, asignarTodoElGrupo: false }
}
