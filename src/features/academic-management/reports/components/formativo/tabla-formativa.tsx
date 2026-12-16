"use no memo"

import * as React from "react"

import { DataTable, DataTableViewOptions } from "@/components/data-table"
import { Badge } from "@/components/ui/badge"
import { useDataTable } from "@/hooks/use-data-table"

import type {
  EstudianteFormativo,
  ObjetivoObservacion,
} from "@/features/academic-management/reports/api/types/formativo"
import { BarraSeleccionFormativa } from "@/features/academic-management/reports/components/formativo/barra-seleccion-formativa"
import { crearColumnasFormativo } from "@/features/academic-management/reports/components/formativo/columns-formativo"
import { DetalleFormativoEstudiante } from "@/features/academic-management/reports/components/formativo/detalle-formativo-estudiante"
import { EstadoPeriodoBadge } from "@/features/academic-management/reports/components/formativo/estado-observacion-badge"
import { ObservacionPeriodoDialogs } from "@/features/academic-management/reports/components/observacion/observacion-periodo-dialogs"
import { useObservacionPeriodo } from "@/features/academic-management/reports/hooks/use-observacion-periodo"
import { objetivosDeSeleccion, objetivosObservacion } from "@/features/academic-management/reports/utils/agrupar-formativo"

const SIN_FILTROS_NI_PAGINAS = {
  pageIndex: 0,
  pageSize: 1000,
  goToPage: () => {},
  setPageSize: () => {},
  sorting: [],
  setSorting: () => {},
}

interface TablaFormativaProps {
  estudiantes: EstudianteFormativo[]
  periodoId: number
  periodoNombre: string
  grupoEtiqueta: string
  /** Texto del estado del período tal como lo manda el back en cada fila. */
  estadoPeriodo: string
  puedeObservar: boolean
  seleccionados: Set<number>
  onToggleEstudiante: (matriculaId: number) => void
  onSeleccionarTodos: (matriculaIds: number[]) => void
  onQuitarSeleccion: () => void
}

/** Un período de un grupo Formativo: encabezado, barra de selección, tabla con detalle por área y diálogos de observación. */
export function TablaFormativa({
  estudiantes,
  periodoId,
  periodoNombre,
  grupoEtiqueta,
  estadoPeriodo,
  puedeObservar,
  seleccionados,
  onToggleEstudiante,
  onSeleccionarTodos,
  onQuitarSeleccion,
}: TablaFormativaProps) {
  const [expandidos, setExpandidos] = React.useState<ReadonlySet<number>>(new Set())
  const observacion = useObservacionPeriodo(periodoId)

  function toggleExpandido(matriculaId: number) {
    setExpandidos((prev) => {
      const next = new Set(prev)
      if (next.has(matriculaId)) next.delete(matriculaId)
      else next.add(matriculaId)
      return next
    })
  }

  function generarDe(objetivos: ObjetivoObservacion[]) {
    if (objetivos.length === 1) void observacion.generarIndividual(objetivos[0])
    else void observacion.generarLote(objetivos)
  }

  const columns = crearColumnasFormativo({
    estudiantes,
    seleccionados,
    onToggleEstudiante,
    onToggleTodos: () => onSeleccionarTodos(estudiantes.map((e) => e.matriculaId)),
    expandidos,
    onToggleExpandido: toggleExpandido,
    puedeObservar,
    onGenerar: (estudiante) => generarDe(objetivosObservacion(estudiante)),
  })

  const { table } = useDataTable({
    ...SIN_FILTROS_NI_PAGINAS,
    columns,
    data: estudiantes,
    pageCount: 1,
    getRowId: (e) => String(e.matriculaId),
    columnVisibilityStorageKey: "informes-formativo-columnas",
  })

  const marcados = estudiantes.filter((e) => seleccionados.has(e.matriculaId)).length

  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-base font-semibold">
          {grupoEtiqueta} · {periodoNombre}
        </h3>
        <EstadoPeriodoBadge estado={estadoPeriodo} />
        <Badge variant="soft" color="info">
          Enfoque Formativo
        </Badge>
      </div>

      <BarraSeleccionFormativa
        seleccionados={marcados}
        puedeObservar={puedeObservar}
        generando={observacion.generando}
        onQuitarSeleccion={onQuitarSeleccion}
        onGenerar={() => generarDe(objetivosDeSeleccion(estudiantes, seleccionados))}
      />

      <DataTable
        table={table}
        isPending={false}
        isError={false}
        onRetry={() => {}}
        emptyMessage="No se encontraron estudiantes para lo seleccionado."
        renderSubRow={(row) =>
          expandidos.has((row.original as EstudianteFormativo).matriculaId) ? (
            <DetalleFormativoEstudiante
              estudiante={row.original as EstudianteFormativo}
              puedeObservar={puedeObservar}
              onGenerar={(objetivo) => void observacion.generarIndividual(objetivo)}
            />
          ) : null
        }
      />
      <div className="flex justify-end">
        <DataTableViewOptions table={table} />
      </div>

      <ObservacionPeriodoDialogs
        controlador={observacion}
        periodoId={periodoId}
        periodoNombre={periodoNombre}
        grupoEtiqueta={grupoEtiqueta}
      />
    </section>
  )
}
