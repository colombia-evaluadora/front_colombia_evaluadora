import * as React from "react"

import {
  TableScreen,
  TableScreenBody,
  TableScreenHeader,
  TableScreenTitle,
} from "@/components/layout/table-screen"
import { RotuloAreaContext } from "@/features/academic-management/reports/lib/rotulo-area-context"
import { NoticeOutlet, NoticeProvider } from "@/components/notice/notice-context"
import { Separator } from "@/components/ui/separator"
import { AccionBarra } from "@/components/layout/acciones-secundarias"
import { ClockCountdownIcon } from "@/components/ui/icons"

import { useHistorialQuery } from "@/features/academic-management/reports/api/query/use-historial-query"
import { useInformeGrupoQuery } from "@/features/academic-management/reports/api/query/use-informe-grupo-query"
import { PERIODO_FINAL_ID } from "@/features/academic-management/reports/api/types"
import { BotonEstadistica } from "@/features/academic-management/reports/components/estadistica/boton-estadistica"
import { AvisosInforme } from "@/features/academic-management/reports/components/avisos/avisos-informe"
import { AccionesGenerarInforme } from "@/features/academic-management/reports/components/dialogs/acciones-generar-informe"
import { BotonDescargarConsolidado } from "@/features/academic-management/reports/components/dialogs/boton-descargar-consolidado"
import { DialogGuardarDefinitivas } from "@/features/academic-management/reports/components/dialogs/dialog-guardar-definitivas"
import {
  DialogDescargarTabla,
  DialogGenerarBoletin,
} from "@/features/academic-management/reports/components/dialogs/dialog-export-informe"
import { GrupoTabContent } from "@/features/academic-management/reports/components/grupo-tab-content"
import { GruposTabs } from "@/features/academic-management/reports/components/grupos-tabs"
import { InformeDesactualizadoAviso } from "@/features/academic-management/reports/components/informe-desactualizado-aviso"
import { InformeFiltros } from "@/features/academic-management/reports/components/informe-filtros"
import { PeriodoFilter } from "@/features/academic-management/reports/components/periodo-filter"
import { HistorialCambiosSheet } from "@/features/academic-management/reports/components/sheets/historial-cambios-sheet"
import { ObservacionSheet } from "@/features/academic-management/reports/components/sheets/observacion-sheet"
import { useAccionesDefinitivas } from "@/features/academic-management/reports/hooks/use-acciones-definitivas"
import { useInformeContexto } from "@/features/academic-management/reports/hooks/use-informe-contexto"
import { useInformesSearch } from "@/features/academic-management/reports/hooks/use-informes-search"
import { useObservacionFinal } from "@/features/academic-management/reports/hooks/use-observacion-final"
import { usePermisosInforme } from "@/features/academic-management/reports/hooks/use-permisos-informe"
import { useSeleccionInforme } from "@/features/academic-management/reports/hooks/use-seleccion-informe"
import {
  etiquetaFiltrosInforme,
  prepararBoletin,
} from "@/features/academic-management/reports/utils/preparar-informe"
import { SolicitudesAprobacionAviso } from "@/features/planeador/components/aprobaciones/solicitudes-aprobacion-aviso"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useLibroOpcionesQuery } from "@/features/academic-management/reports/api/query/use-libro-opciones-query"
import { LibroCalificaciones } from "@/features/academic-management/reports/components/libro/libro-calificaciones"
import { useStudyPlanSubjectLabel } from "@/features/establishment/academic-period/api/query/use-study-plan-subject-label"

function ReportsPageContent() {
  const url = useInformesSearch()
  const { filtros, periodos, periodosReales, gruposAbiertosIds, activeTab } = url
  const contexto = useInformeContexto({ ...url })
  const { grupoActivoId, grupoActivo, gruposAbiertos, periodosDisponibles } = contexto
  const { soloSusGrupos, puedeVerInformes, puedeEscribir, puedeObservar } = usePermisosInforme(grupoActivo, filtros)
  const seleccion = useSeleccionInforme(grupoActivoId, periodosReales)
  const { seleccionActiva, marcasActivas } = seleccion

  const [historialAbierto, setHistorialAbierto] = React.useState(false)
  const [busqueda, setBusqueda] = React.useState("")

  // Regla 53: quien dicta tiene además su Libro; la barra de pestañas solo sale si ve las dos.
  const libro = useLibroOpcionesQuery().data ?? []
  const [vista, setVista] = React.useState<"informes" | "libro">("informes")

  // Misma key que el tab activo (se deduplica); sin filtro del buscador.
  const informeActivo = useInformeGrupoQuery(
    grupoActivoId > 0 && periodos.length > 0 ? { grupoId: grupoActivoId, periodos } : null,
  )
  const esFormativoActivo = grupoActivo?.esFormativo ?? false
  const observacionLabel = useStudyPlanSubjectLabel(grupoActivo?.gradoId, esFormativoActivo)

  const historial = useHistorialQuery(
    {
      grupos: grupoActivoId > 0 ? [grupoActivoId] : [],
      periodos: periodosReales,
      anio: filtros.anio ?? undefined,
    },
    historialAbierto && grupoActivoId > 0,
  )

  const datosActivos = informeActivo.data ?? []
  const boletin = prepararBoletin({ datos: datosActivos, seleccion: seleccionActiva, marcas: marcasActivas })
  const etiquetaFiltros = etiquetaFiltrosInforme({
    grupoEtiqueta: grupoActivo?.grupoEtiqueta,
    periodos,
    nombrePeriodo: contexto.nombrePeriodo,
    busqueda,
  })

  const observacion = useObservacionFinal(puedeObservar)

  const definitivas = useAccionesDefinitivas({
    grupos: contexto.grupos,
    periodos,
    gruposAbiertosIds,
    topeAlcanzado: contexto.topeAlcanzado,
    setPeriodos: url.setPeriodos,
    setActiveTab: url.setActiveTab,
    setGruposAbiertos: url.setGruposAbiertos,
    irAPlanilla: url.irAPlanilla,
  })

  const hayGrupoActivo = gruposAbiertos.length > 0
  const grupoIdActivo = hayGrupoActivo ? grupoActivoId : null

  const verLibro = libro.length > 0 && (!puedeVerInformes || vista === "libro")
  const pestanas = puedeVerInformes && libro.length > 0 && (
    <Tabs value={vista} onValueChange={(v) => setVista(v as "informes" | "libro")}>
      <TabsList>
        <TabsTrigger value="informes">Informes</TabsTrigger>
        <TabsTrigger value="libro">Libro de Calificaciones</TabsTrigger>
      </TabsList>
    </Tabs>
  )

  if (verLibro) {
    return (
      <TableScreen>
        <TableScreenHeader>
          <TableScreenTitle description="Las ejecuciones sumativas de las áreas que dicta">
            Informes y consolidados
          </TableScreenTitle>
          <NoticeOutlet className="mx-(--screen-spacing) my-4" />
        </TableScreenHeader>
        <TableScreenBody>
          {pestanas}
          <LibroCalificaciones opciones={libro} />
        </TableScreenBody>
      </TableScreen>
    )
  }

  if (!puedeVerInformes) {
    return (
      <TableScreen>
        <TableScreenHeader>
          <TableScreenTitle description="Consulta, sincroniza y genera boletines del período">
            Informes y consolidados
          </TableScreenTitle>
        </TableScreenHeader>
        <TableScreenBody>
          <p className="py-8 text-center text-sm text-muted-foreground">
            No tienes grupos asignados como Responsable de grupo en esta sede y jornada
          </p>
        </TableScreenBody>
      </TableScreen>
    )
  }

  return (
    <RotuloAreaContext.Provider value={observacionLabel}>
    <TableScreen>
      <TableScreenHeader>
        <TableScreenTitle
          description="Consulta, sincroniza y genera boletines del período"
          action={<BotonEstadistica sede={filtros.sedeId} anio={filtros.anio} jornada={filtros.jornadaId} />}
        >
          Informes y consolidados
        </TableScreenTitle>
        <NoticeOutlet className="mx-(--screen-spacing) my-4" />
      </TableScreenHeader>

      <TableScreenBody>
        {pestanas}
        {/* Flujo de arriba abajo: contexto (sede, año, jornada), período e informe, grupo y estudiantes; las acciones
            van al final, en la línea del buscador del grupo (CLAUDE.md §13). */}
        {/* Selectores y Período e informe en la misma línea cuando caben; si no, el período baja a la siguiente. */}
        <div className="flex flex-wrap items-end gap-4">
          <InformeFiltros filtros={filtros} onChange={url.setFiltros} soloSusGrupos={soloSusGrupos} />
          <PeriodoFilter
            periodos={periodosDisponibles}
            seleccionados={periodos}
            onChange={url.setPeriodos}
            cargando={contexto.cascadaCompleta && contexto.periodosQuery.isPending}
            mensajeVacio={
              contexto.cascadaCompleta
                ? "No hay períodos de evaluación para esta combinación."
                : "Seleccione sede, año y jornada."
            }
          />
        </div>
        <Separator className="my-4" />

        <SolicitudesAprobacionAviso
          grupoId={hayGrupoActivo && grupoActivoId > 0 ? grupoActivoId : undefined}
          periodos={periodosReales}
        />

        <AvisosInforme
          filtros={filtros}
          grupos={contexto.grupos}
          periodos={periodosReales}
          onIrAlGrupo={definitivas.handleIrAlGrupo}
          onIrAPlanilla={definitivas.handleIrAPlanillaDeCierre}
          onCerrada={definitivas.onCerrada}
        />

        <DialogGuardarDefinitivas {...definitivas.dialogoGuardar} />

        {/* Regla 71: el informe del grupo activo se emitió antes de una aprobación. */}
        <InformeDesactualizadoAviso
          grupoId={hayGrupoActivo && grupoActivoId > 0 ? grupoActivoId : null}
          periodos={periodos}
          nombrePeriodo={(id) => periodosDisponibles.find((p) => p.id === id)?.nombre}
        />

        <HistorialCambiosSheet
          open={historialAbierto}
          onOpenChange={setHistorialAbierto}
          cambios={historial.data ?? []}
          cargando={historial.isPending}
        />

        <ObservacionSheet
          fila={observacion.observacionAbierta}
          etiqueta={observacionLabel}
          guardando={observacion.guardando}
          onOpenChange={(open) => !open && observacion.setObservacionAbierta(null)}
          onGuardar={observacion.guardar}
          soloLecturaMotivo={
            // Periodo cerrado: el resumen de la IA se puede generar y guardar igual.
            !puedeObservar ? "Solo lectura: no tienes permiso para editar observaciones." : null
          }
        />

        {!contexto.cascadaCompleta && (
          <p className="py-8 text-center text-sm text-muted-foreground">
            Seleccione sede, año y jornada para ver el informe.
          </p>
        )}
        {contexto.cascadaCompleta && contexto.gruposQuery.isPending && (
          <p className="py-8 text-center text-sm text-muted-foreground">Cargando grados y grupos…</p>
        )}
        {contexto.cascadaCompleta && !contexto.gruposQuery.isPending && contexto.grupos.length === 0 && (
          <p className="py-8 text-center text-sm text-muted-foreground">
            {soloSusGrupos
              ? "No diriges ningún grupo en esta sede, año y jornada."
              : "No hay grados ni grupos para la sede, el año y la jornada seleccionados."}
          </p>
        )}

        {hayGrupoActivo && (
          <GruposTabs
            gruposAbiertos={gruposAbiertos}
            gruposDisponibles={contexto.gruposDisponibles}
            activeTab={activeTab}
            topeAlcanzado={contexto.topeAlcanzado}
            onTabChange={url.setActiveTab}
            onCerrar={contexto.cerrarGrupo}
            onAgregar={contexto.agregarGrupo}
          >
            {(grupo) => (
              <GrupoTabContent
                grupoId={grupo.grupoId}
                grupoEtiqueta={grupo.grupoEtiqueta}
                esFormativo={grupo.esFormativo}
                periodosExterna={contexto.periodosNombrados}
                observacionLabel={observacionLabel}
                periodos={periodos}
                busqueda={busqueda}
                onBusquedaChange={setBusqueda}
                seleccionados={seleccionActiva}
                onToggleEstudiante={seleccion.toggleEstudiante}
                onSeleccionarTodos={seleccion.seleccionarTodos}
                onQuitarSeleccion={seleccion.quitarSeleccion}
                onAbrirObservacion={observacion.setObservacionAbierta}
                puedeObservar={puedeObservar}
                puedeEscribir={puedeEscribir}
                mostrarMarcas={seleccion.mostrarMarcas}
                marcas={marcasActivas}
                onToggleMarca={seleccion.toggleMarca}
                accionesSecundarias={
                  <>
                    <AccionBarra
                      soloIcono
                      icono={<ClockCountdownIcon />}
                      texto="Historial de cambios"
                      onClick={() => setHistorialAbierto(true)}
                    />
                    {/* El consolidado es de notas: en Formativo no existe. */}
                    {!esFormativoActivo && <BotonDescargarConsolidado grupoId={grupoIdActivo} periodos={periodos} />}
                    <DialogDescargarTabla
                      grupoId={grupoIdActivo}
                      periodos={periodos}
                      search={busqueda}
                      filtersLabel={etiquetaFiltros}
                    />
                  </>
                }
                accionPrincipal={
                  <AccionesGenerarInforme
                    grupoId={grupoIdActivo}
                    esFormativo={esFormativoActivo}
                    periodos={contexto.periodosNombrados}
                    finalMarcado={periodos.includes(PERIODO_FINAL_ID)}
                    matriculaIds={[...seleccionActiva]}
                    boletin={
                      <DialogGenerarBoletin
                        grupoId={grupoIdActivo}
                        estudiantes={boletin.estudiantes}
                        listo={boletin.listo}
                        motivoNoListo={boletin.motivoNoListo}
                        onIrAConsolidar={seleccion.irAConsolidar}
                        seleccionados={seleccionActiva.size}
                      />
                    }
                  />
                }
                onGuardarDefinitivas={definitivas.handleGuardarDefinitivas}
              />
            )}
          </GruposTabs>
        )}
      </TableScreenBody>
    </TableScreen>
    </RotuloAreaContext.Provider>
  )
}

export function ReportsPage() {
  return (
    <NoticeProvider>
      <ReportsPageContent />
    </NoticeProvider>
  )
}
