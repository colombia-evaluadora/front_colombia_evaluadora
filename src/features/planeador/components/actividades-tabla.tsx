"use no memo"

import { useMemo, useState } from "react"
import { useNavigate } from "@tanstack/react-router"

import { DataTable, DataTableViewOptions } from "@/components/data-table"
import { useNotify } from "@/components/notice/notice-context"
import { Pagination } from "@/components/pagination"
import { paths } from "@/config/paths"
import { useDataTable } from "@/hooks/use-data-table"
import { useTablePagination } from "@/hooks/use-table-pagination"
import { getErrorMessage } from "@/lib/api-client"
import { useGradeSubjectLabel } from "@/features/establishment/academic-period/api/query/use-study-plan-subject-label"

import { useExportarActividadesJson } from "@/features/planeador/api/mutations/exportar-actividades-json"
import {
  ROTULO_ACTIVIDAD_FALLBACK,
  rotuloEnMinuscula,
} from "@/features/planeador/api/query/use-rotulo-actividad-query"
import { terminacionRotulo } from "@/features/academic-management/commons/utils/rotulos"
import { primeraMayuscula } from "@/features/planeador/lib/calendario-niveles"
import { useUnidadesTabsQuery } from "@/features/planeador/api/query/use-unidades-tabs-query"
import type { Actividad } from "@/features/planeador/api/types/actividad"
import { DialogDeleteActividad } from "@/features/planeador/components/dialogs/dialog-delete-actividad"
import { DialogReplicarActividad } from "@/features/planeador/components/dialogs/dialog-replicar-actividad"
import {
  createActividadColumns,
  esActividadPreescolar,
} from "@/features/planeador/components/table/columns-actividades"
import type { usePlaneadorActividadesTabla } from "@/features/planeador/hooks/use-planeador-actividades-tabla"
import { usePlaneadorSoloLectura } from "@/features/planeador/hooks/use-planeador-solo-lectura"
import { downloadJson } from "@/features/planeador/lib/download-json"
import { resolveInstrumentoLabel } from "@/features/planeador/api/query/use-unidades-tabs-query"

interface ActividadesTablaProps {
  tabla: ReturnType<typeof usePlaneadorActividadesTabla>
  buscar: string | undefined
  /** Rótulo plural de la ejecución en minúscula ("actividades"/"experiencias"). */
  rotuloPlural: string
  /** Rótulo de la unidad del nivel que se ve («Proyecto pedagógico»), encabezado de su columna. */
  rotuloUnidad: string
  /** Rótulo de la ejecución del nivel que se ve («Experiencia»); sin él (varios), el de la primera fila. */
  rotuloEjecucion?: string
  onVer: (actividad: Actividad) => void
  onRegistrar: (actividad: Actividad) => void
  onCalificarMultiple: (actividad: Actividad) => void
}

/** Listado de la pestaña Actividades/Experiencias (A.2.ACT.1): tabla con ⋮ por fila. */
export function ActividadesTabla({
  tabla,
  buscar,
  rotuloPlural,
  rotuloUnidad,
  rotuloEjecucion,
  onVer,
  onRegistrar,
  onCalificarMultiple,
}: ActividadesTablaProps) {
  const navigate = useNavigate()
  const { notify } = useNotify()
  const { soloLectura } = usePlaneadorSoloLectura()
  const paginacion = useTablePagination()
  const { data: unidadTabs } = useUnidadesTabsQuery()
  const [replicando, setReplicando] = useState<Actividad | null>(null)
  const [eliminando, setEliminando] = useState<Actividad | null>(null)

  const exportarJson = useExportarActividadesJson({
    mutationConfig: {
      onSuccess: (exportadas, variables) => {
        downloadJson(`actividad-${variables.ids?.[0]}.json`, exportadas)
        const rotuloEjecucion = actividades.find((a) => a.id === variables.ids?.[0])?.rotuloEjecucion ?? ROTULO_ACTIVIDAD_FALLBACK
        notify(`${primeraMayuscula(rotuloEnMinuscula(rotuloEjecucion))} exportad${terminacionRotulo(rotuloEjecucion)}.`)
      },
      onError: (error) => notify(getErrorMessage(error), { variant: "error" }),
    },
  })

  const { actividades } = tabla
  const todasPreescolar = actividades.length > 0 && actividades.every(esActividadPreescolar)
  // Por fila, el del referente de su grado; sin grado, el del nivel que se ve (no el genérico).
  const rotuloUnidadDe = (actividad: Actividad) =>
    resolveInstrumentoLabel(actividad.gradoId, unidadTabs, "") || rotuloUnidad
  const anio = actividades[0]?.fechaInicio.slice(0, 4)
  // Regla 14: el del referente de los grados que se listan; si difieren, el genérico.
  const areas = [
    ...new Set(
      actividades
        .map((a) => unidadTabs?.find((t) => a.gradoId != null && t.gradoIds.includes(a.gradoId))?.rotuloArea)
        .filter(Boolean),
    ),
  ]
  const rotuloArea: string =
    (areas.length === 1 ? areas[0] : undefined) ?? (todasPreescolar ? "Dimensión" : "Asignatura")

  // Reglas 14 y 95: el rótulo del [Área] sale del referente del grado.
  const rotuloArea = useGradeSubjectLabel(actividades[0]?.gradoId, todasPreescolar)

  const columns = useMemo(
    () =>
      createActividadColumns({
        rotuloArea,
        rotuloUnidad,
        conTipo: !todasPreescolar,
        rotuloEjecucion: rotuloEnMinuscula(
          rotuloEjecucion ?? actividades[0]?.rotuloEjecucion ?? ROTULO_ACTIVIDAD_FALLBACK,
        ),
        soloLectura,
        rotuloUnidadDe: (actividad) => `Sin ${rotuloUnidadDe(actividad).toLowerCase()}`,
        anioEncabezado: anio ? ` (${anio})` : "",
        onVer,
        onModificar: (actividad) => void navigate({ to: paths.app.planeadorActividadEditar.getHref(String(actividad.id)) }),
        onReplicar: setReplicando,
        onRegistrar,
        onCalificarMultiple,
        onExportar: (actividad) => exportarJson.mutate({ ids: [actividad.id] }),
        onEliminar: setEliminando,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `exportarJson.mutate` es estable
    [todasPreescolar, rotuloArea, actividades, rotuloUnidad, rotuloEjecucion, soloLectura, unidadTabs, anio, onVer, onRegistrar, onCalificarMultiple, navigate],
  )

  const pageCount = Math.max(1, Math.ceil(tabla.totalCount / paginacion.pageSize))
  const { table } = useDataTable({
    ...paginacion,
    columns,
    data: actividades,
    pageCount,
    getRowId: (a) => String(a.id),
    columnVisibilityStorageKey: "planeador-actividades-column-visibility",
    initialColumnVisibility: {},
  })

  return (
    <div className="flex flex-col">
      <p className="text-muted-foreground pb-3 text-sm">
        {tabla.totalCount} {rotuloPlural}
      </p>
      <DataTable
        table={table}
        isPending={tabla.isPending}
        isError={tabla.isError}
        onRetry={() => void tabla.refetch()}
        errorMessage={tabla.error ? getErrorMessage(tabla.error) : undefined}
        emptyMessage={buscar ? `Sin registros que coincidan con "${buscar}".` : `Aún no hay ${rotuloPlural}.${soloLectura ? "" : ` Use + Agregar para planear ${terminacionRotulo(rotuloEjecucion ?? ROTULO_ACTIVIDAD_FALLBACK) === "a" ? "la primera" : "el primero"}.`}`}
        growColumnId="nombre"
      />
      <Pagination
        viewOptions={<DataTableViewOptions table={table} />}
        pageIndex={paginacion.pageIndex}
        pageCount={pageCount}
        canPrev={paginacion.pageIndex > 0}
        canNext={paginacion.pageIndex + 1 < pageCount}
        onPageChange={paginacion.goToPage}
        totalCount={tabla.totalCount}
        pageSize={paginacion.pageSize}
        onPageSizeChange={paginacion.setPageSize}
      />

      {replicando && (
        <DialogReplicarActividad actividad={replicando} open onOpenChange={(open) => !open && setReplicando(null)} />
      )}
      {eliminando && (
        <DialogDeleteActividad
          actividad={eliminando}
          open
          onOpenChange={(open) => !open && setEliminando(null)}
        />
      )}
    </div>
  )
}
