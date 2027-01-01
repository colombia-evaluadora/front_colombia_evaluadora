import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { conParametros, dia } from "@/features/portal/academico/api/query/consulta"
import { portalAcademicoKeys } from "@/features/portal/academico/api/query-keys"
import type { ContextoAcademico, ModoAsistencia } from "@/features/portal/academico/api/types"

interface ContextoRow {
  estudiante: string | null
  establecimiento: string | null
  grado: string | null
  grupo: string | null
  grupo_id: number
  jornada: string | null
  anio: number | null
  formativo: boolean | null
  nota_maxima: number | null
  decimales: number | null
  asignaturas_plan: number | null
  modo_asistencia: ModoAsistencia | null
  rotulo_area?: string | null
  rotulo_ejecucion?: string | null
  periodos: Array<{ id: number; nombre: string; desde: string; hasta: string; actual: boolean }> | null
}

const toContexto = (r: ContextoRow): ContextoAcademico => ({
  estudiante: r.estudiante ?? "",
  establecimiento: r.establecimiento ?? "",
  grado: r.grado ?? "",
  grupo: r.grupo ?? "",
  grupoId: r.grupo_id,
  jornada: r.jornada ?? "",
  anio: r.anio,
  formativo: r.formativo === true,
  notaMaxima: r.nota_maxima ?? 10,
  decimales: r.decimales ?? 1,
  asignaturasPlan: r.asignaturas_plan ?? 0,
  modoAsistencia: r.modo_asistencia ?? "CLASE",
  rotuloArea: r.rotulo_area || (r.formativo === true ? "Dimensión" : "Asignatura"),
  rotuloEjecucion: r.rotulo_ejecucion || "Actividad",
  periodos: (r.periodos ?? []).map((p) => ({
    id: p.id,
    nombre: p.nombre,
    desde: dia(p.desde),
    hasta: dia(p.hasta),
    actual: p.actual === true,
  })),
})

/** Contexto común de las pantallas Académico del estudiante elegido (subtítulo, enfoque, período actual). */
export function usePortalContextoQuery(matriculaId: number | null) {
  return useQuery({
    queryKey: portalAcademicoKeys.contexto(matriculaId ?? "none"),
    queryFn: async () => {
      const [fila] = await evalCol.getRows<ContextoRow>(
        conParametros("/portal/academico/contexto", { MATRICULA: matriculaId }),
      )
      return fila ? toContexto(fila) : null
    },
    enabled: matriculaId != null,
    staleTime: 5 * 60_000,
  })
}
