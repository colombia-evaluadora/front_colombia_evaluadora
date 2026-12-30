import type { ReactNode } from "react"

import { Badge } from "@/components/ui/badge"

import {
  toFilaTabla,
  useContextoEstadisticaQuery,
  useVistaEstadisticaQuery,
} from "@/features/academic-management/reports/api/query/use-estadistica-query"
import {
  AvisoTransicion,
  EstadisticaAvisos,
  TEXTO_ESTADO_VACIO,
} from "@/features/academic-management/reports/components/estadistica/estadistica-avisos"
import { ConDatos, Mensaje } from "@/features/academic-management/reports/components/estadistica/estadistica-comun"
import { EstadisticaTabla } from "@/features/academic-management/reports/components/estadistica/estadistica-tabla"
import { VistaActividades } from "@/features/academic-management/reports/components/estadistica/vista-actividades"
import { VistaCaja } from "@/features/academic-management/reports/components/estadistica/vista-caja"
import { VistaDispersion } from "@/features/academic-management/reports/components/estadistica/vista-dispersion"
import { VistaGrafico } from "@/features/academic-management/reports/components/estadistica/vista-grafico"
import {
  VistaEstudiantes,
  VistaRanking,
  VistaSeleccion,
} from "@/features/academic-management/reports/components/estadistica/vista-rankings"
import { VistaTransicion } from "@/features/academic-management/reports/components/estadistica/vista-transicion"
import type { OpcionesEstadistica } from "@/features/academic-management/reports/hooks/use-estadistica-opciones"
import { cabeceraAgrupacion } from "@/features/academic-management/reports/utils/estadistica-tabla"
import type { Vista } from "@/features/academic-management/reports/utils/estadistica-vista"

export interface SeleccionEvolucion {
  marcados: number[]
  onMarcados: (ids: number[]) => void
  onEvolucion: (ids: number[]) => void
}

interface Props {
  opciones: OpcionesEstadistica
  vista: Vista
  titulo: string
  seleccion: SeleccionEvolucion
}

function Tabla({ opciones, vista }: Pick<Props, "opciones" | "vista">) {
  const consulta = useVistaEstadisticaQuery("tabla", vista.filtros, toFilaTabla)
  const { agrupar, desglosar, niveles } = opciones
  return (
    <ConDatos consulta={consulta}>
      {(filas) => (
        <EstadisticaTabla
          key={`${agrupar?.valor}-${desglosar}`}
          filas={filas}
          agrupacion={cabeceraAgrupacion(agrupar?.valor ?? "", agrupar?.nombre ?? "", desglosar, niveles)}
          esArea={agrupar?.valor === "AREA"}
          rotulos={opciones.rotulos}
          desglosada={desglosar}
          conTransicion={opciones.periodosElegidos.length >= 2}
          abreviarRaiz={desglosar && agrupar?.valor === "PERIODO_EVALUACION" ? opciones.abreviarPeriodo : undefined}
        />
      )}
    </ConDatos>
  )
}

function contenido({ opciones, vista, seleccion }: Props): ReactNode {
  const { filtros } = vista
  const agrupacion = opciones.agrupar?.nombre ?? ""
  const forma = opciones.forma?.valor ?? ""
  switch (vista.tipo) {
    case "tabla":
      return <Tabla opciones={opciones} vista={vista} />
    case "grafico":
      return <VistaGrafico filtros={filtros} />
    case "seleccion":
      return <VistaSeleccion filtros={filtros} {...seleccion} />
    case "ranking":
      return <VistaRanking filtros={filtros} agrupacion={agrupacion} reprobacion={forma === "RANKING_REPROBACION"} />
    case "estudiantes":
      return <VistaEstudiantes filtros={filtros} porGenero={filtros.POR_GENERO === true} />
    case "actividades":
      return (
        <VistaActividades
          filtros={filtros}
          forma={forma}
          rotulo={agrupacion}
          variosGrupos={opciones.gruposElegidos.length > 1}
        />
      )
    case "caja":
      return <VistaCaja filtros={filtros} />
    case "dispersion":
      return <VistaDispersion filtros={filtros} />
    case "sinVista":
      return <Mensaje>Esta forma de mostrar no aplica a la agrupación elegida; use tabla, ranking o diagrama de caja.</Mensaje>
  }
}

/** Avisos, encabezado y la vista elegida. Sin períodos y grupos no se consulta nada. */
export function EstadisticaResultados(props: Props) {
  const { opciones, vista } = props
  const { gruposElegidos: grupos, periodosElegidos: periodos } = opciones
  const hayEleccion = grupos.length > 0 && periodos.length > 0
  const contexto = useContextoEstadisticaQuery(hayEleccion ? { grupos, periodos } : null)

  if (!hayEleccion) return <Mensaje>{TEXTO_ESTADO_VACIO}</Mensaje>

  const avisos = contexto.data ?? []
  // En la transición insuficiente, el período sin definitivas ya va dentro de su propio aviso.
  const comparaPeriodos = vista.tipo === "tabla" && periodos.length >= 2
  const insuficiente = comparaPeriodos && avisos.some((a) => a.tipo === "TRANSICION_INSUFICIENTE")
  const sinDefinitivas = avisos.flatMap((a) =>
    a.tipo === "PERIODO_SIN_DEFINITIVAS" && a.periodoId != null
      ? [opciones.abreviarPeriodo(opciones.nombrePeriodo(a.periodoId))]
      : [],
  )

  return (
    <div className="flex flex-col gap-3">
      <EstadisticaAvisos
        avisos={insuficiente ? avisos.filter((a) => a.tipo !== "PERIODO_SIN_DEFINITIVAS") : avisos}
        nombrePeriodo={opciones.nombrePeriodo}
      />
      {insuficiente && <AvisoTransicion sinDefinitivas={[...new Set(sinDefinitivas)]} />}
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-sm font-bold">{props.titulo}</h2>
        {avisos.some((a) => a.tipo === "CALIFICADO_CON_DEFINITIVAS") && (
          <Badge variant="soft" color="success">
            Calificado con definitivas
          </Badge>
        )}
        <Badge variant="soft" color="info">
          Enfoque Evaluativo
        </Badge>
      </div>
      {contenido(props)}
      {comparaPeriodos && contexto.data && !insuficiente && (
        <VistaTransicion
          grupos={grupos}
          periodos={periodos}
          etiqueta={props.titulo}
          abreviarPeriodo={opciones.abreviarPeriodo}
        />
      )}
    </div>
  )
}
