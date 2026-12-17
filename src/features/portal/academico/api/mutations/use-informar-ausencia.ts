import { useMutation, useQueryClient } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { postMultipart } from "@/lib/files"
import { portalAcademicoKeys } from "@/features/portal/academico/api/query-keys"

export interface InformarAusenciaVariables {
  matriculaId: number
  fecha: string
  asignaturaId: number | null
  explicacion: string
  excusa: File | null
}

/** Dos pasos: la excusa sube a file-service (devuelve `pk_tarchivo`) y luego se crea el aviso con ese id. */
export async function informarAusencia({
  matriculaId,
  fecha,
  asignaturaId,
  explicacion,
  excusa,
}: InformarAusenciaVariables): Promise<{ id: number }> {
  let soporte: number | undefined
  if (excusa) {
    const subida = await postMultipart<{ rows: { pk_tarchivo: number }[] }>(
      "/eval-col/portal/asistencia/soporte",
      { MATRICULA: matriculaId },
      { SOPORTE: excusa },
    )
    soporte = subida.rows[0].pk_tarchivo
  }
  return evalCol.postRow<{ id: number }>("/asistencias/avisos", {
    MATRICULA: matriculaId,
    FECHA: fecha,
    ASIGNATURA: asignaturaId ?? undefined,
    EXPLICACION: explicacion.trim() || undefined,
    SOPORTE_ARCHIVO: soporte,
  })
}

export function useInformarAusencia() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: informarAusencia,
    onSuccess: (_, { matriculaId }) =>
      queryClient.invalidateQueries({ queryKey: portalAcademicoKeys.asistencia.all(matriculaId) }),
  })
}
