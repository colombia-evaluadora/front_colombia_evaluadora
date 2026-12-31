import { useSelector } from "@tanstack/react-form"
import { paths } from "@/config/paths"
import { useUnidadDetalleQuery } from "@/features/planeador/api/query/use-unidades-query"
import { useUnidadCriteriosQuery } from "@/features/planeador/api/query/use-unidad-criterios-query"
import { useUnidadReferenteQuery } from "@/features/planeador/api/query/use-unidad-referente-query"
import { useRotulos } from "@/features/planeador/components/forms/form-editar-actividad/comun/hooks/use-rotulos-referente"
import { CriteriosUnidadChecklist } from "@/features/planeador/components/unidad-evidencias-section"
import { deConArticulo } from "@/features/planeador/components/forms/form-editar-actividad/comun/lib/rotulos-texto"
import { EstructuraUnidad } from "@/features/planeador/components/forms/form-editar-actividad/comun/components/estructura-unidad"
import { fasesDeContenidos } from "@/features/planeador/components/forms/form-editar-actividad/comun/lib/fases-contenidos"
import type { UnidadTematica } from "@/features/planeador/api/types/unidad-tematica"
import type { FormActividad } from "@/features/planeador/components/forms/form-editar-actividad/comun/types"

/**
 * Ficha de la unidad elegida + checkboxes de evidencias de sus enunciados. Lee la unidad
 * vía `form.Subscribe`; objetivos/contenidos salen del detalle (el listado puede no traerlos).
 */
export function UnidadSection({
  form,
  unidades,
  readOnly = false,
  evidenciasFaltantes = false,
  onEvidenciasChange,
}: {
  form: FormActividad
  unidades: UnidadTematica[]
  readOnly?: boolean
  /** El backend rechazó el guardado por no haber evidencias marcadas: resalta el checklist. */
  evidenciasFaltantes?: boolean
  /** Se llama al tildar/destildar: quita el resaltado de `evidenciasFaltantes`. */
  onEvidenciasChange?: () => void
}) {
  // Tras un intento de guardado, sin ninguna evidencia marcada: mismo resaltado que el rechazo del backend.
  const intentoDeGuardado = useSelector(form.store, (state) => state.submissionAttempts > 0)
  return (
    <form.Subscribe selector={(state) => state.values.unidad}>
      {(unidad) => {
        const seleccionada = unidades.find((u) => u.id === unidad.id)
        if (!seleccionada) return null
        return (
          <form.Field name="evidenciasIds">
            {(evidenciasField) => (
              <form.Field name="criteriosUnidadIds">
                {(criteriosField) => (
                  <UnidadFichaYEvidencias
                    unidadId={seleccionada.id}
                    nombreFallback={seleccionada.nombre}
                    seleccionadas={evidenciasField.state.value}
                    evidenciasInvalidas={(evidenciasFaltantes || intentoDeGuardado) && evidenciasField.state.value.length === 0}
                    onToggle={(evidenciaId) => {
                      if (readOnly) return
                      onEvidenciasChange?.()
                      const actual = evidenciasField.state.value
                      evidenciasField.handleChange(
                        actual.includes(evidenciaId)
                          ? actual.filter((id) => id !== evidenciaId)
                          : [...actual, evidenciaId],
                      )
                    }}
                    disabled={readOnly}
                    criteriosSeleccionados={criteriosField.state.value}
                    onToggleCriterio={(criterioId) => {
                      if (readOnly) return
                      const actual = criteriosField.state.value
                      criteriosField.handleChange(
                        actual.includes(criterioId)
                          ? actual.filter((id) => id !== criterioId)
                          : [...actual, criterioId],
                      )
                    }}
                  />
                )}
              </form.Field>
            )}
          </form.Field>
        )
      }}
    </form.Subscribe>
  )
}

/** Separado de `UnidadSection` para llamar sus hooks de forma incondicional. */
function UnidadFichaYEvidencias({
  unidadId,
  nombreFallback,
  seleccionadas,
  onToggle,
  criteriosSeleccionados,
  onToggleCriterio,
  disabled = false,
  evidenciasInvalidas = false,
}: {
  disabled?: boolean
  evidenciasInvalidas?: boolean
  unidadId: number
  nombreFallback: string
  seleccionadas: number[]
  onToggle: (evidenciaId: number) => void
  criteriosSeleccionados: number[]
  onToggleCriterio: (criterioId: number) => void
}) {
  const { data: unidad } = useUnidadDetalleQuery(unidadId)
  // `unidad.criterios` llega vacío del backend real: se piden aparte.
  const { data: criterios = [] } = useUnidadCriteriosQuery(unidadId)
  // Árbol de enunciados + evidencias ya acotado a los relacionados con esta unidad.
  const { data: referente, isPending: cargandoReferente } = useUnidadReferenteQuery(unidadId)
  const rotulos = useRotulos()
  const instrumentoLabel = rotulos.unidad

  return (
    <div className="flex flex-col gap-4">
      <EstructuraUnidad
        tituloUnidad={`Estructura ${deConArticulo(instrumentoLabel)}`}
        nombre={unidad?.nombre ?? nombreFallback}
        objetivos={unidad?.objetivos ?? []}
        fases={fasesDeContenidos(unidad?.contenidos ?? [])}
        nivel2Etiqueta={referente?.nivel2Etiqueta ?? rotulos.nivel2}
        enunciados={referente?.enunciados ?? []}
        seleccionadas={seleccionadas}
        onToggle={onToggle}
        disabled={disabled}
        invalid={evidenciasInvalidas}
        cargando={cargandoReferente}
        rotuloUnidad={instrumentoLabel}
        nivel1Etiqueta={referente?.nivel1Etiqueta ?? rotulos.nivel1}
        editarUnidadHref={disabled ? undefined : paths.app.planeadorUnidadEditar.getHref(String(unidadId))}
      />
      {criterios.length > 0 && (
        <CriteriosUnidadChecklist
          criterios={criterios}
          seleccionados={criteriosSeleccionados}
          onToggle={onToggleCriterio}
          disabled={disabled}
          actividadLabel={rotulos.actividad}
        />
      )}
    </div>
  )
}
