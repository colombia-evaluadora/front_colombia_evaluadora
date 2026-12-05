import { Badge } from "@/components/ui/badge"
import { InfoIcon } from "@/components/ui/icons"
import { cn } from "@/lib/utils"

import type { TarjetaFormValues } from "@/features/administration/tarjetas-inicio/api/schema"
import type {
  ColumnaOpcion,
  IndicadorOpcion,
  ListadoOpcion,
} from "@/features/administration/tarjetas-inicio/api/types"

const numero = new Intl.NumberFormat("es-CO")
const pct = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 1 })

/** Cifras de ejemplo, estables por posición: la vista previa no consulta datos reales. */
const EJEMPLO = [640, 320, 180, 96, 41, 22, 15, 9]
const PORCENTAJES = [82, 74, 69, 61, 55, 48]

/**
 * Vista previa de la tarjeta con cifras de ejemplo, como se vería en el Inicio (Sección 4.5; patrones de la Guía de
 * Diseño UX, Sección 23). Cambia con cada campo del formulario.
 */
export function VistaPreviaTarjeta({
  v,
  indicador,
  listado,
}: {
  v: TarjetaFormValues
  indicador: IndicadorOpcion | undefined
  listado: ListadoOpcion | undefined
}) {
  const esIndicador = v.queMide === "INDICADOR"
  const categorias: ColumnaOpcion[] = (esIndicador ? indicador?.categorias : listado?.categorias) ?? []
  const filas = categorias.find((c) => c.codigo === v.agruparPor)?.valores ?? []
  const columnas = categorias.find((c) => c.codigo === v.agruparColumnasPor)?.valores ?? []
  const valorPct = 74.7
  const total = filas.length ? filas.reduce((s, _, i) => s + (EJEMPLO[i] ?? 5), 0) : 1977
  const mensaje = esIndicador ? indicador?.mensaje.replace("N de M", "112 de 150") : v.mensaje.trim()
  const lectura = v.lectura || indicador?.lectura || "SIN_JUICIO"
  const nivelMedio = Number(v.nivelMedio.replace(",", "."))
  const nivelAlto = Number(v.nivelAlto.replace(",", "."))
  const nivel =
    v.mostrarNivel && esIndicador && v.nivelMedio && v.nivelAlto
      ? valorPct >= nivelAlto
        ? "Alto"
        : valorPct >= nivelMedio
          ? "Medio"
          : "Bajo"
      : null
  const favorable = (sube: boolean) => (lectura === "SIN_JUICIO" ? null : (lectura === "MAYOR_MEJOR") === sube)

  const cifra = esIndicador ? `${pct.format(valorPct)} %` : numero.format(total)
  const variacion =
    v.mostrarVariacion && (v.grafica === "CIFRA_LINEA" || v.grafica === "CIFRA_BARRAS") && v.compararCon ? (
      <Variacion como={v.mostrarComo} favorable={favorable(true)} compararCon={v.compararCon} />
    ) : null

  return (
    <div className="rounded-md border border-border bg-card p-4 shadow-xs">
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-medium">{v.titulo.trim() || "Título de la tarjeta"}</p>
        {esIndicador ? <InfoIcon className="size-4 shrink-0 text-muted-foreground" aria-label="Ficha" /> : null}
      </div>

      {!v.grafica ? (
        <p className="mt-4 text-sm text-muted-foreground">Elija qué mide y la gráfica para ver la tarjeta.</p>
      ) : (
        <div className="mt-2 grid gap-3">
          <div className="flex items-center gap-3">
            {v.grafica === "CIFRA_LINEA" && v.estiloCifra === "ANILLO" ? <Anillo valor={valorPct} /> : null}
            <p className="text-3xl font-semibold tabular-nums">{cifra}</p>
          </div>
          {variacion}

          {v.grafica === "CIFRA_BARRAS" && filas.length ? (
            <ul className="grid gap-1.5">
              {filas.map((f, i) => {
                const valor = esIndicador ? (PORCENTAJES[i] ?? 50) : (EJEMPLO[i] ?? 5)
                const ancho = esIndicador ? valor : (valor / Math.max(...filas.map((_, j) => EJEMPLO[j] ?? 5))) * 100
                return (
                  <li key={f} className="grid grid-cols-[6rem_1fr_3rem] items-center gap-2 text-xs">
                    <span className="truncate">{f}</span>
                    <span className="h-2 rounded-full bg-muted">
                      <span className="block h-2 rounded-full bg-primary" style={{ width: `${ancho}%` }} />
                    </span>
                    <span className="text-right tabular-nums">{esIndicador ? `${valor} %` : numero.format(valor)}</span>
                  </li>
                )
              })}
            </ul>
          ) : null}

          {v.grafica === "CIFRA_TENDENCIA" ? <Tendencia area={v.estiloTendencia === "AREA"} /> : null}

          {v.grafica === "CIFRA_LISTA" ? (
            <ListaEjemplo listado={listado} texto={v.textoFila} detalle={v.detalleFila} />
          ) : null}

          {v.grafica === "CIFRA_MAPA" && filas.length && columnas.length ? (
            <MapaCalor filas={filas} columnas={columnas} />
          ) : null}

          {mensaje ? <p className="text-xs text-muted-foreground">{mensaje}</p> : null}
          {nivel ? (
            <p className="flex items-center gap-2 text-xs">
              <span className="text-muted-foreground">{v.rotuloNivel.trim() || "Nivel"}</span>
              <Badge
                variant="soft"
                color={
                  lectura === "SIN_JUICIO"
                    ? "info"
                    : favorable(nivel === "Alto")
                      ? "success"
                      : nivel === "Medio"
                        ? "warning"
                        : "destructive"
                }
              >
                {nivel}
              </Badge>
            </p>
          ) : null}
        </div>
      )}
    </div>
  )
}

function Variacion({
  como,
  favorable,
  compararCon,
}: {
  como: string
  favorable: boolean | null
  compararCon: string
}) {
  const base: Record<string, string> = {
    PERIODO_EVALUACION: "en el período anterior",
    PERIODO_ACADEMICO: "en el período anterior",
    MES: "en el mes anterior",
    ANIO: "en el año anterior",
  }
  const texto = como === "PORCENTAJE" ? "2,9 %" : como === "AMBOS" ? "2,1 (2,9 %)" : "2,1"
  return (
    <p
      className={cn(
        "text-xs",
        favorable == null ? "text-muted-foreground" : favorable ? "text-green" : "text-red",
      )}
    >
      ↗ {texto} más que {base[compararCon] ?? "en el período anterior"}
    </p>
  )
}

function Anillo({ valor }: { valor: number }) {
  const r = 16
  const c = 2 * Math.PI * r
  return (
    <svg viewBox="0 0 40 40" className="size-10 -rotate-90" aria-hidden>
      <circle cx="20" cy="20" r={r} fill="none" strokeWidth="5" className="stroke-muted" />
      <circle
        cx="20"
        cy="20"
        r={r}
        fill="none"
        strokeWidth="5"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - valor / 100)}
        className="stroke-primary"
      />
    </svg>
  )
}

function Tendencia({ area }: { area: boolean }) {
  const puntos = [30, 42, 38, 55, 60, 52, 68]
  const coords = puntos.map((p, i) => `${(i / (puntos.length - 1)) * 200},${80 - p}`).join(" ")
  return (
    <svg viewBox="0 0 200 80" className="h-20 w-full" aria-hidden>
      {area ? <polygon points={`0,80 ${coords} 200,80`} className="fill-primary/20" /> : null}
      <polyline points={coords} fill="none" strokeWidth="2" className="stroke-primary" />
    </svg>
  )
}

function ListaEjemplo({
  listado,
  texto,
  detalle,
}: {
  listado: ListadoOpcion | undefined
  texto: string
  detalle: string
}) {
  const textos = listado?.columnasTexto.find((c) => c.codigo === texto)?.valores ?? []
  const detalles = listado?.columnasDetalle.find((c) => c.codigo === detalle)?.valores ?? []
  if (!textos.length) return null
  const filas = Array.from({ length: 5 }, (_, i) => [textos[i % textos.length], detalles[i % Math.max(detalles.length, 1)]])
  return (
    <div className="grid gap-1">
      <ul className="divide-y divide-border text-xs">
        {filas.map(([t, d], i) => (
          <li key={i} className="flex justify-between gap-2 py-1">
            <span>{t}</span>
            <span className="text-muted-foreground">{d}</span>
          </li>
        ))}
      </ul>
      <p className="text-xs text-muted-foreground">Mostrando 5 de 6</p>
    </div>
  )
}

function MapaCalor({ filas, columnas }: { filas: string[]; columnas: string[] }) {
  const valor = (i: number, j: number) => Math.max(0, Math.round((EJEMPLO[i] ?? 20) / (j + 1.5)))
  const max = Math.max(...filas.flatMap((_, i) => columnas.map((_, j) => valor(i, j))), 1)
  return (
    <table className="w-full text-xs">
      <thead>
        <tr>
          <th />
          {columnas.map((c) => (
            <th key={c} className="px-1 py-0.5 text-center font-normal text-muted-foreground">
              {c}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {filas.map((f, i) => (
          <tr key={f}>
            <th className="pr-2 text-left font-normal">{f}</th>
            {columnas.map((c, j) => {
              const v = valor(i, j)
              return (
                <td
                  key={c}
                  className="border border-card px-1 py-1 text-center tabular-nums"
                  style={{ backgroundColor: `color-mix(in oklab, var(--primary) ${Math.round((v / max) * 70) + 8}%, transparent)` }}
                >
                  {numero.format(v)}
                </td>
              )
            })}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
