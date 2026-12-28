import { useState } from "react"

import type { FormActividad } from "@/features/planeador/components/forms/form-editar-actividad/comun/types"
import { grupoLabel } from "@/features/planeador/components/forms/form-editar-actividad/bloque-1-contexto/lib/contexto-actividad"

interface GrupoDocente {
  grupoId: number
  gradoId: number
  gradoNombre: string
  grupoCodigo: string
  grupoNombre: string
}

/**
 * Cambio de Grado/Grupo (FRM.5): fija grado, grupo y réplicas, y limpia asignatura, unidad, estudiantes y
 * evidencias. `avisoLimpieza` cuenta las limpiezas (su `key` remonta el aviso aunque se hubiera cerrado).
 */
export function useCambioGrupos(
  form: FormActividad,
  docenteGrupos: GrupoDocente[],
  onDependientesLimpiadas?: () => void,
  /** Desde una secuencia (Regla 23): área, secuencia y evidencias son heredadas y no se limpian. */
  contextoHeredado = false,
): { avisoLimpieza: number; cambiarGrupos: (ids: number[]) => void } {
  const [avisoLimpieza, setAvisoLimpieza] = useState(0)

  function limpiarDependientes() {
    const habiaAlgo =
      form.getFieldValue("asignaturaId") != null ||
      form.getFieldValue("unidad").id !== 0 ||
      form.getFieldValue("matriculasIds").length > 0 ||
      form.getFieldValue("evidenciasIds").length > 0
    form.setFieldValue("matriculasIds", [])
    form.setFieldValue("asignarTodoElGrupo", !form.getFieldValue("esRecuperacion"))
    form.setFieldValue("matriculasReplicasIds", undefined)
    if (contextoHeredado) return
    form.setFieldValue("asignaturaId", undefined)
    form.setFieldValue("asignatura", "")
    form.setFieldValue("unidad", { id: 0, nombre: "" })
    form.setFieldValue("evidenciasIds", [])
    form.setFieldValue("criteriosUnidadIds", [])
    if (habiaAlgo) {
      setAvisoLimpieza((n) => n + 1)
      onDependientesLimpiadas?.()
    }
  }

  function cambiarGrupos(ids: number[]) {
    const [principal, ...replicas] = ids
    // Con el contexto heredado siempre queda un grupo del grado de la secuencia.
    if (principal == null && contextoHeredado) return
    if (principal == null) {
      form.setFieldValue("gradoId", undefined)
      form.setFieldValue("grado", "")
      form.setFieldValue("grupoId", undefined)
      form.setFieldValue("grupo", "")
      form.setFieldValue("gruposReplicasIds", [])
      limpiarDependientes()
      return
    }
    const combo = docenteGrupos.find((g) => g.grupoId === principal)
    if (!combo) return
    form.setFieldValue("gradoId", combo.gradoId)
    form.setFieldValue("grado", combo.gradoNombre)
    form.setFieldValue("grupoId", combo.grupoId)
    form.setFieldValue("grupo", grupoLabel(combo))
    form.setFieldValue("gruposReplicasIds", replicas)
    // FRM.5: cambiar Grado/Grupo invalida asignatura, unidad, estudiantes y evidencias.
    limpiarDependientes()
  }

  return { avisoLimpieza, cambiarGrupos }
}
