import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { conParametros, dia } from "@/features/portal/academico/api/query/consulta"
import type {
  ActividadesServicioSocial,
  EstrategiaPermanencia,
} from "@/features/portal/seguimiento/actividades/api/types"
import { seguimientoKeys } from "@/features/portal/seguimiento/api/query-keys"

interface ActividadesRow {
  aplica: boolean | null
  estudiante: string | null
  actividades: Array<{
    id: number
    nombre: string | null
    horario: string | null
    estado: ActividadesServicioSocial["actividades"][number]["estado"]
  }> | null
  servicio_social: {
    horas: number
    horas_requeridas: number
    estado: NonNullable<ActividadesServicioSocial["servicioSocial"]>["estado"]
    grados_texto: string | null
  } | null
  aviso: { horas_faltan: number; fin_anio: string } | null
}

/** El endpoint de estrategias (V657) envuelve la lista en `datos`. */
interface EstrategiasEnvoltura {
  datos: Array<{ id: number; nombre: string | null; fecha_ingreso: string | null; fecha_salida: string | null }> | null
}

const diaOpcional = (fecha: string | null | undefined) => (fecha ? dia(fecha) : null)

/** Actividades, servicio social y aviso de la matrícula elegida (W.14.ACT.1). */
export function useActividadesServicioSocialQuery(matriculaId: number | null) {
  return useQuery({
    queryKey: seguimientoKeys.actividades.detalle(matriculaId ?? "none"),
    queryFn: async (): Promise<ActividadesServicioSocial> => {
      const [r] = await evalCol.getRows<ActividadesRow>(
        conParametros("/portal/seguimiento/actividades", { MATRICULA: matriculaId }),
      )
      if (!r) throw new Error("No se encontró la matrícula del estudiante.")
      return {
        aplica: r.aplica === true,
        estudiante: r.estudiante ?? "",
        actividades: (r.actividades ?? []).map((a) => ({
          id: a.id,
          nombre: a.nombre ?? "",
          horario: a.horario ?? "",
          estado: a.estado,
        })),
        servicioSocial: r.servicio_social
          ? {
              horas: r.servicio_social.horas,
              horasRequeridas: r.servicio_social.horas_requeridas,
              estado: r.servicio_social.estado,
              gradosTexto: r.servicio_social.grados_texto ?? "",
            }
          : null,
        aviso: r.aviso ? { horasFaltan: r.aviso.horas_faltan, finAnio: dia(r.aviso.fin_anio) } : null,
      }
    },
    enabled: matriculaId != null,
  })
}

/** Estrategias de permanencia (solo acudiente): `enabled` lo decide quien llama. */
export function useEstrategiasPermanenciaQuery(matriculaId: number | null, enabled: boolean) {
  return useQuery({
    queryKey: seguimientoKeys.actividades.estrategias(matriculaId ?? "none"),
    queryFn: async (): Promise<EstrategiaPermanencia[]> => {
      const [fila] = await evalCol.getRows<EstrategiasEnvoltura>(
        conParametros("/portal/prevencion/estrategias", { MATRICULA: matriculaId }),
      )
      return (fila?.datos ?? []).map((e) => ({
        id: e.id,
        nombre: e.nombre ?? "",
        fechaIngreso: diaOpcional(e.fecha_ingreso),
        fechaSalida: diaOpcional(e.fecha_salida),
      }))
    },
    enabled: enabled && matriculaId != null,
  })
}
