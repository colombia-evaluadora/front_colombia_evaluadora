import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { conParametros, dia } from "@/features/portal/academico/api/query/consulta"
import { portalAcademicoKeys } from "@/features/portal/academico/api/query-keys"
import type {
  InformePortal,
  PerfilTipoActividad,
  ReporteInforme,
} from "@/features/portal/academico/api/types"

interface InformeRow {
  tipo: "PERIODO" | "FINAL"
  periodo_id: number | null
  nombre: string
  desde: string | null
  hasta: string | null
  disponible: boolean | null
  reporte: ReporteInforme
  nivel: string | null
}

export function useInformesPortalQuery(matriculaId: number) {
  return useQuery({
    queryKey: portalAcademicoKeys.informes.lista(matriculaId),
    queryFn: async (): Promise<InformePortal[]> =>
      (await evalCol.getRows<InformeRow>(conParametros("/portal/informes", { MATRICULA: matriculaId }))).map(
        (r) => ({
          tipo: r.tipo,
          periodoId: r.periodo_id,
          nombre: r.nombre,
          desde: r.desde ? dia(r.desde) : null,
          hasta: r.hasta ? dia(r.hasta) : null,
          disponible: r.disponible === true,
          reporte: r.reporte,
          nivel: r.nivel,
        }),
      ),
  })
}

/** Promedio por tipo de actividad del período (solo Evaluativo). */
export function usePerfilPortalQuery(matriculaId: number, periodoId: number | undefined, enabled: boolean) {
  return useQuery({
    queryKey: portalAcademicoKeys.informes.perfil(matriculaId, periodoId ?? "none"),
    queryFn: async (): Promise<PerfilTipoActividad[]> =>
      (
        await evalCol.getRows<{ tipo: string; promedio: number | string; actividades: number | string }>(
          conParametros("/portal/informes/perfil", { MATRICULA: matriculaId, PERIODO: periodoId }),
        )
      ).map((r) => ({ tipo: r.tipo, promedio: Number(r.promedio), actividades: Number(r.actividades) })),
    enabled: enabled && periodoId != null,
  })
}
