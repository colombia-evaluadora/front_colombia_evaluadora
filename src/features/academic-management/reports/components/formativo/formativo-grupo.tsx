import * as React from "react"

import { getErrorMessage } from "@/lib/api-client"

import { useInformeFormativoQuery } from "@/features/academic-management/reports/api/query/use-informe-formativo-query"
import { AvisoObservacionDesactualizada } from "@/features/academic-management/reports/components/formativo/aviso-observacion-desactualizada"
import { TablaFormativa } from "@/features/academic-management/reports/components/formativo/tabla-formativa"
import {
  agruparFormativo,
  agruparPorPeriodo,
  avisosDesactualizadas,
  estadoDelPeriodo,
} from "@/features/academic-management/reports/utils/agrupar-formativo"

interface FormativoGrupoProps {
  grupoId: number
  grupoEtiqueta: string
  /** Solo períodos reales: el Final anual sigue su propio flujo. */
  periodos: number[]
  busqueda: string
  puedeObservar: boolean
  seleccionados: Set<number>
  onToggleEstudiante: (matriculaId: number) => void
  onSeleccionarTodos: (matriculaIds: number[]) => void
  onQuitarSeleccion: () => void
}

function coincide(nombre: string, documento: string | null, busqueda: string): boolean {
  const texto = busqueda.trim().toLowerCase()
  if (!texto) return true
  return nombre.toLowerCase().includes(texto) || (documento ?? "").includes(texto)
}

/** Vista de un grupo de referente Formativo (`/informes/formativo`): una tabla por período marcado. */
export function FormativoGrupo({
  grupoId,
  grupoEtiqueta,
  periodos,
  busqueda,
  puedeObservar,
  seleccionados,
  onToggleEstudiante,
  onSeleccionarTodos,
  onQuitarSeleccion,
}: FormativoGrupoProps) {
  const consulta = useInformeFormativoQuery({ grupoId, periodos })

  const estudiantes = React.useMemo(() => agruparFormativo(consulta.data ?? []), [consulta.data])
  const visibles = estudiantes.filter((e) => coincide(e.nombre, e.documento, busqueda))
  const secciones = agruparPorPeriodo(visibles)

  if (periodos.length === 0) return null
  if (consulta.isPending) {
    return <p className="py-8 text-center text-sm text-muted-foreground">Cargando informe…</p>
  }
  if (consulta.isError) {
    return <p className="py-8 text-center text-sm text-red">{getErrorMessage(consulta.error)}</p>
  }

  return (
    <div className="flex flex-col gap-6">
      <AvisoObservacionDesactualizada avisos={avisosDesactualizadas(visibles)} />
      {secciones.length === 0 && (
        <p className="py-8 text-center text-sm text-muted-foreground">No se encontraron estudiantes para lo seleccionado.</p>
      )}
      {secciones.map((seccion) => (
        <TablaFormativa
          key={seccion.periodoId}
          estudiantes={seccion.estudiantes}
          periodoId={seccion.periodoId}
          periodoNombre={seccion.periodoNombre}
          grupoEtiqueta={grupoEtiqueta}
          estadoPeriodo={estadoDelPeriodo(seccion.estudiantes)}
          puedeObservar={puedeObservar}
          seleccionados={seleccionados}
          onToggleEstudiante={onToggleEstudiante}
          onSeleccionarTodos={onSeleccionarTodos}
          onQuitarSeleccion={onQuitarSeleccion}
        />
      ))}
    </div>
  )
}
