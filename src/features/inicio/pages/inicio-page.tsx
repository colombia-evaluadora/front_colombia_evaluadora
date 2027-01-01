import { useState } from "react"
import { useIsFetching, useQueryClient } from "@tanstack/react-query"

import { TableScreen, TableScreenBody, TableScreenHeader } from "@/components/layout/table-screen"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { NoticeProvider } from "@/components/notice/notice-context"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { OfflineEmptyState } from "@/components/offline/offline-empty-state"
import { useConnectivity } from "@/lib/offline/use-connectivity"
import { cn } from "@/lib/utils"

import { Button } from "@/components/ui/button"
import { CheckCircleIcon, FunnelXIcon, InfoIcon, SlidersHorizontalIcon } from "@/components/ui/icons"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"

import { inicioKeys } from "@/features/inicio/api/query-keys"
import { useContextoInicioQuery, useListaTarjetasInicioQuery } from "@/features/inicio/api/query/use-inicio-query"
import { filtrosDesdeSearch, searchDesdeFiltros } from "@/features/inicio/api/schema"
import { filtrosEnAlcance } from "@/features/inicio/lib/filtros-alcance"
import type { FiltrosInicio, Tarjeta } from "@/features/inicio/api/types/inicio"
import { CabeceraInicio } from "@/features/inicio/components/cabecera-inicio"
import { ColumnaAvisos } from "@/features/inicio/components/columna-avisos"
import { PanelAmpliar } from "@/features/inicio/components/panel-ampliar"
import { ConfiguracionInicio } from "@/features/inicio/components/configuracion/configuracion-inicio"
import { ModalComparacion } from "@/features/inicio/components/configuracion/modal-comparacion"
import { ModalConfigurarIndicador } from "@/features/inicio/components/configuracion/modal-configurar-indicador"
import { AccesosDirectos } from "@/features/inicio/components/accesos-directos"
import { SelectorRolMock } from "@/features/inicio/components/selector-rol-mock"
import { PanelPersonalizar } from "@/features/inicio/components/panel-personalizar"
import { RejillaTarjetas } from "@/features/inicio/components/rejilla-tarjetas"
import { ZonaInicio } from "@/features/inicio/components/zona-inicio"
import { ZonasEstudiantes } from "@/features/inicio/components/zonas-estudiantes"
import { inicioRoute } from "@/router"

const ROL_ESTUDIANTE = "Estudiante"

// 3.5rem = barra superior de la app; 1rem de aire bajo la cabecera de la pantalla.
const COLUMNA_DERECHA = cn(
  "contents",
  "@min-[900px]/inicio:sticky @min-[900px]/inicio:col-start-2 @min-[900px]/inicio:row-start-1 @min-[900px]/inicio:flex @min-[900px]/inicio:flex-col @min-[900px]/inicio:gap-6 @min-[900px]/inicio:self-start",
  "@min-[900px]/inicio:top-[calc(3.5rem+var(--alto-encabezado-pantalla,0px)+1rem)] @min-[900px]/inicio:max-h-[calc(100dvh-3.5rem-var(--alto-encabezado-pantalla,0px)-2rem)]",
  "@min-[900px]/inicio:-mx-1 @min-[900px]/inicio:overflow-y-auto @min-[900px]/inicio:px-1 @min-[900px]/inicio:pb-1",
)

function TodoAlDia() {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-border bg-card p-4">
      <CheckCircleIcon className="size-6 shrink-0 text-green" aria-hidden="true" />
      <div>
        <p className="text-sm font-semibold">Todo al día</p>
        <p className="text-xs text-muted-foreground">No tiene pendientes que atender.</p>
      </div>
    </div>
  )
}

function CargandoZona() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {[0, 1, 2].map((i) => (
        <Skeleton key={i} className="h-40 rounded-lg" />
      ))}
    </div>
  )
}

/**
 * Inicio (Administración del Sistema, Sección 4.5; Guía, Sección 23): la primera vista de cada rol. Es de solo
 * consulta: cada tarjeta resume una vista de otro módulo y lleva a ella con el filtro aplicado. El área principal
 * tiene *Requiere su atención* e *Indicadores y gráficas*; la columna derecha, de 300 px, los Avisos (pasa debajo
 * cuando el contenido mide menos de 900 px).
 */
export function InicioPage() {
  // Avisos de la página (Personalizar guardado, configuración guardada): arriba, bajo la cabecera.
  return (
    <NoticeProvider>
      <InicioPageContent />
    </NoticeProvider>
  )
}

function InicioPageContent() {
  const [personalizando, setPersonalizando] = useState(false)
  const [ampliada, setAmpliada] = useState<{ tarjeta: Tarjeta; filtros: FiltrosInicio } | null>(null)
  const [configurada, setConfigurada] = useState<Tarjeta | null>(null)
  const search = inicioRoute.useSearch()
  const navigate = inicioRoute.useNavigate()
  const queryClient = useQueryClient()
  const contexto = useContextoInicioQuery()
  const filtros = contexto.data
    ? filtrosEnAlcance(filtrosDesdeSearch(search), contexto.data.filtros)
    : filtrosDesdeSearch(search)
  // El Inicio se calcula en el servidor al abrirlo (Regla 42): sin conexión y sin cifras ya cargadas no hay qué mostrar.
  const { status: conectividad } = useConnectivity()
  const tarjetas = useListaTarjetasInicioQuery(filtros, Boolean(contexto.data))
  // La lista y cada tarjeta calculada aparte (y sus paneles Ampliar): «Actualizar» las recalcula todas.
  const actualizando = useIsFetching({ queryKey: inicioKeys.tarjetas }) > 0

  // El estudiante con cuenta ve solo lo suyo: Inicio plano, sin zona ni título por estudiante (contrato §10).
  const esEstudiante = contexto.data?.rol === ROL_ESTUDIANTE
  const cambiarFiltros = (f: FiltrosInicio) => navigate({ search: searchDesdeFiltros(f), replace: true })
  const actualizar = () => queryClient.invalidateQueries({ queryKey: inicioKeys.tarjetas })
  const datos = tarjetas.data
  const ampliar = (tarjeta: Tarjeta, f: FiltrosInicio) => setAmpliada({ tarjeta, filtros: f })

  if (conectividad === "offline" && !contexto.data) {
    return <OfflineEmptyState kind="soloEnLinea" onRetry={() => contexto.refetch()} />
  }

  if (contexto.isError) {
    return <ErrorNoticeBanner error={contexto.error} action={{ label: "Reintentar", onClick: () => void contexto.refetch() }} />
  }

  return (
    <div className="flex flex-col gap-4">
      <SelectorRolMock />
      {/* El aviso de entorno de prueba lo da la franja común del encabezado (FranjaEntornoPrueba). */}

      <TableScreen>
      <TableScreenHeader>
      {contexto.data ? (
        <CabeceraInicio
          contexto={contexto.data}
          filtros={filtros}
          onFiltrosChange={cambiarFiltros}
          calculadoEn={datos?.calculadoEn ?? null}
          actualizando={actualizando}
          onActualizar={actualizar}
          personalizar={
            contexto.data.puedePersonalizar && (
              <Button type="button" variant="outline" color="neutral" size="sm" className="relative" onClick={() => setPersonalizando(true)}>
                <SlidersHorizontalIcon data-icon="inline-start" />
                Personalizar
                {/* Punto: hay tarjetas nuevas sin activar (Regla 50). */}
                {datos?.hayTarjetasNuevas && (
                  <span className="absolute -top-1 -right-1 size-2.5 rounded-full bg-red ring-2 ring-background">
                    <span className="sr-only">Hay tarjetas nuevas sin activar</span>
                  </span>
                )}
              </Button>
            )
          }
        />
      ) : (
        <div className="flex flex-col gap-3 p-4">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-10 w-full" />
        </div>
      )}
      </TableScreenHeader>

      <TableScreenBody>
      <div className="@container/inicio">
        {/* Angosto: Avisos arriba, luego las tarjetas y al final la Configuración del inicio. Ancho: tarjetas a la
            izquierda y, a la derecha, Avisos sobre la Configuración, fijos bajo la cabecera al desplazar. */}
        <div className="grid gap-6 @min-[900px]/inicio:grid-cols-[minmax(0,1fr)_300px]">
          <div className="order-2 flex min-w-0 flex-col gap-6 @min-[900px]/inicio:col-start-1 @min-[900px]/inicio:row-start-1" aria-busy={actualizando}>
            {actualizando && datos && (
              <Alert variant="info" role="status">
                <Spinner aria-hidden="true" />
                <AlertDescription>Calculando las cifras con los filtros elegidos…</AlertDescription>
              </Alert>
            )}
            {conectividad === "offline" && !datos ? (
              <OfflineEmptyState kind="soloEnLinea" onRetry={() => tarjetas.refetch()} />
            ) : tarjetas.isError ? (
              <ErrorNoticeBanner error={tarjetas.error} action={{ label: "Reintentar", onClick: () => void tarjetas.refetch() }} />
            ) : !datos ? (
              <>
                <ZonaInicio titulo="Requiere su atención" id="inicio-atencion">
                  <CargandoZona />
                </ZonaInicio>
                <ZonaInicio titulo="Indicadores y gráficas" id="inicio-indicadores">
                  <CargandoZona />
                </ZonaInicio>
              </>
            ) : datos.accesosDirectos ? (
              <AccesosDirectos accesos={datos.accesosDirectos} />
            ) : datos.sinResultadosFiltros ? (
              <Alert variant="info" role="status">
                <InfoIcon aria-hidden="true" />
                <AlertDescription>
                  <span className="flex flex-wrap items-center justify-between gap-2">
                    No hay datos para los filtros aplicados.
                    <Button
                      variant="outline"
                      color="neutral"
                      size="sm"
                      onClick={() =>
                        cambiarFiltros({ ...filtros, establecimiento: null, sede: null, jornada: null, nivelEducativo: null, gradoGrupo: null })
                      }
                    >
                      <FunnelXIcon data-icon="inline-start" />
                      Limpiar filtros
                    </Button>
                  </span>
                </AlertDescription>
              </Alert>
            ) : (
              <>
                <ZonaInicio titulo="Requiere su atención" id="inicio-atencion">
                  <RejillaTarjetas
                    pendientes={datos.atencion}
                    filtros={filtros}
                    ocultarSinCasos
                    vacio={<TodoAlDia />}
                    onAmpliar={ampliar}
                    onEngranaje={setConfigurada}
                  />
                </ZonaInicio>
                {datos.estudiantes && !esEstudiante ? (
                  <ZonasEstudiantes lista={datos} filtros={filtros} onAmpliar={ampliar} onEngranaje={setConfigurada} />
                ) : datos.indicadores.length > 0 && (
                  <ZonaInicio titulo="Indicadores y gráficas" id="inicio-indicadores">
                    <RejillaTarjetas pendientes={datos.indicadores} filtros={filtros} onAmpliar={ampliar} onEngranaje={setConfigurada} />
                  </ZonaInicio>
                )}
              </>
            )}
          </div>

          {/* `contents` en angosto: cada aside toma su lugar (order) en la rejilla. Si la columna no cabe, se desplaza sola. */}
          <div className={COLUMNA_DERECHA}>
            <aside className="order-1">
              <ColumnaAvisos />
            </aside>
            {contexto.data?.configuracionInicio && (
              <aside className="order-3 self-start @min-[900px]/inicio:self-auto">
                <ConfiguracionInicio config={contexto.data.configuracionInicio} />
              </aside>
            )}
          </div>
        </div>
      </div>
      </TableScreenBody>
      </TableScreen>

      <PanelPersonalizar abierto={personalizando} onAbiertoChange={setPersonalizando} />
      <PanelAmpliar tarjeta={ampliada?.tarjeta ?? null} filtros={ampliada?.filtros ?? filtros} onCerrar={() => setAmpliada(null)} />
      <ModalConfigurarIndicador
        codigo={configurada?.engranaje?.tipo === "INDICADOR" ? configurada.codigo : null}
        titulo={configurada?.titulo ?? ""}
        onCerrar={() => setConfigurada(null)}
      />
      <ModalComparacion
        codigo={configurada?.engranaje?.tipo === "COMPARACION" ? configurada.codigo : null}
        titulo={configurada?.titulo ?? ""}
        onCerrar={() => setConfigurada(null)}
      />
    </div>
  )
}
