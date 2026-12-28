import * as React from "react"

import {
  TableScreen,
  TableScreenBody,
  TableScreenHeader,
  TableScreenTitle,
} from "@/components/layout/table-screen"
import { NoticeOutlet, NoticeProvider } from "@/components/notice/notice-context"
import { Button } from "@/components/ui/button"
import { ChartLineUpIcon } from "@/components/ui/icons"
import { getErrorMessage } from "@/lib/api-client"

import { EstadisticaExportar } from "@/features/academic-management/reports/components/estadistica/estadistica-exportar"
import { EstadisticaFiltros } from "@/features/academic-management/reports/components/estadistica/estadistica-filtros"
import { EstadisticaOpcionesVista } from "@/features/academic-management/reports/components/estadistica/estadistica-opciones-vista"
import { EstadisticaResultados } from "@/features/academic-management/reports/components/estadistica/estadistica-resultados"
import { VistaEvolucion } from "@/features/academic-management/reports/components/estadistica/vista-evolucion"
import { useEstadisticaContextoInicial } from "@/features/academic-management/reports/hooks/use-estadistica-contexto-inicial"
import { useEstadisticaOpciones } from "@/features/academic-management/reports/hooks/use-estadistica-opciones"
import { useEstadisticaSearch } from "@/features/academic-management/reports/hooks/use-estadistica-search"
import { PERIODO_FINAL_ID } from "@/features/academic-management/reports/api/types"
import { tituloSeleccion } from "@/features/academic-management/reports/utils/estadistica-titulo"
import { resolverVista } from "@/features/academic-management/reports/utils/estadistica-vista"

function EstadisticaContent() {
  const url = useEstadisticaSearch()
  const opciones = useEstadisticaOpciones(url.search)
  useEstadisticaContextoInicial(opciones, url.search, url.setContexto)

  const vista = resolverVista({
    forma: opciones.forma?.valor ?? "",
    agrupar: opciones.agrupar?.valor ?? "",
    grupos: opciones.gruposElegidos,
    periodos: opciones.periodosElegidos,
    desglosar: opciones.desglosar,
    niveles: opciones.niveles,
    genero: Boolean(url.search.genero),
    estudiantes: Boolean(url.search.estudiantes),
  })
  const titulo = tituloSeleccion(
    opciones.periodos,
    opciones.grupos,
    opciones.periodosElegidos,
    opciones.gruposElegidos,
    url.search.anio,
  )
  const hayEleccion = opciones.gruposElegidos.length > 0 && opciones.periodosElegidos.length > 0

  // La marca de estudiantes vale solo para la selección de grupos y períodos con la que se hizo.
  const clave = `${opciones.gruposElegidos.join()}|${opciones.periodosElegidos.join()}`
  const [marcas, setMarcas] = React.useState<{ clave: string; ids: number[] }>({ clave, ids: [] })
  const marcados = marcas.clave === clave ? marcas.ids : []
  const abrirEvolucion = (ids: number[]) => url.setSearch({ evolucion: ids })

  const evolucion = url.search.evolucion
  // La evolución se ve por todos los períodos reales, no solo por los elegidos.
  const filtrosEvolucion = {
    FK_TMATRICULAS: evolucion ?? [],
    PERIODOS: opciones.periodos.filter((p) => p.id !== PERIODO_FINAL_ID).map((p) => p.id),
  }

  if (evolucion?.length) {
    return (
      <TableScreen>
        <TableScreenHeader>
          <TableScreenTitle
            ruta="Estadística de rendimiento"
            onVolver={() => url.setSearch({ evolucion: undefined })}
            action={<EstadisticaExportar endpoint="evolucion" filtros={filtrosEvolucion} />}
          >
            Evolución
          </TableScreenTitle>
          <NoticeOutlet className="mx-(--screen-spacing) my-4" />
        </TableScreenHeader>
        <TableScreenBody>
          {filtrosEvolucion.PERIODOS.length > 0 && (
            <VistaEvolucion filtros={filtrosEvolucion} abreviarPeriodo={opciones.abreviarPeriodo} />
          )}
        </TableScreenBody>
      </TableScreen>
    )
  }

  return (
    <TableScreen>
      <TableScreenHeader>
        <TableScreenTitle
          ruta="Informes y consolidados"
          onVolver={url.volver}
          action={
            <div className="flex items-center gap-2">
              {vista.tipo === "seleccion" && marcados.length > 0 && (
                <Button type="button" variant="outline" color="neutral" onClick={() => abrirEvolucion(marcados)}>
                  <ChartLineUpIcon data-icon="inline-start" />
                  Ver evolución ({marcados.length})
                </Button>
              )}
              {hayEleccion && vista.endpoint && (
                <EstadisticaExportar
                  endpoint={vista.endpoint}
                  // Por actividad el ranking lo ordena la pantalla: el archivo necesita saber cuál para salir igual.
                  filtros={
                    vista.endpoint === "actividades" && opciones.forma?.valor?.startsWith("RANKING_")
                      ? { ...vista.filtros, RANKING: opciones.forma.valor }
                      : vista.filtros
                  }
                  etiqueta={titulo}
                />
              )}
            </div>
          }
        >
          Estadística de rendimiento
        </TableScreenTitle>
        <NoticeOutlet className="mx-(--screen-spacing) my-4" />
      </TableScreenHeader>
      <TableScreenBody>
        {opciones.error ? (
          <p className="py-8 text-center text-sm text-muted-foreground">{getErrorMessage(opciones.error)}</p>
        ) : opciones.cargando ? (
          <p className="py-8 text-center text-sm text-muted-foreground">Cargando filtros…</p>
        ) : (
          <div className="flex flex-col gap-4">
            <EstadisticaFiltros
              opciones={opciones}
              search={url.search}
              onContexto={url.setContexto}
              onPeriodos={url.setPeriodos}
              onGrupos={url.setGrupos}
              onCambio={url.setSearch}
            />
            <p className="text-xs text-muted-foreground">Los campos marcados con * son obligatorios</p>
            <EstadisticaOpcionesVista opciones={opciones} search={url.search} onCambio={url.setSearch} />
            <EstadisticaResultados
              opciones={opciones}
              vista={vista}
              titulo={titulo}
              seleccion={{ marcados, onMarcados: (ids) => setMarcas({ clave, ids }), onEvolucion: abrirEvolucion }}
            />
          </div>
        )}
      </TableScreenBody>
    </TableScreen>
  )
}

export function EstadisticaPage() {
  return (
    <NoticeProvider>
      <EstadisticaContent />
    </NoticeProvider>
  )
}
