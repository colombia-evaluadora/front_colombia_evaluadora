import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"

import { configuracionReportesKeys } from "@/features/configuracion-reportes/api/query-keys"
import { toFuncionarioOpcion, toFuncionariosOpcionesQuery, type FuncionarioOpcionRow } from "@/features/configuracion-reportes/api/rows"
import { documentoUrl } from "@/features/configuracion-reportes/api/query/use-documento-query"
import type { FuncionariosOpcionesParams } from "@/features/configuracion-reportes/api/types"

export const fetchFuncionariosOpciones = (params: FuncionariosOpcionesParams) =>
  evalCol
    .getRows<FuncionarioOpcionRow>(`${documentoUrl(params)}/funcionarios-opciones?${toFuncionariosOpcionesQuery(params)}`)
    .then((rows) => rows.map(toFuncionarioOpcion))

/**
 * `GET /configuracion-reportes/documentos/:ID/funcionarios-opciones` (R.1.FIR.2 y 3): con Rector(a) o Secretario(a) el de
 * Establecimiento (protegido), con Responsable de grupo ninguno, y con Coordinador, Otro funcionario o sin cargo los activos
 * del establecimiento filtrados por `buscar`.
 */
export function useFuncionariosOpcionesQuery(params: FuncionariosOpcionesParams, enabled = true) {
  return useQuery({
    queryKey: configuracionReportesKeys.documentos.funcionarios(params),
    queryFn: () => fetchFuncionariosOpciones(params),
    placeholderData: (prev) => prev,
    staleTime: 60_000,
    enabled,
  })
}
