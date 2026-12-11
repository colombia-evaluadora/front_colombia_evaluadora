import * as React from "react"

import { AccionBarra, AccionesSecundarias } from "@/components/layout/acciones-secundarias"
import { TableScreenActions } from "@/components/layout/table-screen"
import { DatosDelBadge } from "@/components/offline/datos-del-badge"
import { OfflineEmptyState } from "@/components/offline/offline-empty-state"
import { SearchQueryBar } from "@/components/search/search-query-bar"
import { CheckIcon } from "@/components/ui/icons"
import { getErrorMessage } from "@/lib/api-client"
import { TTL_OFFLINE } from "@/lib/offline/query-meta"
import { isOfflineWithoutData } from "@/lib/offline/query-status"
import { useConnectivity } from "@/lib/offline/use-connectivity"

import { useInformeGrupoQuery } from "@/features/academic-management/reports/api/query/use-informe-grupo-query"
import { useUltimaActualizacionQuery } from "@/features/academic-management/reports/api/query/use-ultima-actualizacion-query"
import type { FilaInforme } from "@/features/academic-management/reports/api/types"
import { DialogHomologadaOrigen, type HomologadaSeleccionada } from "@/features/academic-management/reports/components/dialogs/dialog-homologada-origen"
import { AccionesExternas } from "@/features/academic-management/reports/components/externa/acciones-externas"
import type { PeriodoExterna } from "@/features/academic-management/reports/components/externa/dialog-registrar-externas"
import { FormativoGrupo } from "@/features/academic-management/reports/components/formativo/formativo-grupo"
import { PeriodosEstadoBarra } from "@/features/academic-management/reports/components/periodos-estado-barra"
import { GradesTable } from "@/features/academic-management/reports/components/table/grades-table"
import { ObservacionesTable } from "@/features/academic-management/reports/components/table/observaciones-table"
import { useColumnasEspeciales } from "@/features/academic-management/reports/hooks/use-columnas-especiales"
import { agruparPorEstudiante, columnasDeFilas } from "@/features/academic-management/reports/utils/agrupar-filas"
import type { MarcasPeriodo } from "@/features/academic-management/reports/utils/periodos-marcados"

function coincide(fila: FilaInforme, busqueda: string): boolean {
  const texto = busqueda.trim().toLowerCase()
  if (!texto) return true
  return fila.nombreCompleto.toLowerCase().includes(texto) || (fila.documento ?? "").includes(texto)
}

interface GrupoTabContentProps {
  grupoId: number
  grupoEtiqueta: string
  esFormativo: boolean
  /** Períodos reales marcados, con nombre: la tabla Formativa y el modal de notas externas parten de ellos. */
  periodosExterna: PeriodoExterna[]
  observacionLabel: string
  periodos: number[]
  busqueda: string
  onBusquedaChange: (texto: string) => void
  seleccionados: Set<number>
  onToggleEstudiante: (matriculaId: number) => void
  onSeleccionarTodos: (matriculaIds: number[]) => void
  onQuitarSeleccion: () => void
  onGuardar: () => void
  guardando: boolean
  onAbrirObservacion: (fila: FilaInforme) => void
  puedeObservar: boolean
  /** Permiso INFORMES/EDITAR y rol que no sea solo docente/director. */
  puedeEscribir: boolean
  /** Lo seleccionado (y marcado) tiene notas pendientes por consolidar. */
  hayPorConsolidar: boolean
  /** Varios períodos reales a la vista: check por período en "Pe". */
  mostrarMarcas: boolean
  marcas: MarcasPeriodo
  onToggleMarca: (matriculaId: number, periodoId: number) => void
  /** Historial y Exportar: secundarias de la línea del buscador (en celular, en el ⋮). */
  accionesSecundarias: React.ReactNode
  /** Generar boletín: el primario, al final de la línea. */
  accionPrincipal: React.ReactNode
  /** Abre el modal de guardar definitivas del período. */
  onGuardarDefinitivas: (grupoId: number, periodoId: number, etiqueta: string) => void
}

export function GrupoTabContent({
  grupoId,
  grupoEtiqueta,
  esFormativo,
  periodosExterna,
  observacionLabel,
  periodos,
  busqueda,
  onBusquedaChange,
  seleccionados,
  onToggleEstudiante,
  onSeleccionarTodos,
  onQuitarSeleccion,
  onGuardar,
  guardando,
  onAbrirObservacion,
  puedeObservar,
  puedeEscribir,
  hayPorConsolidar,
  mostrarMarcas,
  marcas,
  onToggleMarca,
  accionesSecundarias,
  accionPrincipal,
  onGuardarDefinitivas,
}: GrupoTabContentProps) {
  const [homologada, setHomologada] = React.useState<HomologadaSeleccionada | null>(null)
  const guardarDefinitivasDelGrupo = React.useCallback(
    (periodoId: number, etiqueta: string) => onGuardarDefinitivas(grupoId, periodoId, etiqueta),
    [onGuardarDefinitivas, grupoId],
  )
  const informe = useInformeGrupoQuery(periodos.length > 0 ? { grupoId, periodos } : null)
  // Columna "Actualizado": aparte del listado, que reutilizan reporte y boletines.
  const ultimaActualizacion = useUltimaActualizacionQuery(periodos.length > 0 ? { grupoId, periodos } : null)
  const { status: conectividad } = useConnectivity()
  const informeSinDatosOffline = periodos.length > 0 && isOfflineWithoutData(informe, conectividad)

  const filas = (informe.data ?? []).filter((fila) => coincide(fila, busqueda))
  const estudiantes = agruparPorEstudiante(filas)
  const estudiantesFinal = agruparPorEstudiante(filas.filter((fila) => fila.modoPeriodo === "final"))
  const columnas = columnasDeFilas(filas)

  const periodosReales = periodosExterna.map((p) => p.id)
  const especiales = useColumnasEspeciales({
    grupoId,
    periodosReales,
    filas: informe.data ?? [],
    columnas,
    habilitado: periodos.length > 0 && !esFormativo && informe.isSuccess,
    puedeEditar: puedeEscribir,
  })

  if (periodos.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        Seleccione al menos un período para ver el informe.
      </p>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Buscador común y, a su derecha, las acciones sobre lo seleccionado: Guardar notas (secundaria, solo con
          notas por consolidar), Historial y Exportar, y Generar boletín como primario al final. */}
      <div className="flex flex-wrap items-end justify-between gap-4 [&>:first-child]:min-w-[min(100%,18rem)]">
        <SearchQueryBar
          id={`buscar-estudiante-${grupoId}`}
          placeholder="Buscar por nombre o documento"
          value={busqueda}
          onValueChange={onBusquedaChange}
          onClearAll={() => onBusquedaChange("")}
          activeFilterCount={0}
        />
        <TableScreenActions>
          <AccionesSecundarias>
            {puedeEscribir && !esFormativo && hayPorConsolidar && (
              <AccionBarra
                icono={<CheckIcon />}
                texto="Guardar notas seleccionadas"
                soloEnLinea
                disabled={guardando}
                onClick={onGuardar}
              />
            )}
            <AccionesExternas
              grupoId={grupoId}
              grupoEtiqueta={grupoEtiqueta}
              periodos={periodosExterna}
              mostrarBoton={puedeEscribir && !esFormativo && especiales.hayExternas}
              corregir={especiales.corregir}
              onCerrarCorreccion={especiales.cerrarCorreccion}
            />
            {accionesSecundarias}
          </AccionesSecundarias>
          {accionPrincipal}
        </TableScreenActions>
      </div>

      {!esFormativo && (
        <PeriodosEstadoBarra filas={informe.data ?? []} onGuardarDefinitivas={guardarDefinitivasDelGrupo} />
      )}

      <DatosDelBadge updatedAt={informe.dataUpdatedAt} ttl={TTL_OFFLINE.grupo} className="mt-2" />
      {informeSinDatosOffline && <OfflineEmptyState kind="sinDatosGuardados" onRetry={() => informe.refetch()} />}
      {informe.isPending && !informeSinDatosOffline && (
        <p className="py-8 text-center text-sm text-muted-foreground">Cargando informe…</p>
      )}
      {informe.isError && !informeSinDatosOffline && (
        <p className="py-8 text-center text-sm text-red">{getErrorMessage(informe.error)}</p>
      )}
      {!informe.isPending &&
        !informe.isError &&
        (esFormativo ? (
          <>
            <FormativoGrupo
              grupoId={grupoId}
              grupoEtiqueta={grupoEtiqueta}
              periodos={periodosReales}
              busqueda={busqueda}
              puedeObservar={puedeObservar}
              seleccionados={seleccionados}
              onToggleEstudiante={onToggleEstudiante}
              onSeleccionarTodos={onSeleccionarTodos}
              onQuitarSeleccion={onQuitarSeleccion}
            />
            {estudiantesFinal.length > 0 && (
              <ObservacionesTable
                estudiantes={estudiantesFinal}
                columnaLabel={observacionLabel}
                seleccionados={seleccionados}
                onToggleEstudiante={onToggleEstudiante}
                onToggleTodos={() => onSeleccionarTodos(estudiantesFinal.map((e) => e.matriculaId))}
                onAbrirObservacion={onAbrirObservacion}
                mostrarMarcas={mostrarMarcas}
                marcas={marcas}
                onToggleMarca={onToggleMarca}
                fechas={ultimaActualizacion.data}
              />
            )}
          </>
        ) : (
          <GradesTable
            estudiantes={estudiantes}
            columnas={especiales.columnasRegulares}
            seleccionados={seleccionados}
            onToggleEstudiante={onToggleEstudiante}
            onToggleTodos={() => onSeleccionarTodos(estudiantes.map((e) => e.matriculaId))}
            mostrarMarcas={mostrarMarcas}
            marcas={marcas}
            onToggleMarca={onToggleMarca}
            fechas={ultimaActualizacion.data}
            onAbrirHomologada={setHomologada}
            especiales={especiales.especiales}
          />
        ))}
      <DialogHomologadaOrigen homologada={homologada} onOpenChange={(open) => !open && setHomologada(null)} />
    </div>
  )
}
