import { useSyncExternalStore } from "react"
import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { proveedorMeta } from "@/lib/offline/query-meta"

import type { EstablishmentOption } from "@/features/establishment/campuses/api/types/campus"

// Establecimiento desde el que se gestiona la matrícula complementaria. Solo
// cuenta si el usuario tiene varios; con uno, el back usa ese.

const CLAVE = "matricula-complementaria-establecimiento"
const oyentes = new Set<() => void>()

function leer(): number | undefined {
  if (typeof sessionStorage === "undefined") return undefined
  const valor = Number(sessionStorage.getItem(CLAVE))
  return Number.isFinite(valor) && valor > 0 ? valor : undefined
}

let actual = leer()

export function setEstablecimientoComplementaria(id: number | undefined) {
  actual = id
  if (typeof sessionStorage !== "undefined") {
    if (id == null) sessionStorage.removeItem(CLAVE)
    else sessionStorage.setItem(CLAVE, String(id))
  }
  oyentes.forEach((o) => o())
}

/** Para los fetch sin hook (preparación offline): el elegido, o ninguno. */
export const getEstablecimientoComplementaria = () => actual

function suscribir(oyente: () => void) {
  oyentes.add(oyente)
  return () => oyentes.delete(oyente)
}

function useEstablecimientosComplementariaQuery() {
  return useQuery({
    queryKey: ["matricula-complementaria", "establecimientos"] as const,
    meta: proveedorMeta(),
    queryFn: () =>
      evalCol.getRows<EstablishmentOption>("/cobertura-academica/matricula-complementaria/establecimientos/opciones"),
    staleTime: 5 * 60_000,
  })
}

/** El elegido si tiene varios (el primero mientras no elija); undefined con uno solo. */
export function useEstablecimientoComplementaria() {
  const elegido = useSyncExternalStore(suscribir, getEstablecimientoComplementaria)
  const { data: opciones = [], isPending } = useEstablecimientosComplementariaQuery()
  const varios = opciones.length > 1
  const id = varios ? (opciones.find((o) => o.id === elegido)?.id ?? opciones[0].id) : undefined
  return { id, opciones, varios, listo: !isPending }
}
