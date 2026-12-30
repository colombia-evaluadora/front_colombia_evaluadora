import { useNotasHomologadasQuery } from "@/features/coverage/matricula/api/query/use-notas-homologadas"
import { useSnapshotPendienteQuery } from "@/features/coverage/matricula/api/query/use-snapshot-pendiente"

/** La pestaña Notas homologadas solo aparece con un snapshot (C.1.DET.1); si la consulta falla, se muestra para reintentar. */
export function useConNotasHomologadas(matriculaId: string) {
  const notas = useNotasHomologadasQuery(matriculaId)
  const { data: pendiente } = useSnapshotPendienteQuery(matriculaId)
  return notas.isError || Boolean(notas.data?.length) || Boolean(pendiente)
}
