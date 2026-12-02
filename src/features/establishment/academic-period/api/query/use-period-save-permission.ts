import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { academicPeriodKeys } from "@/features/establishment/academic-period/api/query-keys"

interface PermisoGuardadoRow {
  puede_guardar: boolean
  motivo: "ROL" | "SEDE_JORNADA" | null
}

// `GET /periodos-academicos/:ID/permiso-guardado` (Sección 8): si el usuario
// puede guardar el período. ROL = rol territorial (solo consulta); SEDE_JORNADA =
// su asignación no permite Guardar en la Sede y Jornada del período.
export interface PeriodSavePermission {
  puedeGuardar: boolean
  motivo: "ROL" | "SEDE_JORNADA" | null
}

async function fetchPeriodSavePermission(periodId: number): Promise<PeriodSavePermission> {
  const [row] = await evalCol.getRows<PermisoGuardadoRow>(`/periodos-academicos/${periodId}/permiso-guardado`)
  // Sin fila se deja guardar: el backend vuelve a validar cada escritura.
  return { puedeGuardar: row?.puede_guardar ?? true, motivo: row?.motivo ?? null }
}

export function usePeriodSavePermissionQuery(periodId: number | undefined) {
  return useQuery({
    queryKey: academicPeriodKeys.academicPeriod.permisoGuardado(periodId ?? "none"),
    queryFn: () => fetchPeriodSavePermission(periodId as number),
    enabled: periodId != null,
  })
}
