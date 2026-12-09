import { useMemo, useState } from "react"

import type { MatriculaGrupo } from "@/features/planeador/api/query/use-actividad-matriculas-grupo-query"
import type { Adaptacion } from "@/features/planeador/api/types/actividad"
import type { OpcionEstudiante } from "@/features/planeador/components/forms/form-editar-actividad/comun/components/estudiantes-actividad-selector"
import { TIPO_ADAPTACION_OTRO, useTipoAdaptacionCatalogQuery } from "@/features/planeador/api/query/catalogos-lista-valor"
import { esUrlValida, mensajeRegistroAplicacion } from "@/features/planeador/components/forms/form-editar-actividad/bloque-6-adaptaciones/lib/adaptacion-formulario"

export interface UseAdaptacionItemResult {
  setTocoEspecificacionTipo: (v: boolean) => void
  setTocoNombrePlantilla: (v: boolean) => void
  setTocoEnlace: (v: boolean) => void
  setTocoEstudiantes: (v: boolean) => void
  /** Rechazado en el picker (formato/tamaño): no llega a `adaptacion`. */
  errorArchivo: string | null
  setErrorArchivo: (v: string | null) => void
  especificacionTipoInvalida: boolean
  nombrePlantillaInvalida: boolean
  enlaceInvalido: boolean
  estudiantesInvalido: boolean
  /** Solo cuentan los que siguen siendo estudiantes de la actividad. */
  estudiantesSeleccionados: number[]
  opcionesEstudiantes: OpcionEstudiante[]
  /** BL6.4: con registro de aplicación no se quita la adaptación ni al estudiante (el back responde 23503). */
  mensajeRegistro: string | null
}

/** Estado "tocado", validaciones inline y derivados de una adaptación del Bloque 6. */
export function useAdaptacionItem(
  index: number,
  adaptacion: Adaptacion,
  matriculas: MatriculaGrupo[],
  submissionAttempts: number,
): UseAdaptacionItemResult {
  const { data: tipoOptions } = useTipoAdaptacionCatalogQuery()
  const [tocoEspecificacionTipo, setTocoEspecificacionTipo] = useState(false)
  const [tocoNombrePlantilla, setTocoNombrePlantilla] = useState(false)
  const [errorArchivo, setErrorArchivo] = useState<string | null>(null)
  const [tocoEnlace, setTocoEnlace] = useState(false)
  const [tocoEstudiantes, setTocoEstudiantes] = useState(false)

  const especificacionTipoInvalida =
    tocoEspecificacionTipo && adaptacion.tipo === TIPO_ADAPTACION_OTRO && !adaptacion.especificacionTipo.trim()
  const nombrePlantillaInvalida =
    tocoNombrePlantilla &&
    (adaptacion.versionModificada === "archivo" || adaptacion.versionModificada === "enlace") &&
    !adaptacion.nombrePlantilla.trim()
  const enlaceInvalido =
    tocoEnlace &&
    adaptacion.versionModificada === "enlace" &&
    adaptacion.versionModificadaRef !== "" &&
    !esUrlValida(adaptacion.versionModificadaRef)
  const estudiantesSeleccionados = useMemo(
    () => adaptacion.estudiantesIds.filter((id) => matriculas.some((m) => m.id === id)),
    [adaptacion.estudiantesIds, matriculas],
  )
  const estudiantesInvalido = (tocoEstudiantes || submissionAttempts > 0) && estudiantesSeleccionados.length === 0
  const registros = adaptacion.registrosAplicacion
  const opcionesEstudiantes = useMemo<OpcionEstudiante[]>(() => {
    const conRegistro = new Set((registros ?? []).map((r) => r.matriculaId))
    return matriculas.map((m) => ({
      id: m.id,
      nombre: m.nombre,
      fijo: conRegistro.has(m.id),
      motivo: conRegistro.has(m.id) ? "Tiene un registro de aplicación: no se puede quitar" : undefined,
    }))
  }, [matriculas, registros])
  const mensajeRegistro = mensajeRegistroAplicacion(
    index,
    tipoOptions?.find((o) => o.tipo === adaptacion.tipo)?.nombre ?? adaptacion.tipo,
    registros,
    matriculas,
  )

  return {
    setTocoEspecificacionTipo,
    setTocoNombrePlantilla,
    setTocoEnlace,
    setTocoEstudiantes,
    errorArchivo,
    setErrorArchivo,
    especificacionTipoInvalida,
    nombrePlantillaInvalida,
    enlaceInvalido,
    estudiantesInvalido,
    estudiantesSeleccionados,
    opcionesEstudiantes,
    mensajeRegistro,
  }
}
