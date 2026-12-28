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
  "/app/gestion-academica/informes": (f) => ({
    sede: f.sede,
    jornada: f.jornada,
    grupos: f.gradoGrupo == null ? null : [f.gradoGrupo],
  }),
  "/app/gestion-academica/seguimiento-ensenanza": (f) => ({ sede: f.sede, jornada: f.jornada, grupo: f.gradoGrupo }),
}

const bitacora = (f: FiltrosInicio): Search => ({ establecimiento: f.establecimiento, sede: f.sede })

/**
 * Search del enlace Ver ↗ (Regla 40): los filtros de la cabecera que la vista acepta y, encima, los de la tarjeta.
 * Lo que una vista no reconoce lo descarta su propio esquema de URL.
 */
// Las de actividad y descargas de la Bitácora abren su pestaña Resumen por módulo (12.2), aunque el back no lo mande.
const RESUMEN_BITACORA: Search = { vista: "resumen" }
// Las descargas filtran por sus dos acciones (el filtro Acción de la Bitácora, como `accion` en la URL).
const RESUMEN_DESCARGAS: Search = { vista: "resumen", accion: ["GENERACION_DESCARGA", "EXPORTAR"] }
// La tarjeta de deserción de la entidad abre Fuera de matrícula por Establecimiento (C.4.FUE.1e).
const DE_TARJETA: Record<string, Search> = {
  CO_DESERCION: { informe: "fuera-matricula", agruparFuera: "ESTABLECIMIENTO" },
  AS_BITACORA_INSTALACION: RESUMEN_BITACORA,
  AS_BITACORA_ESTABLECIMIENTO: RESUMEN_BITACORA,
  AS_BITACORA_ESTABLECIMIENTOS: RESUMEN_BITACORA,
  AS_DESCARGAS_INSTALACION: RESUMEN_DESCARGAS,
  AS_DESCARGAS_ESTABLECIMIENTO: RESUMEN_DESCARGAS,
}

export function searchDeVer(ver: VerTarjeta, filtros: FiltrosInicio, codigo?: string): Search {
  const esBitacora = ver.ruta.startsWith("/app/registro-de-actividad/bitacora")
  const todos = { ...(esBitacora ? bitacora : DE_CABECERA[ver.ruta])?.(filtros), ...DE_TARJETA[codigo ?? ""], ...ver.filtros }
  return Object.fromEntries(
    Object.entries(todos)
      .filter(([, v]) => v != null)
      // La Bitácora guarda sus ids como texto en la URL.
      .map(([k, v]) => [k, esBitacora && typeof v === "number" ? String(v) : v]),
  )
}
