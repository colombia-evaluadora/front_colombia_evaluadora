import { useEffect } from "react"
import { useSelector } from "@tanstack/react-form"

import { useProgramacionActividadQuery } from "@/features/planeador/api/query/use-programacion-actividad-query"
import { usePlaneadorPeriodosEvaluacionQuery } from "@/features/planeador/api/query/use-planeador-periodos-evaluacion-query"
import { esActividadConCuestionario } from "@/features/planeador/lib/adaptacion-cuestionario"
import { useRotulos } from "@/features/planeador/components/forms/form-editar-actividad/comun/hooks/use-rotulos-referente"
import { formatDiaCorto, precargarPredeterminado } from "@/features/planeador/components/forms/form-editar-actividad/comun/lib/helpers"
import { plural } from "@/features/planeador/components/forms/form-editar-actividad/comun/lib/rotulos-texto"
import type { FormActividad } from "@/features/planeador/components/forms/form-editar-actividad/comun/types"
import {
  periodosCerrados,
  rangosDePeriodos,
} from "@/features/planeador/components/forms/form-editar-actividad/bloque-4-programacion/lib/periodo-cerrado"
import {
  duracionMaxima,
  semanaDe,
} from "@/features/planeador/components/forms/form-editar-actividad/bloque-4-programacion/lib/semana-cronograma"

/** Códigos de ESPACIO_INTERACCION que cambian lo que pide el formulario (los `pk` no son estables). */
const ESPACIO_SIN = "SIN_ESPACIO"

/**
 * Estado derivado y efectos del Bloque 4: configuración de programación, días bloqueados (inhábiles y periodos
 * cerrados, Regla 108), rango de la semana, valores por defecto de unidad de duración y espacio, tope de
 * duración y bloqueo del espacio con participaciones (FRM.6a).
 */
export function useProgramacionForm(form: FormActividad, disabled: boolean) {
  const rotulos = useRotulos()
  const grupoId = useSelector(form.store, (state) => state.values.grupoId)
  const asignaturaId = useSelector(form.store, (state) => state.values.asignaturaId)
  const unidadId = useSelector(form.store, (state) => state.values.unidad.id)
  const { data: programacion, isPending } = useProgramacionActividadQuery(grupoId, asignaturaId, unidadId)
  const listas = programacion?.listas
  // Periodos de evaluación cerrados: el backend rechaza actividades ahí, se deshabilitan esos días.
  const { data: periodosEvaluacion = [] } = usePlaneadorPeriodosEvaluacionQuery()
  const periodoAcademicoId = programacion?.periodoAcademico?.id
  const cerrados =
    periodoAcademicoId == null
      ? []
      : periodosCerrados(periodosEvaluacion.filter((p) => p.periodoAcademicoId === periodoAcademicoId))
  const rangosBloqueados = [...rangosDePeriodos(cerrados), ...(programacion?.diasInhabiles ?? [])]
  const avisoCerrados =
    cerrados.length > 0
      ? `Periodo cerrado: ${cerrados
          .map((p) => `${p.nombre} (${formatDiaCorto(p.startDate)} – ${formatDiaCorto(p.endDate)})`)
          .join(", ")}. No se pueden programar ${plural(rotulos.actividad)} en esas fechas.`
      : null

  const submissionAttempts = useSelector(form.store, (state) => state.submissionAttempts)
  const fechaInicio = useSelector(form.store, (state) => state.values.fechaInicio)
  const fechaCierre = useSelector(form.store, (state) => state.values.fechaCierre)
  const calendarioInicio = programacion?.semanaCronograma.calendarioInicio ?? null
  // Rango de la semana: entre la de la fecha de inicio y la de cierre; sin fechas, el del periodo.
  const semanaMin = semanaDe(fechaInicio, calendarioInicio) ?? programacion?.semanaCronograma.min ?? null
  const semanaMax = semanaDe(fechaCierre, calendarioInicio) ?? programacion?.semanaCronograma.max ?? null

  // Con fechas elegidas la semana nace calculada (la de la fecha de inicio).
  const semanaActual = useSelector(form.store, (state) => state.values.semana)
  const semanaDeInicio = semanaDe(fechaInicio, calendarioInicio)
  useEffect(() => {
    if (disabled || semanaActual || semanaDeInicio == null || !fechaCierre) return
    precargarPredeterminado(form, "semana", String(semanaDeInicio))
  }, [disabled, semanaActual, semanaDeInicio, fechaCierre, form])

  // Unidad de duración y espacio nacen con el valor que dicta la configuración (sin ensuciar el form).
  const unidadDuracionId = useSelector(form.store, (state) => state.values.unidadDuracionId)
  const espacioInteraccionId = useSelector(form.store, (state) => state.values.espacioInteraccionId)
  const unidadPorDefecto = listas?.unidadesDuracion.find((u) => u.valor === programacion?.duracionEstimada.unidad)
  const espacioPorDefecto = listas?.espaciosInteraccion.find((e) => e.valor === ESPACIO_SIN)
  useEffect(() => {
    if (disabled || unidadDuracionId != null || !unidadPorDefecto) return
    precargarPredeterminado(form, "unidadDuracionId", unidadPorDefecto.id)
  }, [disabled, unidadDuracionId, unidadPorDefecto, form])
  useEffect(() => {
    if (disabled || espacioInteraccionId != null || !espacioPorDefecto) return
    precargarPredeterminado(form, "espacioInteraccionId", espacioPorDefecto.id)
  }, [disabled, espacioInteraccionId, espacioPorDefecto, form])

  const espacioElegido = listas?.espaciosInteraccion.find((e) => e.id === espacioInteraccionId)
  const herramientasOpcionales = useSelector(form.store, (state) => esActividadConCuestionario(state.values))
  const espacioValor = espacioElegido?.valor
  const espacioValorForm = useSelector(form.store, (state) => state.values.espacioInteraccionValor)
  useEffect(() => {
    if (disabled || espacioValor == null || espacioValor === espacioValorForm) return
    precargarPredeterminado(form, "espacioInteraccionValor", espacioValor)
  }, [disabled, espacioValor, espacioValorForm, form])
  const unidadElegida = listas?.unidadesDuracion.find((u) => u.id === unidadDuracionId)
  const duracionMax = duracionMaxima(programacion?.duracionEstimada, unidadElegida?.valor)

  // FRM.6a: con participaciones el espacio no cambia (el back lo rechazaría igual con ese mismo texto).
  const espacioBloqueado = useSelector(form.store, (state) => state.values.espacioTieneContenido === true)

  return {
    rotulos,
    grupoId,
    asignaturaId,
    programacion,
    isPending,
    listas,
    rangosBloqueados,
    avisoCerrados,
    submissionAttempts,
    fechaInicio,
    calendarioInicio,
    semanaMin,
    semanaMax,
    espacioElegido,
    herramientasOpcionales,
    duracionMax,
    espacioBloqueado,
  }
}
