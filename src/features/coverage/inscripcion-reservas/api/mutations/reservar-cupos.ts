import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { evalCol } from "@/lib/eval-col-client"
import { fetchEstablecimientoId } from "@/features/coverage/inscripcion-reservas/api/establecimiento"
import {
  RESERVAS_BASE,
  reservasCupoKeys,
} from "@/features/coverage/inscripcion-reservas/api/query/use-reservas-cupo-query"
import type {
  ReservarCuposInput,
  ReservarCuposResumen,
} from "@/features/coverage/inscripcion-reservas/api/types/reserva-cupo"

/** JSON de `fn_reserva_reservar_cupos_interno`: los omitidos vienen por motivo, sin total. */
interface ResumenRow {
  datos: {
    creadas: number
    sinContinuidad: number
    omitidos: Omit<ReservarCuposResumen["omitidos"], "total">
  }
}

async function reservarCupos({ periodoIds, establecimientoId }: ReservarCuposInput, req?: AxiosRequestConfig): Promise<ReservarCuposResumen> {
  // Encolado sin red, vale el establecimiento con que se pidió.
  const ee = establecimientoId ?? (await fetchEstablecimientoId())
  const { datos } = await evalCol.postRow<ResumenRow>(`${RESERVAS_BASE}/reservar-cupos`, {
    FK_TESTABLECIMIENTO: ee,
    PERIODOS: periodoIds.map(Number),
  }, req)
  const o = datos.omitidos
  return {
    creadas: datos.creadas,
    sinContinuidad: datos.sinContinuidad,
    omitidos: {
      ...o,
      total: o.conReserva + o.sinGradoSiguiente + o.sinPeriodoContinuidad + o.noRenovacion,
    },
  }
}

// Regla 35: re-ejecutable, solo procesa a quienes faltan.
export function useReservarCupos() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: reservarCuposCola,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: reservasCupoKeys.all }),
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const reservarCuposCola = encolable({
  kind: "cobertura.reservarCupos",
  entityKey: porId("cobertura"),
  describe: () => ({ titulo: "Reservar cupos", detalle: "", ruta: "/app/cobertura" }),
  invalidates: () => [reservasCupoKeys.all],
  send: reservarCupos,
})
