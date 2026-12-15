import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { planeadorKeys } from "@/features/planeador/api/query-keys"
import { usePlaneadorDocenteScope } from "@/features/planeador/hooks/use-planeador-docente-scope"
import { TTL_OFFLINE, offlineMeta } from "@/lib/offline/query-meta"

/**
 * `GET /planeador/docentes/grupos` (`fn_docente_grupos_listar`, V242, ver
 * colección Postman `planeador-planilla`). Grupos donde el DOCENTE
 * autenticado dicta al menos una asignatura en el periodo — `p_fk_tfuncionario`
 * se resuelve del token en el backend, no se manda desde acá. Responde `200`
 * con lista vacía si el usuario no es funcionario activo (NULL-safe).
 */
export interface DocenteGrupo {
  grupoId: number
  grupoCodigo: string
  grupoNombre: string
  gradoId: number
  gradoCodigo: string
  gradoNombre: string
  nivelEnsenanzaId: number
  nivelEnsenanzaNombre: string
  /** Rótulo ya armado («6A»); sin él el filtro de grupo lo arma «grado-grupo». */
  etiqueta?: string
}

interface DocenteGrupoRow {
  grupo_id: number
  grupo_codigo: string
  grupo_nombre: string
  grado_id: number
  grado_codigo: string
  grado_nombre: string
  nivel_ensenanza_id: number
  nivel_ensenanza_nombre: string
}

function toDocenteGrupo(row: DocenteGrupoRow): DocenteGrupo {
  return {
    grupoId: row.grupo_id,
    grupoCodigo: row.grupo_codigo,
    grupoNombre: row.grupo_nombre,
    gradoId: row.grado_id,
    gradoCodigo: row.grado_codigo,
    gradoNombre: row.grado_nombre,
    nivelEnsenanzaId: row.nivel_ensenanza_id,
    nivelEnsenanzaNombre: row.nivel_ensenanza_nombre,
  }
}

export async function fetchDocenteGrupos(
  periodoId?: number,
  funcionario?: number,
  sede?: number,
): Promise<DocenteGrupo[]> {
  const query = new URLSearchParams()
  if (periodoId != null) query.set("periodo", String(periodoId))
  if (funcionario != null) query.set("funcionario", String(funcionario))
  if (sede != null) query.set("sede", String(sede))
  const qs = query.toString()
  const rows = await evalCol.getRows<DocenteGrupoRow>(`/planeador/docentes/grupos${qs ? `?${qs}` : ""}`)
  return rows.map(toDocenteGrupo)
}

/** `funcionario` sale de `usePlaneadorDocenteScope` (`?docente=` de
 *  Actividades/Unidades); fuera de esas vistas es siempre el del token. */
export function useDocenteGruposQuery(periodoId?: number) {
  const { funcionario, sedeId, periodoId: periodoDelFiltro, consultasHabilitadas } =
    usePlaneadorDocenteScope()
  // Sin periodo explícito, el del filtro avanzado (sede + año + jornada).
  const periodo = periodoId ?? periodoDelFiltro
  return useQuery({
    meta: offlineMeta(TTL_OFFLINE.grupo),
    queryKey: planeadorKeys.docenteGrupos(periodo, funcionario, sedeId),
    queryFn: () => fetchDocenteGrupos(periodo, funcionario, sedeId),
    enabled: consultasHabilitadas,
    staleTime: 1000 * 60,
  })
}
