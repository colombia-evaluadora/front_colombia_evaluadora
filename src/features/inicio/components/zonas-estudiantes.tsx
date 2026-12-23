import type { FiltrosInicio, ListaTarjetasInicio, Tarjeta, TarjetaPendiente } from "@/features/inicio/api/types/inicio"
import { RejillaTarjetas } from "@/features/inicio/components/rejilla-tarjetas"
import { ZonaInicio } from "@/features/inicio/components/zona-inicio"
import { elegirEstudiantePortal } from "@/features/portal/hooks/use-estudiante-portal"

/** Hasta este número de estudiantes a cargo, cada uno tiene su zona completa (Administración del Sistema, 4.5). */
export const MAX_ZONAS_COMPLETAS = 3

/**
 * Indicadores del portal del acudiente (H.1.ACU.1 y 1a). Ver ↗ elige antes al estudiante de la tarjeta, porque las
 * demás vistas del portal muestran al de la cabecera.
 */
export function ZonasEstudiantes({
  lista,
  filtros,
  onAmpliar,
  onEngranaje,
}: {
  lista: ListaTarjetasInicio
  filtros: FiltrosInicio
  onAmpliar: (t: Tarjeta, filtros: FiltrosInicio) => void
  onEngranaje: (t: Tarjeta) => void
}) {
  const estudiantes = lista.estudiantes ?? []
  const elegir = (p: TarjetaPendiente) => {
    if (p.matricula != null) elegirEstudiantePortal(p.matricula)
  }

  if (estudiantes.length > MAX_ZONAS_COMPLETAS && lista.resumenEstudiante) {
    const resumen = lista.resumenEstudiante
    return (
      <ZonaInicio titulo="Mis estudiantes a cargo" id="inicio-estudiantes">
        <div className="max-h-128 overflow-y-auto">
          <RejillaTarjetas
            compacta
            pendientes={estudiantes.map((e) => ({ codigo: resumen, titulo: e.nombre, matricula: e.matriculaId }))}
            filtros={filtros}
            onAmpliar={onAmpliar}
            onEngranaje={onEngranaje}
            onVer={elegir}
          />
        </div>
      </ZonaInicio>
    )
  }

  return estudiantes.map((e) => (
    <ZonaInicio key={e.matriculaId} titulo={[e.nombre, e.gradoGrupo].filter(Boolean).join(" · ")} id={`inicio-estudiante-${e.matriculaId}`}>
      <RejillaTarjetas
        pendientes={lista.indicadores.map((t) => ({ ...t, matricula: e.matriculaId }))}
        filtros={filtros}
        onAmpliar={onAmpliar}
        onEngranaje={onEngranaje}
        onVer={elegir}
      />
    </ZonaInicio>
  ))
}
