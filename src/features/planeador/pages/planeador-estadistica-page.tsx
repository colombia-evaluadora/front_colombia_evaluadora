import {
  TableScreen,
  TableScreenBody,
  TableScreenHeader,
  TableScreenTitle,
} from "@/components/layout/table-screen"
import { NoticeOutlet, NoticeProvider } from "@/components/notice/notice-context"
import { Button } from "@/components/ui/button"
import { ArrowLeftIcon } from "@/components/ui/icons"
import { getErrorMessage } from "@/lib/api-client"

import { EstadisticaExportar } from "@/features/academic-management/reports/components/estadistica/estadistica-exportar"
import { TEXTO_ESTADO_VACIO } from "@/features/academic-management/reports/components/estadistica/estadistica-avisos"
import { Mensaje } from "@/features/academic-management/reports/components/estadistica/estadistica-comun"
import { VistaActividades } from "@/features/academic-management/reports/components/estadistica/vista-actividades"
import { VistaCaja } from "@/features/academic-management/reports/components/estadistica/vista-caja"
import type { EndpointEstadistica } from "@/features/academic-management/reports/utils/estadistica-vista"
import { tituloSeleccion } from "@/features/academic-management/reports/utils/estadistica-titulo"
import { pluralizarRotulo } from "@/features/academic-management/commons/utils/rotulos"
import {
  ROTULO_ACTIVIDAD_FALLBACK,
  rotuloEnMinuscula,
} from "@/features/planeador/api/query/use-rotulo-actividad-query"
import { usePlaneadorEstadisticaOpcionesQuery }from "@/features/planeador/api/query/use-planeador-estadistica-opciones-query"
import { EstadisticaFiltrosDocente } from "@/features/planeador/components/estadistica/estadistica-filtros-docente"
import { usePlaneadorEstadisticaSearch } from "@/features/planeador/hooks/use-planeador-estadistica-search"
import {
  MOSTRAR_CAJA,
  MOSTRAR_RANKING,
  repartirOpciones,
} from "@/features/planeador/lib/estadistica-opciones"

/** Qué consulta (y qué reporte) corresponde a cada «Mostrar»: la tabla y el ranking salen de `actividad`; el ranking se ordena en pantalla. */
const ENDPOINT_POR_FORMA: Record<string, EndpointEstadistica> = {
  [MOSTRAR_CAJA]: "caja",
  [MOSTRAR_RANKING]: "ranking",
}

function PlaneadorEstadisticaContent() {
  const url = usePlaneadorEstadisticaSearch()
  const consulta = usePlaneadorEstadisticaOpcionesQuery()
  const { periodos, grupos, agrupar, mostrar, forma } = repartirOpciones(consulta.data ?? [], url.search.mostrar)

  const periodosElegidos = url.search.periodos ?? []
  const gruposElegidos = url.search.grupos ?? []
  const hayEleccion = periodosElegidos.length > 0 && gruposElegidos.length > 0
  const valorForma = forma?.valor ?? ""
  const filtros = { FK_TGRUPOS: gruposElegidos, PERIODOS: periodosElegidos }
  const titulo = tituloSeleccion(periodos, grupos, periodosElegidos, gruposElegidos)
  const rotulo = agrupar?.nombre ?? ROTULO_ACTIVIDAD_FALLBACK
  const plural = rotuloEnMinuscula(
    String(agrupar?.extra.rotulo_ejecucion_plural || pluralizarRotulo(ROTULO_ACTIVIDAD_FALLBACK)),
  )

  return (
    <TableScreen>
      <TableScreenHeader>
        <TableScreenTitle
          ruta="Planeador"
          action={
            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" color="neutral" onClick={url.volver}>
                <ArrowLeftIcon data-icon="inline-start" />
                Volver
              </Button>
              {hayEleccion && (
                <EstadisticaExportar
                  origen="planeador"
                  endpoint={ENDPOINT_POR_FORMA[valorForma] ?? "actividades"}
                  filtros={filtros}
                  etiqueta={titulo}
                />
              )}
            </div>
          }
        >
          {`Estadística de mis ${plural}`}
        </TableScreenTitle>
        <NoticeOutlet className="mx-(--screen-spacing) my-4" />
      </TableScreenHeader>
      <TableScreenBody>
        {consulta.error ? (
          <Mensaje>{getErrorMessage(consulta.error)}</Mensaje>
        ) : consulta.isPending ? (
          <Mensaje>Cargando filtros…</Mensaje>
        ) : (
          <div className="flex flex-col gap-4">
            <EstadisticaFiltrosDocente
              periodos={periodos}
              grupos={grupos}
              periodosElegidos={periodosElegidos}
              gruposElegidos={gruposElegidos}
              agrupar={rotulo}
              mostrar={mostrar}
              mostrarElegido={valorForma}
              onPeriodos={url.setPeriodos}
              onGrupos={url.setGrupos}
              onMostrar={(valor) => url.setSearch({ mostrar: valor })}
            />
            <p className="text-xs text-muted-foreground">Los campos marcados con * son obligatorios</p>
            {!hayEleccion ? (
              <Mensaje>{TEXTO_ESTADO_VACIO}</Mensaje>
            ) : valorForma === MOSTRAR_CAJA ? (
              <VistaCaja origen="planeador" filtros={filtros} />
            ) : (
              <VistaActividades
                origen="planeador"
                filtros={filtros}
                forma={valorForma}
                rotulo={rotulo}
                variosGrupos={gruposElegidos.length > 1}
              />
            )}
          </div>
        )}
      </TableScreenBody>
    </TableScreen>
  )
}

export function PlaneadorEstadisticaPage() {
  return (
    <NoticeProvider>
      <PlaneadorEstadisticaContent />
    </NoticeProvider>
  )
}
