import type {
  SolicitudAprobacionAsistencia,
  TipoAsistencia,
} from "@/features/academic-management/asistencia/api/types/asistencia"
import { etiquetaBloques } from "@/features/academic-management/asistencia/api/ui-mappings"

/** Qué estado representa a la clase, como en Seguimiento: la tardanza manda sobre la inasistencia. */
const PRIORIDAD_TIPO: Record<TipoAsistencia, number> = { 5: 1, 6: 2, 2: 3, 3: 4, 1: 5 }

export function tipoDe(valor: string | number | null | undefined): TipoAsistencia | null {
  return valor == null || valor === "" ? null : (Number(valor) as TipoAsistencia)
}

function masRelevante(tipos: (TipoAsistencia | null)[]): TipoAsistencia | null {
  return [...tipos].sort((a, b) => (a != null ? PRIORIDAD_TIPO[a] : 99) - (b != null ? PRIORIDAD_TIPO[b] : 99))[0]
}

/** El anterior y lo que queda si se aprueba (un campo ausente en la propuesta no cambia). */
function estados(s: SolicitudAprobacionAsistencia) {
  const anterior = tipoDe(s.valor_anterior?.tipoAsistencia)
  const propuesto = tipoDe(s.valor_propuesto?.tipoAsistencia) ?? anterior
  // La planilla diaria (TASISTENCIA_DIARIA) también justifica sin archivo; su propuesta es el reemplazo completo.
  const diaria = s.tabla_objeto === "TASISTENCIA_DIARIA"
  const soporteAntes = s.valor_anterior?.soporteArchivo != null || Boolean(s.valor_anterior?.justificacion?.texto)
  const soporteDespues = diaria
    ? s.valor_propuesto?.soporteArchivo != null || Boolean(s.valor_propuesto?.justificacion?.texto)
    : s.valor_propuesto?.limpiarArchivo
      ? false
      : s.valor_propuesto?.soporteArchivo != null || soporteAntes
  return { anterior, propuesto, soporteAntes, soporteDespues }
}

/** Un cambio por estudiante: los bloques de la misma clase se muestran una sola vez (A.2.APR.3). */
export interface CambioEstudiante {
  fkMatricula: number | null
  estudiante: string
  bloques: string | null
  anterior: TipoAsistencia | null
  propuesto: TipoAsistencia | null
  soporteAntes: boolean
  soporteDespues: boolean
  /** Motivo de la corrección que escribió el Responsable de enseñanza (Regla 77). */
  motivo: string | null
  ids: number[]
}

export function agruparPorEstudiante(solicitudes: SolicitudAprobacionAsistencia[]): CambioEstudiante[] {
  const porEstudiante = new Map<string, SolicitudAprobacionAsistencia[]>()
  for (const s of solicitudes) {
    const clave = String(s.fk_tmatricula ?? s.estudiante)
    porEstudiante.set(clave, [...(porEstudiante.get(clave) ?? []), s])
  }
  return [...porEstudiante.values()]
    .map((grupo) => {
      const e = grupo.map(estados)
      const bloques = grupo
        .map((s) => s.bloque ?? s.valor_anterior?.bloque)
        .filter((b): b is number => b != null)
        .sort((a, b) => a - b)
      return {
        fkMatricula: grupo[0].fk_tmatricula,
        estudiante: grupo[0].estudiante,
        bloques:
          grupo.length > 1
            ? (etiquetaBloques(bloques) ?? `${grupo.length} bloques`)
            : grupo[0].valor_propuesto?.bloqueLlegada != null
              ? `Llega en el bloque ${Number(grupo[0].valor_propuesto.bloqueLlegada) + 1}`
              : null,
        anterior: masRelevante(e.map((x) => x.anterior)),
        propuesto: masRelevante(e.map((x) => x.propuesto)),
        soporteAntes: e.some((x) => x.soporteAntes),
        soporteDespues: e.some((x) => x.soporteDespues),
        motivo: grupo.find((s) => s.motivo)?.motivo ?? null,
        ids: grupo.map((s) => s.pk_tsolicitud_aprobacion),
      }
    })
    .sort((a, b) => a.estudiante.localeCompare(b.estudiante))
}
