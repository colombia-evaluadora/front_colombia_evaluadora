import { evalCol } from "@/lib/eval-col-client"
import type { AxiosRequestConfig } from "axios"
import { altaNueva, conSoportes, encolable } from "@/lib/offline/outbox/encolable"
import { reconocimientosKeys } from "@/features/gestion-estudiantil/reconocimientos/api/query-keys"

import { BASE_RECONOCIMIENTOS } from "@/features/gestion-estudiantil/reconocimientos/api/query/use-reconocimientos-query"
import {
  useReconocimientosMutation,
  type MutationCfg,
  type ResultadoEscritura,
} from "@/features/gestion-estudiantil/reconocimientos/api/mutations/use-reconocimientos-mutation"
import type { CrearReconocimientoInput } from "@/features/gestion-estudiantil/reconocimientos/api/types"
import { subirSoporteReconocimiento } from "@/features/gestion-estudiantil/reconocimientos/api/mutations/soporte-reconocimiento"

/** `POST /reconocimientos`: un reconocimiento por matrícula (devuelve una fila con el id de cada uno); `FECHA` aaaa-mm-dd. */
const crearReconocimiento = encolable({
  kind: "reconocimientos.crearReconocimiento",
  entityKey: (p: CrearReconocimientoInput) => altaNueva("reconocimientos", p),
  describe: () => ({ titulo: "Nuevo reconocimiento", detalle: "", ruta: "/app/gestion-estudiantil/reconocimientos" }),
  invalidates: () => [reconocimientosKeys.all],
  send: conSoportes(subirSoporteReconocimiento, (input: CrearReconocimientoInput, req?: AxiosRequestConfig) =>
    evalCol.postWriteRows<ResultadoEscritura>(BASE_RECONOCIMIENTOS, { ...input, MOTIVO: input.MOTIVO.trim() }, req)),
})

export const useCrearReconocimiento = ({ mutationConfig }: MutationCfg<typeof crearReconocimiento> = {}) =>
  useReconocimientosMutation(crearReconocimiento, mutationConfig)
