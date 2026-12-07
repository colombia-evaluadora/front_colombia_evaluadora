import { useNavigate, useSearch } from "@tanstack/react-router"
import { useQueryClient } from "@tanstack/react-query"

import { DatosDelBadge } from "@/components/offline/datos-del-badge"
import { PrepareOfflineButton } from "@/components/offline/prepare-offline-dialog"
import { NoticeOutlet, NoticeProvider } from "@/components/notice/notice-context"
import {
  TableScreen,
  TableScreenBody,
  TableScreenHeader,
  TableScreenTitle,
  TableScreenToolbar,
} from "@/components/layout/table-screen"
import { paths } from "@/config/paths"
import { TTL_OFFLINE } from "@/lib/offline/query-meta"
import type { SesionCalendario } from "@/features/academic-management/asistencia/api/types/asistencia"
import { prefetchActividadDetalle } from "@/features/planeador/api/query/use-actividad-detalle-query"
import { useInstrumentoFiltroOptions } from "@/features/planeador/api/query/use-instrumento-evaluacion-catalog"
import {
  ROTULO_ACTIVIDAD_FALLBACK,
  rotuloEnMinuscula,
} from "@/features/planeador/api/query/use-rotulo-actividad-query"
import { ActividadDetallePanel } from "@/features/planeador/components/actividad-detalle-panel"
import { PlaneadorCalendario } from "@/features/planeador/components/calendario/planeador-calendario"
import { PlanillasAuxiliaresButton } from "@/features/planeador/components/dialogs/dialog-planillas-auxiliares"
import { DialogExportActividades } from "@/features/planeador/components/dialogs/dialog-export-actividades"
import { PendingCreations } from "@/features/planeador/components/pending-creations"
import { PlaneadorAcciones } from "@/features/planeador/components/planeador-acciones"
import { PlaneadorLecturaBanner } from "@/features/planeador/components/planeador-docente-selector"
import { PlaneadorPestanas } from "@/features/planeador/components/planeador-pestanas"
import { PlaneadorRail } from "@/features/planeador/components/planeador-rail"
import { PlaneadorSelectorNivel } from "@/features/planeador/components/planeador-selector-nivel"
import { SearchPlaneador } from "@/features/planeador/components/search/search-planeador"
import { usePlaneadorCalendarioDatos } from "@/features/planeador/hooks/use-planeador-calendario-datos"
import { usePlaneadorCalendarioVista } from "@/features/planeador/hooks/use-planeador-calendario-vista"
import { alcanceSearchDe, usePlaneadorDocenteScope } from "@/features/planeador/hooks/use-planeador-docente-scope"
import { usePlaneadorExportar } from "@/features/planeador/hooks/use-planeador-exportar"
import { usePlaneadorFilters } from "@/features/planeador/hooks/use-planeador-filters"
import { usePlaneadorNavegacion } from "@/features/planeador/hooks/use-planeador-navegacion"
import { useNotificarErrores } from "@/features/planeador/hooks/use-notificar-errores"
import { usePlaneadorRailDatos } from "@/features/planeador/hooks/use-planeador-rail-datos"
import {
  PlaneadorSoloLecturaScope,
  usePlaneadorSoloLectura,
} from "@/features/planeador/hooks/use-planeador-solo-lectura"
import { primeraMayuscula } from "@/features/planeador/lib/calendario-niveles"
import { esAjena } from "@/features/planeador/lib/docente-dueno"
import { normalizarEstadoUrl, statusToEstadoDerivado } from "@/features/planeador/lib/estado-derivado"
import { armarPestanas, searchDeSecuencias, type PestanaPlaneador } from "@/features/planeador/lib/planeador-pestana"
import { planeadorRoute } from "@/router"

/** Página del Planeador: pestañas Calendario y Ejecuciones; el estado vive en la URL salvo la vista del calendario. */
export function PlaneadorPage() {
  return (
    <NoticeProvider>
      <PlaneadorPageContent />
    </NoticeProvider>
  )
}

function PlaneadorPageContent() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const search = useSearch({ from: planeadorRoute.id })
  const pestana: PestanaPlaneador = search.pestana === "ejecuciones" ? "ejecuciones" : "calendario"
  const { puedeCrear, viendoOtroDocente } = usePlaneadorSoloLectura()
  const scope = usePlaneadorDocenteScope()
  // Nombre del docente solo si la vista mezcla varios (Coordinador, toda la sede).
  const mostrarDocente = scope.puedeElegirDocente && scope.funcionario == null

  const { filters, applyFilters, clearAllFilters, activeFilterCount } = usePlaneadorFilters()
  const buscar = filters.buscar || undefined
  const estado = normalizarEstadoUrl(filters.estado)
  const estadosQuery = estado ? statusToEstadoDerivado(estado) : undefined
  // `filtro` = `pk_lista_valor` del instrumento (ver `useInstrumentoFiltroOptions`).
  const instrumento = filters.filtro && Number.isFinite(Number(filters.filtro)) ? Number(filters.filtro) : undefined
  const { actividadId, setActividadId, dia, setDia, panelMode, setMode } = usePlaneadorNavegacion()
  const { data: instrumentoOptions = [] } = useInstrumentoFiltroOptions()

  const vista = usePlaneadorCalendarioVista()
  const datos = usePlaneadorCalendarioDatos({ vista, rotulo: search.rotulo, nivel: search.nivelEnsenanza, referente: search.referente, buscar, instrumento, estadosQuery })
  const { tabActiva, nivelId } = datos
  const rail = usePlaneadorRailDatos({ pares: datos.pares, nivelId, buscar, estadosQuery, instrumento, dia, setDia })
  const exportar = usePlaneadorExportar({
    tabActiva,
    pares: datos.pares,
    buscar,
    estado,
    instrumento,
    viendoOtroDocente,
  })
  // Pestañas, resumen y calendario no pintan su error (p. ej. 42501): va al aviso de la página.
  useNotificarErrores(datos.errores)

  // El detalle no trae el dueño: se busca en lo ya cargado (rail y calendario).
  const actividadAbiertaAjena = actividadId
    ? esAjena(
        rail.actividades.find((a) => String(a.id) === actividadId) ??
          datos.actividades.find((a) => String(a.id) === actividadId),
      )
    : false

  const irAPestana = (siguiente: PestanaPlaneador, referenteId?: number) =>
    navigate({
      to: planeadorRoute.id,
      search: (prev) => ({
        ...prev,
        pestana: siguiente === "calendario" ? undefined : siguiente,
        referente: siguiente === "ejecuciones" && nivelId == null ? referenteId : undefined,
        actividad: undefined,
        modo: undefined,
      }),
      replace: true,
    })
  // Elegir un nivel descarta el `?rotulo=` de una URL vieja, que si no lo seguiría imponiendo.
  const elegirNivel = (siguiente: number | undefined) =>
    navigate({
      to: planeadorRoute.id,
      search: (prev) => ({ ...prev, nivelEnsenanza: siguiente, rotulo: undefined, referente: undefined }),
      replace: true,
    })

  const crear = (destino: Record<string, string | undefined>) =>
    navigate({ to: paths.app.planeadorActividadCrear.getHref(), search: destino })
  const abrirClase = (clase: SesionCalendario) =>
    navigate({
      to: paths.app.asistenciaManual.getHref(),
      search: { fecha: clase.fecha, sede: datos.sede, grupo: clase.fk_grupo, asignatura: clase.fk_asignatura },
    })
  const todosLosNiveles = datos.hayVariosNiveles && nivelId == null
  const rotuloDeNivel = (id: number) => datos.tabs.find((t) => t.referenteId === id)?.rotulo
  const textoAgregar = todosLosNiveles
    ? "Agregar"
    : `Agregar ${rotuloEnMinuscula(tabActiva?.rotulo ?? ROTULO_ACTIVIDAD_FALLBACK)}`
  const alcance = alcanceSearchDe(scope)
  const pestanas = armarPestanas({
    referentes: datos.referentes,
    nivelId,
    etiquetas: {
      ejecuciones: primeraMayuscula(datos.rotulosPlural || "actividades"),
      secuencias: primeraMayuscula(datos.rotulosUnidadPlural || "unidades temáticas"),
    },
  })

  const selectorNivel = datos.hayVariosNiveles && (
    <PlaneadorSelectorNivel niveles={datos.niveles} nivelId={nivelId} onNivel={elegirNivel} />
  )
  const hayToolbar = pestana === "ejecuciones" || datos.hayVariosNiveles

  const detalle = actividadId ? (
    <PlaneadorSoloLecturaScope activo={actividadAbiertaAjena}>
      <ActividadDetallePanel
        actividadId={Number(actividadId)}
        mode={panelMode}
        onClose={() => setActividadId(undefined)}
        onShowGrades={() => setMode(actividadId, "grades")}
        onShowApproval={() => setMode(actividadId, "approval")}
      />
    </PlaneadorSoloLecturaScope>
  ) : null

  return (
    // Desde `md` la pantalla ocupa el alto restante del viewport (header `h-14` + `pb-4` = 4.5rem) y la cadena
    // `flex-1 min-h-0` lleva ese alto hasta el rail y el panel; `min-h` es el piso para pantallas bajas.
    <TableScreen className="md:h-[calc(100dvh-4.5rem)] md:min-h-[40rem] md:flex-none">
      <TableScreenHeader>
        <TableScreenTitle
          action={
            <div className="flex items-center gap-2">
              <PlanillasAuxiliaresButton />
              <PrepareOfflineButton />
              <PlaneadorAcciones
                puedeCrear={puedeCrear}
                viendoOtroDocente={viendoOtroDocente}
                tabActiva={tabActiva}
                textoAgregar={textoAgregar}
                niveles={todosLosNiveles ? datos.niveles : undefined}
                rotuloDeNivel={rotuloDeNivel}
                exportar={exportar}
                onRecargar={() => rail.refetch()}
              />
            </div>
          }
        >
          Planeador
        </TableScreenTitle>
        <DatosDelBadge updatedAt={rail.actualizadoEn} ttl={TTL_OFFLINE.grupo} className="mx-(--screen-spacing) mt-2" />
        <PlaneadorPestanas
          pestanas={pestanas}
          pestana={pestana}
          referenteId={search.referente}
          onPestana={irAPestana}
          secuenciasSearch={(referenteId) => searchDeSecuencias(alcance, nivelId, datos.unidadTabs, referenteId)}
        />
        {hayToolbar && (
          <TableScreenToolbar>
            <div className="flex flex-wrap items-end gap-4">
              {selectorNivel}
              {pestana === "ejecuciones" && (
                <SearchPlaneador
                  activeFilterCount={activeFilterCount}
                  filters={filters}
                  applyFilters={applyFilters}
                  clearAllFilters={clearAllFilters}
                  instrumentoOptions={instrumentoOptions}
                />
              )}
            </div>
            {pestana === "ejecuciones" && exportar.puedeExportarReporte && (
              // El reporte filtra por el usuario del token y aún no recibe el docente: se oculta al ver a otro.
              <DialogExportActividades rows={rail.actividades} filters={exportar.filtros} rotulos={exportar.rotulos} />
            )}
          </TableScreenToolbar>
        )}
      </TableScreenHeader>

      <PendingCreations tipo="actividad" />
      <TableScreenBody
        className="md:flex md:min-h-0 md:flex-1 md:flex-col"
        contentClassName="md:flex md:min-h-0 md:flex-1 md:flex-col"
      >
        {!hayToolbar && <NoticeOutlet className="mb-4" prioritario />}
        <PlaneadorLecturaBanner className="mb-4" />
        {pestana === "calendario" ? (
          <section
            aria-label={actividadId ? "Detalle de la actividad" : "Calendario del planeador"}
            className="md:flex md:min-h-0 md:flex-1 md:flex-col"
          >
            {detalle ?? (
              <div className="md:min-h-0 md:flex-1 md:overflow-y-auto">
                <PlaneadorCalendario
                  vista={vista}
                  datos={datos}
                  estado={estado}
                  onEstado={(siguiente) => applyFilters({ ...filters, estado: siguiente ?? "" })}
                  onAbrirActividad={(id) => setActividadId(String(id))}
                  onPrefetchActividad={(id) => prefetchActividadDetalle(queryClient, id)}
                  onAbrirClase={abrirClase}
                  // Sin permiso de crear, los días no son interactivos.
                  onCrearRango={
                    puedeCrear
                      ? (desde, hasta) =>
                          crear({
                            fechaInicio: desde,
                            fechaCierre: hasta,
                            rotulo: todosLosNiveles ? undefined : tabActiva?.rotulo,
                          })
                      : undefined
                  }
                />
              </div>
            )}
          </section>
        ) : (
          // `minmax(0,1fr)` y no `1fr`: `1fr` no baja del mínimo del contenido y una tabla ancha desborda.
          <div className="grid gap-6 md:min-h-0 md:flex-1 md:grid-cols-[minmax(0,180px)_minmax(0,1fr)] md:grid-rows-[minmax(0,1fr)] xl:grid-cols-[minmax(0,210px)_minmax(0,1fr)]">
            <section aria-label="Listado de actividades" className="relative min-h-0">
              <PlaneadorRail
                rail={rail}
                dia={dia}
                setDia={setDia}
                buscar={buscar}
                mostrarDocente={mostrarDocente}
                actividadId={actividadId}
                setActividadId={setActividadId}
                setMode={setMode}
              />
            </section>
            <section aria-label="Detalle de la actividad" className="md:flex md:min-h-0 md:flex-col">
              {detalle ?? (
                <p className="text-muted-foreground px-6 py-8 text-center text-sm">
                  Seleccione un elemento de la lista para ver su detalle.
                </p>
              )}
            </section>
          </div>
        )}
      </TableScreenBody>
    </TableScreen>
  )
}
