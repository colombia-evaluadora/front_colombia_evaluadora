import { useEffect } from "react"

import type { FormActividad } from "@/features/planeador/components/forms/form-editar-actividad/comun/types"
import {
  completarContexto,
  type EstadoContexto,
} from "@/features/planeador/components/forms/form-editar-actividad/bloque-1-contexto/lib/contexto-actividad"

/**
 * Completa Grado/Grupo/Asignatura cuando el detalle solo trae parte (ver `completarContexto`): cruza con
 * `docentes/grupos` y `docentes/grado-asignatura` y escribe en el form lo que falte.
 */
export function useAutocompletarContexto(
  form: FormActividad,
  estado: EstadoContexto,
  docenteGrupos: Parameters<typeof completarContexto>[1],
  gradoGrupos: Parameters<typeof completarContexto>[2],
  docenteGradoAsignatura: Parameters<typeof completarContexto>[3],
): void {
  const { gradoId, grupoId, asignaturaId, grado, asignatura } = estado
  useEffect(() => {
    const campos = completarContexto(
      { gradoId, grupoId, asignaturaId, grado, asignatura },
      docenteGrupos,
      gradoGrupos,
      docenteGradoAsignatura,
    )
    if (!campos) return
    for (const [campo, valor] of Object.entries(campos)) {
      ;(form.setFieldValue as (c: string, v: unknown) => void)(campo, valor)
    }
  }, [gradoId, grupoId, asignaturaId, grado, asignatura, docenteGrupos, gradoGrupos, docenteGradoAsignatura, form])
}
