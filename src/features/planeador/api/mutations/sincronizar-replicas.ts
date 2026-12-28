import { evalCol } from "@/lib/eval-col-client"
import { writeConfig, type WriteRequest } from "@/lib/offline/outbox/write-request"
import type { ResultadoReplica } from "@/features/planeador/api/types/actividad"

/** `POST .../replicas/sincronizar`: lleva materiales e instrumento a las réplicas sin resultados (Regla 112). */
export async function sincronizarReplicas(actividadId: number, req?: WriteRequest): Promise<ResultadoReplica[]> {
  const rows = await evalCol.postWriteRows<{ replicas: ResultadoReplica[] | string | null }>(
    `/planeador/actividades/${actividadId}/replicas/sincronizar`,
    {},
    writeConfig(req),
  )
  const replicas = rows[0]?.replicas
  return typeof replicas === "string" ? (JSON.parse(replicas) as ResultadoReplica[]) : (replicas ?? [])
}
