import { useQuery } from "@tanstack/react-query"

import { env } from "@/config/env"
import { evalCol } from "@/lib/eval-col-client"
import { proveedorMeta } from "@/lib/offline/query-meta"

import type { Campus, EstablishmentOption } from "@/features/establishment/campuses/api/types/campus"
import {
  fetchCampusesOptions,
  toCampus,
  type RealCampusOptionRow,
} from "@/features/establishment/campuses/api/query/use-campuses-options"
import { fetchEstablishmentsOptions } from "@/features/establishment/institution/api/query/use-establishments-options"
import { employeeKeys } from "@/features/establishment/employees/api/query-keys"

// Las de Establecimiento y Sedes piden esos menús; el Supervisor de sede puede tener solo Funcionarios.
export async function fetchFuncionariosEstablecimientos(): Promise<EstablishmentOption[]> {
  if (env.ENABLE_API_MOCKING) return (await fetchEstablishmentsOptions()).rows
  return evalCol.getRows<EstablishmentOption>("/establecimientos/funcionarios/opciones/establecimientos")
}

export async function fetchFuncionariosSedes(): Promise<Campus[]> {
  if (env.ENABLE_API_MOCKING) return fetchCampusesOptions()
  const rows = await evalCol.getRows<RealCampusOptionRow>("/establecimientos/funcionarios/opciones/sedes")
  return rows.map(toCampus)
}

/** Establecimientos que alcanza el usuario en Funcionarios. */
export function useFuncionariosEstablecimientosQuery() {
  return useQuery({
    queryKey: employeeKeys.opcionesEstablecimientos,
    meta: proveedorMeta(),
    queryFn: fetchFuncionariosEstablecimientos,
    staleTime: 1000 * 60 * 5,
  })
}

/** Sedes del filtro de Funcionarios (el Supervisor de sede, solo las suyas). */
export function useFuncionariosSedesQuery() {
  return useQuery({
    queryKey: employeeKeys.opcionesSedes,
    meta: proveedorMeta(),
    queryFn: fetchFuncionariosSedes,
  })
}
