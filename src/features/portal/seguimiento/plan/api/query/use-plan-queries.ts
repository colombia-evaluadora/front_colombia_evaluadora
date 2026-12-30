import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { conParametros, dia } from "@/features/portal/academico/api/query/consulta"
import { seguimientoKeys } from "@/features/portal/seguimiento/api/query-keys"
import type { AcuerdosPiar, PlanPreventivo } from "@/features/portal/seguimiento/plan/api/types"

interface PlanRow {
  id: number
  objetivo: string | null
  estado: PlanPreventivo["estado"]
  fecha_inicio: string | null
  fecha_fin_prevista: string | null
  fecha_aceptacion: string | null
  puede_aceptar: boolean | null
  acciones: Array<{
    id: number
    tipo_nombre: string | null
    descripcion: string | null
    plazo: string | null
    estado: PlanPreventivo["acciones"][number]["estado"]
  }> | null
}

interface PiarRow {
  version: { numero: string; fecha_acuerdo: string; estado: string; compromisos_familia?: string | null } | null
  actividades: Array<{
    id: number
    actividad: string | null
    frecuencia: string | null
    responsable: string | null
    fecha_revision: string | null
    resultado: string | null
  }> | null
}

const diaOpcional = (fecha: string | null | undefined) => (fecha ? dia(fecha) : null)

const toPlan = (p: PlanRow): PlanPreventivo => ({
  id: p.id,
  objetivo: p.objetivo ?? "",
  estado: p.estado,
  fechaInicio: diaOpcional(p.fecha_inicio),
  fechaFinPrevista: diaOpcional(p.fecha_fin_prevista),
  fechaAceptacion: diaOpcional(p.fecha_aceptacion),
  puedeAceptar: p.puede_aceptar === true,
  acciones: (p.acciones ?? []).map((a) => ({
    id: a.id,
    tipo: a.tipo_nombre ?? "",
    descripcion: a.descripcion ?? "",
    plazo: diaOpcional(a.plazo),
    estado: a.estado,
  })),
})

/** El endpoint (V650) envuelve el JSON en `datos`. */
interface PlanEnvoltura {
  datos: { plan: PlanRow | null } | null
}

/** El plan preventivo de la matrícula elegida (`plan: null` si no tiene) (W.13.PLA.1). */
export function usePlanPreventivoQuery(matriculaId: number | null) {
  return useQuery({
    queryKey: seguimientoKeys.plan.preventivo(matriculaId ?? "none"),
    queryFn: async () => {
      const [fila] = await evalCol.getRows<PlanEnvoltura>(
        conParametros("/portal/prevencion/plan", { MATRICULA: matriculaId }),
      )
      return { plan: fila?.datos?.plan ? toPlan(fila.datos.plan) : null }
    },
    enabled: matriculaId != null,
  })
}

/** Acuerdos familiares del PIAR de la matrícula elegida (W.13.PIA.1). */
export function useAcuerdosPiarQuery(matriculaId: number | null) {
  return useQuery({
    queryKey: seguimientoKeys.plan.piar(matriculaId ?? "none"),
    queryFn: async (): Promise<AcuerdosPiar> => {
      const [fila] = await evalCol.getRows<PiarRow>(
        conParametros("/portal/seguimiento/piar", { MATRICULA: matriculaId }),
      )
      return {
        version: fila?.version
          ? {
              numero: fila.version.numero,
              fechaAcuerdo: dia(fila.version.fecha_acuerdo),
              estado: fila.version.estado,
              compromisosFamilia: fila.version.compromisos_familia ?? "",
            }
          : null,
        actividades: (fila?.actividades ?? []).map((a) => ({
          id: a.id,
          actividad: a.actividad ?? "",
          frecuencia: a.frecuencia ?? "",
          responsable: a.responsable ?? "",
          fechaRevision: diaOpcional(a.fecha_revision),
          resultado: a.resultado ?? "",
        })),
      }
    },
    enabled: matriculaId != null,
  })
}
