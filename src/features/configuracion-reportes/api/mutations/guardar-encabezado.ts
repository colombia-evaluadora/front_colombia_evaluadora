import { useMutation, useQueryClient } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import type { MutationConfig } from "@/lib/react-query"

import { configuracionReportesKeys } from "@/features/configuracion-reportes/api/query-keys"
import { ENCABEZADO_URL } from "@/features/configuracion-reportes/api/query/use-encabezado-query"
import { toEncabezadoBody, toEncabezadoPie, type EncabezadoPieRow } from "@/features/configuracion-reportes/api/rows-encabezado"
import type { GuardarEncabezadoVars } from "@/features/configuracion-reportes/api/types"

/** `PUT /configuracion-reportes/encabezado-pie`: guarda el formulario y devuelve el encabezado como el GET. */
export const guardarEncabezado = ({ establecimiento, borrador }: GuardarEncabezadoVars) =>
  evalCol.putRow<EncabezadoPieRow>(ENCABEZADO_URL, toEncabezadoBody({ establecimiento }, borrador)).then(toEncabezadoPie)

export const useGuardarEncabezado = ({ mutationConfig }: { mutationConfig?: MutationConfig<typeof guardarEncabezado> } = {}) => {
  const queryClient = useQueryClient()
  const { onSuccess, ...rest } = mutationConfig ?? {}
  return useMutation({
    mutationFn: guardarEncabezado,
    ...rest,
    onSuccess: (encabezado, vars, ...args) => {
      queryClient.setQueryData(configuracionReportesKeys.encabezado(vars), encabezado)
      onSuccess?.(encabezado, vars, ...args)
    },
  })
}
