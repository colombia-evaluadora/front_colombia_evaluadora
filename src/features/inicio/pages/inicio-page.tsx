import { useState } from "react"
import { useQueryClient } from "@tanstack/react-query"

import { TableScreen, TableScreenBody, TableScreenHeader } from "@/components/layout/table-screen"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { NoticeProvider } from "@/components/notice/notice-context"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { OfflineEmptyState } from "@/components/offline/offline-empty-state"
import { useConnectivity } from "@/lib/offline/use-connectivity"

import { Button } from "@/components/ui/button"
import { CheckCircleIcon, InfoIcon, SlidersHorizontalIcon, WarningIcon } from "@/components/ui/icons"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"

import { inicioKeys } from "@/features/inicio/api/query-keys"
import { useContextoInicioQuery, useTarjetasInicioQuery } from "@/features/inicio/api/query/use-inicio-query"
import { filtrosDesdeSearch, searchDesdeFiltros } from "@/features/inicio/api/schema"
import { filtrosEnAlcance } from "@/features/inicio/lib/filtros-alcance"
import type { FiltrosInicio, Tarjeta } from "@/features/inicio/api/types/inicio"
import { CeldaMamposteria } from "@/features/inicio/components/celda-mamposteria"
import { CabeceraInicio } from "@/features/inicio/components/cabecera-inicio"
import { ColumnaAvisos } from "@/features/inicio/components/columna-avisos"
import { PanelAmpliar } from "@/features/inicio/components/panel-ampliar"
import { ConfiguracionInicio } from "@/features/inicio/components/configuracion/configuracion-inicio"
import { ModalComparacion } from "@/features/inicio/components/configuracion/modal-comparacion"
import { ModalConfigurarIndicador } from "@/features/inicio/components/configuracion/modal-configurar-indicador"
import { AccesosDirectos } from "@/features/inicio/components/accesos-directos"
import { SelectorRolMock } from "@/features/inicio/components/selector-rol-mock"
import { PanelPersonalizar } from "@/features/inicio/components/panel-personalizar"
import { TarjetaInicio } from "@/features/inicio/components/tarjeta/tarjeta-inicio"
import { columnasDe } from "@/features/inicio/lib/rejilla"
import { inicioRoute } from "@/router"

/** Clases literales del ancho de cada tarjeta en la rejilla (1, 2 o 3 columnas). */
const SPAN = {
  1: "",
  2: "@min-[520px]/zona:col-span-2",
  3: "@min-[520px]/zona:col-span-2 @min-[700px]/zona:col-span-3",
} as const

/**
 * Rejilla de una zona: tres tarjetas por fila; dos con el área principal por debajo de 700 px y una por debajo de
 * 520 px. Cada tarjeta toma el alto de su contenido y las siguientes suben a llenar el espacio libre (mampostería:
 * filas de 4 px sin separación vertical; la separación la suma cada celda a su alto).
 */
function Rejilla({
  tarjetas,
  filtros,
  onAmpliar,
  onEngranaje,
}: {
  tarjetas: Tarjeta[]
  filtros: FiltrosInicio
  onAmpliar: (t: Tarjeta) => void
  onEngranaje: (t: Tarjeta) => void
}) {
  return (
    <div className="@container/zona">
      <div className="grid auto-rows-[4px] grid-flow-row-dense gap-x-4 @min-[520px]/zona:grid-cols-2 @min-[700px]/zona:grid-cols-3">
        {tarjetas.map((t) => (
          <CeldaMamposteria key={t.codigo} className={SPAN[columnasDe(t)]}>
            <TarjetaInicio tarjeta={t} filtros={filtros} onAmpliar={onAmpliar} onEngranaje={onEngranaje} />
          </CeldaMamposteria>
        ))}
      </div>
    </div>
  )
}

function Zona({ titulo, id, children }: { titulo: string; id: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3">
      <h2 id={id} className="text-base font-semibold">
        {titulo}
      </h2>
      {children}
    </section>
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
  const [ampliada, setAmpliada] = useState<Tarjeta | null>(null)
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
  const tarjetas = useTarjetasInicioQuery(filtros, Boolean(contexto.data))

  const cambiarFiltros = (f: FiltrosInicio) => navigate({ search: searchDesdeFiltros(f), replace: true })
  const actualizar = () => queryClient.invalidateQueries({ queryKey: inicioKeys.tarjetas })
  const datos = tarjetas.data

  if (conectividad === "offline" && !contexto.data) {
    return <OfflineEmptyState kind="soloEnLinea" onRetry={() => contexto.refetch()} />
  }

  if (contexto.isError) {
    return <ErrorNoticeBanner error={contexto.error} action={{ label: "Reintentar", onClick: () => void contexto.refetch() }} />
  }

  return (
    <div className="flex flex-col gap-4">
      <SelectorRolMock />
      {contexto.data?.entornoPrueba && (
        <Alert variant="warning" role="status">
          <WarningIcon aria-hidden="true" />
          <AlertDescription>Entorno de prueba. Los datos y los documentos de este entorno no tienen validez oficial.</AlertDescription>
        </Alert>
      )}

      <TableScreen>
      <TableScreenHeader>
      {contexto.data ? (
        <CabeceraInicio
          contexto={contexto.data}
          filtros={filtros}
          onFiltrosChange={cambiarFiltros}
          calculadoEn={datos?.calculadoEn ?? null}
          actualizando={tarjetas.isFetching}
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
        <div className="grid gap-6 @min-[900px]/inicio:grid-cols-[minmax(0,1fr)_300px]">
          <div className="flex min-w-0 flex-col gap-6" aria-busy={tarjetas.isFetching}>
            {tarjetas.isFetching && datos && (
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
                <Zona titulo="Requiere su atención" id="inicio-atencion">
                  <CargandoZona />
                </Zona>
                <Zona titulo="Indicadores y gráficas" id="inicio-indicadores">
                  <CargandoZona />
                </Zona>
              </>
            ) : datos.accesosDirectos ? (
              <AccesosDirectos accesos={datos.accesosDirectos} />
            ) : datos.sinResultadosFiltros ? (
              <Alert variant="info" role="status">
                <InfoIcon aria-hidden="true" />
                <AlertDescription>
                  <span>
                    No hay datos para los filtros aplicados.{" "}
                    <Button
                      variant="link"
                      className="h-auto p-0"
                      onClick={() =>
                        cambiarFiltros({ ...filtros, establecimiento: null, sede: null, jornada: null, nivelEducativo: null, gradoGrupo: null })
                      }
                    >
                      Limpiar filtros
                    </Button>
                  </span>
                </AlertDescription>
              </Alert>
            ) : (
              <>
                <Zona titulo="Requiere su atención" id="inicio-atencion">
                  {datos.atencion.length === 0 ? (
                    <div className="flex items-center gap-3 rounded-lg border border-border bg-card p-4">
                      <CheckCircleIcon className="size-6 shrink-0 text-green" aria-hidden="true" />
                      <div>
                        <p className="text-sm font-semibold">Todo al día</p>
                        <p className="text-xs text-muted-foreground">No tiene pendientes que atender.</p>
                      </div>
                    </div>
                  ) : (
                    <Rejilla tarjetas={datos.atencion} filtros={filtros} onAmpliar={setAmpliada} onEngranaje={setConfigurada} />
                  )}
                </Zona>
                {datos.indicadores.length > 0 && (
                  <Zona titulo="Indicadores y gráficas" id="inicio-indicadores">
                    <Rejilla tarjetas={datos.indicadores} filtros={filtros} onAmpliar={setAmpliada} onEngranaje={setConfigurada} />
                  </Zona>
                )}
              </>
            )}
          </div>

          <aside>
            <div className="flex flex-col gap-6">
              <ColumnaAvisos />
              {contexto.data?.configuracionInicio && <ConfiguracionInicio config={contexto.data.configuracionInicio} />}
            </div>
          </aside>
        </div>
      </div>
      </TableScreenBody>
      </TableScreen>

      <PanelPersonalizar abierto={personalizando} onAbiertoChange={setPersonalizando} />
      <PanelAmpliar tarjeta={ampliada} filtros={filtros} onCerrar={() => setAmpliada(null)} />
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
