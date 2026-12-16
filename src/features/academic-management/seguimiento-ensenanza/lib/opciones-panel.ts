import type {
  OpcionesSeguimiento,
  OpcionSeguimiento,
  SeguimientoPanel,
} from "@/features/academic-management/seguimiento-ensenanza/api/types"

/** Períodos de `/opciones` que ofrece el filtro de la agenda: los de la sede del Responsable, o todos si no se conoce. Con fechas, el calendario salta al elegirlo. */
export function periodosDeSede(
  periodos: OpcionSeguimiento[],
  sede: number | undefined,
): Array<{ id: number; nombre: string; startDate?: string; endDate?: string }> {
  return periodos
    .filter((p) => sede == null || p.sede === String(sede))
    .map((p) => ({
      id: Number(p.value),
      nombre: p.label,
      startDate: p.inicio || undefined,
      endDate: p.fin || undefined,
    }))
}

export interface OpcionesPanel {
  sedes: OpcionSeguimiento[]
  jornadas: OpcionSeguimiento[]
  grupos: OpcionSeguimiento[]
  asignaturas: OpcionSeguimiento[]
  periodos: OpcionSeguimiento[]
}

/** Opciones que ofrece el panel según lo elegido: grupos y períodos de la sede, grupos de la jornada. */
export function opcionesDelPanel(opciones: OpcionesSeguimiento, borrador: SeguimientoPanel): OpcionesPanel {
  const delaSede = <T extends OpcionSeguimiento>(o: T) => !borrador.sede || o.sede === borrador.sede
  const grupos = opciones.grupos.filter((g) => delaSede(g) && (!borrador.jornada || g.jornada === borrador.jornada))
  const jornadasDeLaSede = new Set(opciones.grupos.filter(delaSede).map((g) => g.jornada))
  return {
    sedes: opciones.sedes,
    jornadas: borrador.sede ? opciones.jornadas.filter((j) => jornadasDeLaSede.has(j.value)) : opciones.jornadas,
    grupos,
    asignaturas: opciones.asignaturas,
    periodos: opciones.periodos.filter(delaSede),
  }
}
