import { evalCol } from "@/lib/eval-col-client"
import type { AxiosRequestConfig } from "axios"
import { conSoportes, encolable } from "@/lib/offline/outbox/encolable"
import { reconocimientosKeys } from "@/features/gestion-estudiantil/reconocimientos/api/query-keys"

import { BASE_RECONOCIMIENTOS } from "@/features/gestion-estudiantil/reconocimientos/api/query/use-reconocimientos-query"
import {
  useReconocimientosMutation,
  type MutationCfg,
  type ResultadoEscritura,
} from "@/features/gestion-estudiantil/reconocimientos/api/mutations/use-reconocimientos-mutation"
import type { ModificarReconocimientoInput } from "@/features/gestion-estudiantil/reconocimientos/api/types"
import { subirSoporteReconocimiento } from "@/features/gestion-estudiantil/reconocimientos/api/mutations/soporte-reconocimiento"

/** `PUT /reconocimientos/:ID`: el estudiante no cambia. */
const modificarReconocimiento = encolable({
  kind: "reconocimientos.modificarReconocimiento",
  entityKey: (p: ModificarReconocimientoInput) => `reconocimientos:${p.id}`,
  describe: () => ({ titulo: "Modificar reconocimiento", detalle: "", ruta: "/app/gestion-estudiantil/reconocimientos" }),
  invalidates: () => [reconocimientosKeys.all],
  send: conSoportes(subirSoporteReconocimiento, ({ id, ...body }: ModificarReconocimientoInput, req?: AxiosRequestConfig) =>
    evalCol.putRow<ResultadoEscritura>(`${BASE_RECONOCIMIENTOS}/${id}`, { ...body, MOTIVO: body.MOTIVO.trim() }, req)),
})

export const useModificarReconocimiento = ({ mutationConfig }: MutationCfg<typeof modificarReconocimiento> = {}) =>
  useReconocimientosMutation(modificarReconocimiento, mutationConfig)
