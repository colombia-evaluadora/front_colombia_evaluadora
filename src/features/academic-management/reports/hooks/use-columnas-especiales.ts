import * as React from "react"

import type { FilaInforme } from "@/features/academic-management/reports/api/types"
import type { ColumnasEspeciales } from "@/features/academic-management/reports/components/table/columnas-especiales"
import type { NotaExternaACorregir } from "@/features/academic-management/reports/components/externa/dialog-corregir-externa"
import { useAdscripcionGrupo } from "@/features/academic-management/reports/hooks/use-adscripcion-grupo"
import { usePlanillasExternas } from "@/features/academic-management/reports/hooks/use-planillas-externas"
import type { ColumnaAsignatura } from "@/features/academic-management/reports/utils/agrupar-filas"
import { agruparAdscripcion, agruparExternas, claveFilaExterna } from "@/features/academic-management/reports/utils/formato-externa"

interface UseColumnasEspecialesParams {
  grupoId: number
  periodosReales: number[]
  /** Datos sin filtrar del grupo: las áreas externas no desaparecen al buscar. */
  filas: FilaInforme[]
  columnas: ColumnaAsignatura[]
  habilitado: boolean
  puedeEditar: boolean
}

/** Columnas de adscripción y de instituciones externas de la tabla Evaluativa, y la nota externa que se está corrigiendo. */
export function useColumnasEspeciales({
  grupoId,
  periodosReales,
  filas,
  columnas,
  habilitado,
  puedeEditar,
}: UseColumnasEspecialesParams) {
  const [corregir, setCorregir] = React.useState<NotaExternaACorregir | null>(null)
  const planilla = usePlanillasExternas(grupoId, periodosReales, habilitado && puedeEditar)
  const porMatricula = useAdscripcionGrupo(grupoId, habilitado)

  const externas = React.useMemo(() => (habilitado ? agruparExternas(filas, planilla) : []), [habilitado, filas, planilla])
  const adscripcion = React.useMemo(() => agruparAdscripcion([...porMatricula.values()]), [porMatricula])
  const columnasRegulares = React.useMemo(() => {
    const idsExternos = new Set(externas.flatMap((g) => g.columnas.map((c) => c.id)))
    return columnas.filter((c) => !idsExternos.has(c.id))
  }, [columnas, externas])

  const especiales = React.useMemo<ColumnasEspeciales>(
    () => ({
      adscripcion,
      porMatricula,
      externas,
      cursaExterna: new Set(planilla.map(claveFilaExterna)),
      puedeCorregirExterna: puedeEditar,
      onCorregirExterna: (objetivo) => setCorregir({ ...objetivo, grupoId }),
    }),
    [adscripcion, porMatricula, externas, planilla, puedeEditar, grupoId],
  )

  return {
    especiales,
    columnasRegulares,
    hayExternas: externas.length > 0,
    corregir,
    cerrarCorreccion: () => setCorregir(null),
  }
}
