"use no memo"

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

import { toCaja, type CajaRow } from "@/features/academic-management/reports/api/query/estadistica-mappers"
import {
  useVistaEstadisticaQuery,
  type OrigenEstadistica,
} from "@/features/academic-management/reports/api/query/use-estadistica-query"
import type { FilaCaja } from "@/features/academic-management/reports/api/types/estadistica"
import { ConDatos, Mensaje } from "@/features/academic-management/reports/components/estadistica/estadistica-comun"
import { maximoEscala, posicion } from "@/features/academic-management/reports/utils/estadistica-graficos"
import { formatoPromedio } from "@/features/academic-management/reports/utils/estadistica-tabla"

const nota = (promedio: number | null) =>
  formatoPromedio({ promedio, esNumerico: true, promedioValoracion: null, promedioSimbolo: null })

const MARCAS = [0, 0.2, 0.4, 0.6, 0.8, 1]

function Caja({ fila, maximo }: { fila: FilaCaja; maximo: number }) {
  const x = (v: number | null) => `${posicion(v ?? 0, maximo)}%`
  const tramo = (a: number | null, b: number | null) => ({
    left: x(a),
    width: `${posicion(b ?? 0, maximo) - posicion(a ?? 0, maximo)}%`,
  })
  const resumen = `${fila.etiqueta}: mínimo ${nota(fila.minimo)}, primer cuartil ${nota(fila.q1)}, mediana ${nota(fila.mediana)}, tercer cuartil ${nota(fila.q3)}, máximo ${nota(fila.maximo)}, N ${fila.n}`

  return (
    <div className="grid grid-cols-[minmax(6rem,16rem)_1fr_7rem] items-center gap-3">
      <span className="text-right text-sm wrap-break-word">{fila.etiqueta}</span>
      <Tooltip>
        <TooltipTrigger render={<button type="button" aria-label={resumen} className="relative h-7 w-full outline-none focus-visible:ring-2 focus-visible:ring-ring/50" />}>
          <span className="absolute top-1/2 h-px bg-muted-foreground" style={tramo(fila.minimo, fila.maximo)} />
          <span className="absolute top-1.5 h-4 w-px bg-muted-foreground" style={{ left: x(fila.minimo) }} />
          <span className="absolute top-1.5 h-4 w-px bg-muted-foreground" style={{ left: x(fila.maximo) }} />
          <span className="absolute top-1 h-5 rounded-xs border border-primary bg-primary-22" style={tramo(fila.q1, fila.q3)} />
          <span className="absolute top-1 h-5 w-0.5 bg-primary" style={{ left: x(fila.mediana) }} />
        </TooltipTrigger>
        <TooltipContent className="flex-col items-start gap-0">
          <span className="block font-bold">{fila.etiqueta}</span>
          <span className="block">
            Mínimo {nota(fila.minimo)} · Máximo {nota(fila.maximo)}
          </span>
          <span className="block">
            Primer cuartil {nota(fila.q1)} · Tercer cuartil {nota(fila.q3)}
          </span>
          <span className="block">
            Mediana {nota(fila.mediana)} · N {fila.n}
          </span>
        </TooltipContent>
      </Tooltip>
      <span className="text-sm font-bold tabular-nums">Mediana {nota(fila.mediana)}</span>
    </div>
  )
}

/** Diagrama de caja horizontal sobre un eje común, con la mediana escrita y leyenda fija. */
export function VistaCaja({ filtros, origen }: { filtros: Record<string, unknown>; origen?: OrigenEstadistica }) {
  const consulta = useVistaEstadisticaQuery("caja", filtros, (r: CajaRow) => toCaja(r), origen)
  return (
    <ConDatos consulta={consulta}>
      {(filas) => {
        if (filas.some((f) => f.mediana == null)) return <Mensaje>La escala no es numérica; consulte la tabla.</Mensaje>
        const maximo = maximoEscala(filas[0].formato, filas.map((f) => f.maximo ?? 0))
        return (
          <div className="flex max-w-4xl flex-col gap-2">
            {filas.map((f) => (
              <Caja key={f.etiqueta} fila={f} maximo={maximo} />
            ))}
            <div className="grid grid-cols-[minmax(6rem,16rem)_1fr_7rem] gap-3" aria-hidden>
              <span />
              <span className="flex justify-between text-xs text-muted-foreground">
                {MARCAS.map((m) => (
                  <span key={m}>{nota(m * maximo).replace(/,0$/, "")}</span>
                ))}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              Caja: del 25 % al 75 % · Línea gruesa: mediana · Extremos: mínimo y máximo
            </p>
          </div>
        )
      }}
    </ConDatos>
  )
}
