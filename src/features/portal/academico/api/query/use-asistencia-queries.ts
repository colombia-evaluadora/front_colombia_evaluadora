import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { conParametros, dia } from "@/features/portal/academico/api/query/consulta"
import { portalAcademicoKeys } from "@/features/portal/academico/api/query-keys"
import type {
  AusenciaPorInformar,
  EstadoAviso,
  RegistroAsistencia,
  RegistroAsistenciaFila,
} from "@/features/portal/academico/api/types"

interface AsistenciaRow {
  fecha: string
  asignatura_id: number | null
  asignatura: string | null
  registro: RegistroAsistencia
  justificada: boolean | null
  aviso_id: number | null
  aviso_estado: EstadoAviso | null
  aviso_motivo: string | null
}

interface PorInformarRow {
  fecha: string
  asignatura_id: number | null
  asignatura: string | null
  fecha_limite: string | null
}

/** Fallas y retrasos del período (sin `periodoId`, el actual), de la más reciente a la más antigua. */
export function useAsistenciaPortalQuery(matriculaId: number, periodoId: number | undefined) {
  return useQuery({
    queryKey: portalAcademicoKeys.asistencia.lista(matriculaId, periodoId ?? "actual"),
    queryFn: async (): Promise<RegistroAsistenciaFila[]> =>
      (
        await evalCol.getRows<AsistenciaRow>(
          conParametros("/portal/asistencia", { MATRICULA: matriculaId, PERIODO: periodoId }),
        )
      ).map((r) => ({
        fecha: dia(r.fecha),
        asignaturaId: r.asignatura_id,
        asignatura: r.asignatura,
        registro: r.registro,
        justificada: r.justificada === true,
        avisoId: r.aviso_id,
        avisoEstado: r.aviso_estado,
        avisoMotivo: r.aviso_motivo,
      })),
    placeholderData: (previa) => previa,
  })
}

/** Fallas que el acudiente aún puede informar (solo el perfil Acudiente la consulta). */
export function useAusenciasPorInformarQuery(matriculaId: number, enabled: boolean) {
  return useQuery({
    queryKey: portalAcademicoKeys.asistencia.porInformar(matriculaId),
    queryFn: async (): Promise<AusenciaPorInformar[]> =>
      (
        await evalCol.getRows<PorInformarRow>(
          conParametros("/portal/asistencia/por-informar", { MATRICULA: matriculaId }),
        )
      ).map((r) => ({
        fecha: dia(r.fecha),
        asignaturaId: r.asignatura_id,
        asignatura: r.asignatura,
        fechaLimite: r.fecha_limite ? dia(r.fecha_limite) : null,
      })),
    enabled,
  })
}
