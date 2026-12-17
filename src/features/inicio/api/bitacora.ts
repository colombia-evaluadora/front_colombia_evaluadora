/**
 * Tarjetas que salen de la Bitácora (ClickHouse): eval-col las manda sin cifra ni gráfica porque no lee ClickHouse,
 * y aquí se completan con los endpoints `audit-cval` antes de pasar a dominio.
 */
import { api } from "@/lib/api-client"
import { AUDIT_API_PREFIX } from "@/lib/api-routes"

import { BITACORA_MODULOS } from "@/features/bitacora/api/types/bitacora"
import type { AmpliarRow, GraficaRow, TablaRow, TarjetaRow } from "@/features/inicio/api/rows"
import type { OrdenAmpliar } from "@/features/inicio/api/types/inicio"

const RUTAS: Record<string, string> = {
  AS_BITACORA_INSTALACION: "/inicio/bitacora/actividad",
  AS_RESTAURACIONES: "/inicio/bitacora/restauraciones",
  AS_DESCARGAS_INSTALACION: "/inicio/bitacora/exportaciones",
  AS_BITACORA_ESTABLECIMIENTO: "/inicio/bitacora/actividad-establecimiento",
  AS_DESCARGAS_ESTABLECIMIENTO: "/inicio/bitacora/exportaciones-establecimiento",
  AS_BITACORA_ESTABLECIMIENTOS: "/inicio/bitacora/actividad-establecimientos",
}

/** Filtran por el establecimiento de la cabecera, si se eligió uno. */
const CON_ESTABLECIMIENTO_OPCIONAL = new Set(["AS_BITACORA_INSTALACION", "AS_BITACORA_ESTABLECIMIENTOS"])

const DEL_ESTABLECIMIENTO = new Set(["AS_BITACORA_ESTABLECIMIENTO", "AS_DESCARGAS_ESTABLECIMIENTO"])
const DESCARGAS = new Set(["AS_DESCARGAS_INSTALACION", "AS_DESCARGAS_ESTABLECIMIENTO"])

interface FilaBitacora {
  mes?: string
  modulo?: string
  eventos: number
}

const miles = new Intl.NumberFormat("es-CO")
const nombreMes = new Intl.DateTimeFormat("es-CO", { month: "long", timeZone: "UTC" })
const mayuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
// Como en el prototipo: «Cobertura», no «Cobertura Educativa».
const NOMBRE_MODULO: Record<string, string> = { ...BITACORA_MODULOS, COBERTURA: "Cobertura" }
const nombreModulo = (m: string) => NOMBRE_MODULO[m.toUpperCase()] ?? mayuscula(m.replaceAll("_", " ").toLowerCase())

/** Los últimos seis meses como `yyyy-MM-01`, del más antiguo al actual (hora de Bogotá). */
function ultimosMeses(): string[] {
  const [anio, mes] = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Bogota",
    year: "numeric",
    month: "2-digit",
  })
    .format(new Date())
    .split("-")
    .map(Number)
  return Array.from({ length: 6 }, (_, i) => {
    const d = new Date(Date.UTC(anio, mes - 1 - (5 - i), 1))
    return d.toISOString().slice(0, 10)
  })
}

const etiquetaMes = (iso: string) => mayuscula(nombreMes.format(new Date(`${iso}T00:00:00Z`)))

/** La base que la define: una propia de la Bitácora (`PROPIA_n`) trae la suya en `calculo`. */
const codigoDe = (t: TarjetaRow) => t.calculo ?? t.codigo

/** Solo las que llegan del back real sin gráfica; los mocks ya las traen completas. */
const porCompletar = (t: TarjetaRow) => codigoDe(t) in RUTAS && t.grafica == null

/** Las del establecimiento traen su establecimiento y sede en `ver.filtros` (el ADM no elige establecimiento). */
function consultaDe(t: TarjetaRow, establecimiento: number | null) {
  const codigo = codigoDe(t)
  if (DEL_ESTABLECIMIENTO.has(codigo)) {
    const filtros = (t.ver?.filtros ?? {}) as { establecimiento?: number; sede?: number }
    const params = new URLSearchParams({ ESTABLECIMIENTO: String(filtros.establecimiento ?? establecimiento ?? "") })
    if (filtros.sede != null && codigo === "AS_BITACORA_ESTABLECIMIENTO") params.set("SEDE", String(filtros.sede))
    return `?${params}`
  }
  return CON_ESTABLECIMIENTO_OPCIONAL.has(codigo) && establecimiento != null ? `?ESTABLECIMIENTO=${establecimiento}` : ""
}

async function filasDe(t: TarjetaRow, establecimiento: number | null) {
  const res = await api.get<{ rows?: FilaBitacora[] } | FilaBitacora[]>(
    `${AUDIT_API_PREFIX}${RUTAS[codigoDe(t)]}${consultaDe(t, establecimiento)}`,
  )
  return Array.isArray(res) ? res : (res?.rows ?? [])
}

function completar(t: TarjetaRow, filas: FilaBitacora[]): TarjetaRow {
  const cifra = (valor: number, mensaje: string) => [{ ...t.cifras[0], valor, mensaje }]
  if (DESCARGAS.has(codigoDe(t))) {
    const total = filas.reduce((s, f) => s + Number(f.eventos), 0)
    const grafica: GraficaRow = {
      tipo: "BARRAS",
      titulo: null,
      series: [{ id: "s0", nombre: "Descargas", tono: 1 }],
      categorias: filas.map((f) => nombreModulo(f.modulo ?? "")),
      columnas: null,
      valores: filas.map((f) => [Number(f.eventos)]),
      escala_mapa: null,
    }
    return { ...t, cifras: cifra(total, t.cifras[0]?.mensaje ?? "descargas y exportaciones"), grafica }
  }

  const meses = ultimosMeses()
  const ultimo = etiquetaMes(meses[5])
  if (t.codigo === "AS_RESTAURACIONES") {
    const porMes = new Map(filas.map((f) => [f.mes, Number(f.eventos)]))
    const valores = meses.map((m) => [porMes.get(m) ?? 0])
    const actual = valores[5][0]
    const delta = actual - valores[4][0]
    const comparacion =
      delta === 0
        ? "igual que"
        : `${miles.format(Math.abs(delta))} ${delta > 0 ? "más" : "menos"} que`
    return {
      ...t,
      cifras: cifra(
        actual,
        `restauraciones de información en ${ultimo.toLowerCase()} · ${comparacion} en ${etiquetaMes(meses[4]).toLowerCase()}`,
      ),
      grafica: {
        tipo: "AREA",
        titulo: null,
        series: [{ id: "s0", nombre: "Restauraciones", tono: 1 }],
        categorias: meses.map(etiquetaMes),
        columnas: null,
        valores,
        escala_mapa: null,
      },
    }
  }

  // Actividad por módulo: una línea por módulo, de mayor a menor actividad en el último mes.
  const modulos = [...new Set(filas.map((f) => f.modulo ?? ""))]
  const valor = (mes: string, modulo: string) =>
    Number(filas.find((f) => f.mes === mes && f.modulo === modulo)?.eventos ?? 0)
  modulos.sort((a, b) => valor(meses[5], b) - valor(meses[5], a) || a.localeCompare(b))
  const total = modulos.reduce((s, m) => s + valor(meses[5], m), 0)
  const detalle = modulos
    .slice(0, 2)
    .filter((m) => valor(meses[5], m) > 0)
    .map((m) => `${nombreModulo(m)} ${miles.format(valor(meses[5], m))}`)
    .join(", ")
  return {
    ...t,
    cifras: cifra(
      total,
      `eventos de la Bitácora en ${ultimo.toLowerCase()}${detalle ? ` · ${detalle}` : ""}`,
    ),
    grafica: {
      tipo: "LINEA",
      titulo: null,
      series: modulos.map((m, i) => ({ id: `s${i}`, nombre: nombreModulo(m), tono: i + 1 })),
      categorias: meses.map(etiquetaMes),
      columnas: null,
      valores: meses.map((mes) => modulos.map((m) => valor(mes, m))),
      escala_mapa: null,
    },
  }
}

/** Completa las tarjetas de la Bitácora; si ClickHouse falla, la tarjeta queda sin cifra en lugar de tumbar el Inicio. */
export async function completarBitacora(tarjetas: TarjetaRow[], establecimiento: number | null) {
  return Promise.all(
    tarjetas.map(async (t) => {
      if (!porCompletar(t)) return t
      try {
        const completa = completar(t, await filasDe(t, establecimiento))
        // Una propia sin gráfica (Cifra) muestra solo el total.
        return t.calculo && t.patron === "CIFRA" ? { ...completa, grafica: null } : completa
      } catch {
        return { ...t, estado: "SIN_DATOS_PERIODO" as const }
      }
    }),
  )
}

/** Tabla de Ampliar a partir de la gráfica completada (el back no la puede armar sin ClickHouse). */
function tablaDeGrafica(g: GraficaRow, orden: OrdenAmpliar, desc: boolean): TablaRow {
  const tendencia = g.tipo === "LINEA" || g.tipo === "AREA"
  const varias = g.series.length > 1
  const filas = g.categorias.map((nombre, i) => {
    const valores = g.valores[i] ?? []
    const fila: Record<string, string | number | null> = { nombre }
    g.series.forEach((s, j) => (fila[s.id] = valores[j] ?? null))
    const suma = valores.reduce<number>((acc, v) => acc + (v ?? 0), 0)
    if (varias) fila.total = suma
    return { fila, i, suma }
  })
  filas.sort((a, b) => {
    const r =
      orden === "NOMBRE"
        ? tendencia
          ? a.i - b.i
          : String(a.fila.nombre).localeCompare(String(b.fila.nombre))
        : b.suma - a.suma
    return desc ? -r : r
  })
  const total: Record<string, string | number | null> | null = tendencia
    ? null
    : { nombre: "Total" }
  if (total) {
    g.series.forEach((s, j) => (total[s.id] = g.valores.reduce((acc, v) => acc + (v[j] ?? 0), 0)))
    if (varias) total.total = filas.reduce((acc, f) => acc + f.suma, 0)
  }
  return {
    columnas: [
      { id: "nombre", rotulo: tendencia ? "Mes" : "Módulo", tipo: "TEXTO" },
      ...g.series.map((s) => ({
        id: s.id,
        rotulo: s.nombre,
        tipo: "CANTIDAD" as const,
        serie: s.id,
      })),
      ...(varias ? [{ id: "total", rotulo: "Total", tipo: "CANTIDAD" as const }] : []),
    ],
    filas: filas.map((f) => f.fila),
    total,
  }
}

export async function completarAmpliarBitacora(
  r: AmpliarRow,
  establecimiento: number | null,
  orden: OrdenAmpliar,
  desc: boolean,
): Promise<AmpliarRow> {
  if (!porCompletar(r.tarjeta)) return r
  const [tarjeta] = await completarBitacora([r.tarjeta], establecimiento)
  return {
    tarjeta,
    tabla: tarjeta.grafica ? tablaDeGrafica(tarjeta.grafica, orden, desc) : r.tabla,
  }
}
