import { useQuery, useQueryClient } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { proveedorMeta } from "@/lib/offline/query-meta"
import type { SedeOption } from "@/features/establishment/academic-period/api/types/sede-option"

// Establecimiento que consultan Reservas, Inscripciones y Configuración. Quien alcanza varios
// (roles territoriales, varias asignaciones) lo elige; con uno, es ese.

const CLAVE = "inscripcion-reservas-establecimiento"
/** Consultas que dependen del establecimiento elegido. */
const DEPENDIENTES = ["inscripciones", "inscripcion-configuracion", "reservas-cupo"]

const leer = () => Number(sessionStorage.getItem(CLAVE)) || null

type Sede = Pick<SedeOption, "nombre" | "fk_establecimiento" | "establecimiento">

/** Establecimientos de las sedes, sin repetir y por nombre; sin el del back, el de `nombres` o el de la sede. */
export function establecimientosDe(sedes: Sede[], nombres: Map<number, string> = new Map()) {
  const porId = new Map<number, string>()
  for (const s of sedes) {
    if (!porId.has(s.fk_establecimiento))
      porId.set(s.fk_establecimiento, s.establecimiento ?? nombres.get(s.fk_establecimiento) ?? s.nombre)
  }
  return [...porId].map(([id, nombre]) => ({ id, nombre })).sort((a, b) => a.nombre.localeCompare(b.nombre, "es"))
}

/** El elegido si sigue en su alcance; si no, el de la primera de sus sedes. */
export const establecimientoVigente = (sedes: Pick<Sede, "fk_establecimiento">[], elegido: number | null) =>
  (sedes.find((s) => s.fk_establecimiento === elegido) ?? sedes[0])?.fk_establecimiento ?? null

/**
 * Salen de las sedes que lee el usuario en Inscripción (pide VER sobre INSCRIPCIONES) y no de
 * /establecimientos/sedes/opciones ni de /establecimientos/opciones, que exigen los menús Sedes y Establecimiento
 * y dan 403 a roles que solo reciben Inscritos (p. ej. el Coordinador).
 */
const fetchSedes = () => evalCol.getRows<SedeOption>("/cobertura-academica/inscripciones/sedes/opciones")

export const fetchEstablecimientoId = async () => establecimientoVigente(await fetchSedes(), leer())

export function useSedesInscripcionQuery() {
  return useQuery({
    queryKey: ["inscripcion-reservas-sedes"] as const,
    meta: proveedorMeta(),
    queryFn: fetchSedes,
    staleTime: 5 * 60_000,
  })
}

export function useElegirEstablecimiento() {
  const queryClient = useQueryClient()
  return (id: number) => {
    sessionStorage.setItem(CLAVE, String(id))
    // Reset y no invalidar: los datos del anterior no pueden quedar en pantalla.
    for (const k of DEPENDIENTES) void queryClient.resetQueries({ queryKey: [k] })
  }
}
