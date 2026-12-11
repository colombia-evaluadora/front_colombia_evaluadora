import { useCallback, useState } from "react"

import { useTodasRevisionCuestionarioQuery } from "@/features/planeador/api/query/use-cuestionario-query"
import type { RevisionCuestionario } from "@/features/planeador/api/types/cuestionario"
import { useCuestionarioPermiso } from "@/features/planeador/hooks/use-cuestionario-permiso"
import { filasListas } from "@/features/planeador/lib/revision-cuestionario"

export type DialogoRevision =
  | { tipo: "revisar"; fila: RevisionCuestionario }
  | { tipo: "valorar"; fila: RevisionCuestionario }
  | { tipo: "publicar"; filas: RevisionCuestionario[] }
  | { tipo: "publicar-todos" }

interface Options {
  actividadId: number
  /** `false` en una actividad sin cuestionario: no pide nada. */
  habilitado: boolean
  periodoCerrado: boolean
}

/** Estado compartido de Revisar cuestionario: lo usan la tabla de revisión y el menú del estudiante en el Registro de resultados. */
export function useRevisionCuestionario({ actividadId, habilitado, periodoCerrado }: Options) {
  const { puedeEditar } = useCuestionarioPermiso()
  const [dialogo, setDialogo] = useState<DialogoRevision | null>(null)
  const { data: filas = [] } = useTodasRevisionCuestionarioQuery(actividadId, { enabled: habilitado })
  // Estables: las columnas de la tabla se memorizan sobre ellos.
  const revisar = useCallback((fila: RevisionCuestionario) => setDialogo({ tipo: "revisar", fila }), [])
  const valorar = useCallback((fila: RevisionCuestionario) => setDialogo({ tipo: "valorar", fila }), [])
  const publicar = useCallback((publicables: RevisionCuestionario[]) => setDialogo({ tipo: "publicar", filas: publicables }), [])
  const publicarTodos = useCallback(() => setDialogo({ tipo: "publicar-todos" }), [])
  const cerrar = useCallback(() => setDialogo(null), [])

  return {
    actividadId,
    periodoCerrado,
    puedeEditar,
    filas,
    listos: filasListas(filas),
    filaDe: (pkTactividadEstudiante: number) => filas.find((f) => f.pkTactividadEstudiante === pkTactividadEstudiante),
    dialogo,
    revisar,
    valorar,
    publicar,
    publicarTodos,
    cerrar,
  }
}

export type RevisionCuestionarioControl = ReturnType<typeof useRevisionCuestionario>
