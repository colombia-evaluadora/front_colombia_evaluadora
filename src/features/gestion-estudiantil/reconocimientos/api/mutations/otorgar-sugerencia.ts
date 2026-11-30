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
import type { OtorgarSugerenciaInput } from "@/features/gestion-estudiantil/reconocimientos/api/types"
import { subirSoporteReconocimiento } from "@/features/gestion-estudiantil/reconocimientos/api/mutations/soporte-reconocimiento"

/** `POST /reconocimientos/sugerencias/otorgar` (Regla 32): el tipo lo fuerza el backend (Mejor desempeño académico). */
const otorgarSugerencia = encolable({
  kind: "reconocimientos.otorgarSugerencia",
  entityKey: (p: OtorgarSugerenciaInput) => altaNueva("reconocimientos", p),
  describe: () => ({ titulo: "Otorgar reconocimiento sugerido", detalle: "", ruta: "/app/gestion-estudiantil/reconocimientos" }),
  invalidates: () => [reconocimientosKeys.all],
  send: conSoportes(subirSoporteReconocimiento, (input: OtorgarSugerenciaInput, req?: AxiosRequestConfig) =>
    evalCol.postRow<ResultadoEscritura>(`${BASE_RECONOCIMIENTOS}/sugerencias/otorgar`, {
    ...input,
    MOTIVO: input.MOTIVO.trim(),
  }, req)),
})

export const useOtorgarSugerencia = ({ mutationConfig }: MutationCfg<typeof otorgarSugerencia> = {}) =>
  useReconocimientosMutation(otorgarSugerencia, mutationConfig)
