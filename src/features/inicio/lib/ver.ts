import type { FiltrosInicio, VerTarjeta } from "@/features/inicio/api/types/inicio"

type Search = Record<string, unknown>

/** Filtros de la cabecera que acepta cada vista de origen, con el nombre y el tipo de su URL. */
const DE_CABECERA: Record<string, (f: FiltrosInicio) => Search> = {
  "/app/establecimiento-educativo/funcionarios": (f) => ({ establecimiento: f.establecimiento, sede: f.sede }),
  "/app/administracion/conservacion-datos": (f) => ({ establecimiento: f.establecimiento }),
  "/app/cobertura/matricula": (f) => ({ establecimiento: f.establecimiento }),
  // Reservas e inscripciones guardan sus ids como texto en la URL.
  "/app/cobertura/inscritos": (f) => ({
    sede: f.sede == null ? null : String(f.sede),
    jornada: f.jornada == null ? null : String(f.jornada),
  }),
  "/app/asistencia": (f) => ({ sede: f.sede, grupo: f.gradoGrupo }),
}

const bitacora = (f: FiltrosInicio): Search => ({ establecimiento: f.establecimiento, sede: f.sede })

/**
 * Search del enlace Ver ↗ (Regla 40): los filtros de la cabecera que la vista acepta y, encima, los de la tarjeta.
 * Lo que una vista no reconoce lo descarta su propio esquema de URL.
 */
export function searchDeVer(ver: VerTarjeta, filtros: FiltrosInicio): Search {
  const esBitacora = ver.ruta.startsWith("/app/registro-de-actividad/bitacora")
  const todos = { ...(esBitacora ? bitacora : DE_CABECERA[ver.ruta])?.(filtros), ...ver.filtros }
  return Object.fromEntries(
    Object.entries(todos)
      .filter(([, v]) => v != null)
      // La Bitácora guarda sus ids como texto en la URL.
      .map(([k, v]) => [k, esBitacora && typeof v === "number" ? String(v) : v]),
  )
}
