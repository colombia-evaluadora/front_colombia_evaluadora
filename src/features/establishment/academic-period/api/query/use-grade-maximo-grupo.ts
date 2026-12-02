import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { academicPeriodKeys } from "@/features/establishment/academic-period/api/query-keys"

interface MaximoGrupoRow {
  maximo: number
  nivel: string
  zona: string
}

// `GET /grados/:ID/maximo-grupo` (Regla 56): máximo de estudiantes por grupo que
// fija la entidad territorial para el nivel del grado y la zona de su Sede
// (Administración del Sistema 6.3). null si no lo ha definido.
export interface GradeMaximoGrupo {
  maximo: number
  nivel: string
  zona: string
}

async function fetchGradeMaximoGrupo(gradeId: number): Promise<GradeMaximoGrupo | null> {
  const rows = await evalCol.getRows<MaximoGrupoRow>(`/grados/${gradeId}/maximo-grupo`)
  const row = rows[0]
  return row ? { maximo: Number(row.maximo), nivel: row.nivel, zona: row.zona } : null
}

export function useGradeMaximoGrupoQuery(gradeId: number | undefined) {
  return useQuery({
    queryKey: academicPeriodKeys.grades.maximoGrupo(gradeId ?? "none"),
    queryFn: () => fetchGradeMaximoGrupo(gradeId as number),
    enabled: gradeId != null,
  })
}

/** Advertencia sin bloqueo cuando el Cupo supera el máximo (Regla 56). */
export function cupoMaximoWarning(cupo: number, maximo: GradeMaximoGrupo | null | undefined): string | null {
  if (!maximo || !Number.isFinite(cupo) || cupo <= maximo.maximo) return null
  return `El Cupo supera el máximo de ${maximo.maximo} estudiantes por grupo que fija la entidad territorial para ${maximo.nivel} en zona ${maximo.zona}. Puede guardarlo si el aula lo permite.`
}
