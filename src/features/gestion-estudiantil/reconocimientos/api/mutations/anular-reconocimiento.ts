import { evalCol } from "@/lib/eval-col-client"
import type { AxiosRequestConfig } from "axios"
import { encolable } from "@/lib/offline/outbox/encolable"
import { reconocimientosKeys } from "@/features/gestion-estudiantil/reconocimientos/api/query-keys"

import { BASE_RECONOCIMIENTOS } from "@/features/gestion-estudiantil/reconocimientos/api/query/use-reconocimientos-query"
import {
  useReconocimientosMutation,
  type MutationCfg,
  type ResultadoEscritura,
} from "@/features/gestion-estudiantil/reconocimientos/api/mutations/use-reconocimientos-mutation"
import type { AnularReconocimientoInput } from "@/features/gestion-estudiantil/reconocimientos/api/types"

/** `PUT /reconocimientos/:ID/anular` (Regla 3): se anula con motivo, no se elimina. Solo RECTOR y COORDINADOR. */
const anularReconocimiento = encolable({
  kind: "reconocimientos.anularReconocimiento",
  entityKey: (p) => `reconocimientos:${p.id}`,
  describe: () => ({ titulo: "Anular reconocimiento", detalle: "", ruta: "/app/gestion-estudiantil/reconocimientos" }),
  invalidates: () => [reconocimientosKeys.all],
  send: ({ id, MOTIVO }: AnularReconocimientoInput, req?: AxiosRequestConfig) =>
    evalCol.putRow<ResultadoEscritura>(`${BASE_RECONOCIMIENTOS}/${id}/anular`, { MOTIVO: MOTIVO.trim() }, req),
})

export const useAnularReconocimiento = ({ mutationConfig }: MutationCfg<typeof anularReconocimiento> = {}) =>
  useReconocimientosMutation(anularReconocimiento, mutationConfig)
