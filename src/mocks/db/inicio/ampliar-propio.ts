/**
 * Tablas del panel Ampliar que no salen de la gráfica de la tarjeta (prototipo H.1.SUP.1b y H.1.ATE.1n). El front
 * pinta cualquier tabla que mande el back: estas solo traen columnas de texto propias.
 */
import type { TablaRow, TarjetaRow } from "@/features/inicio/api/rows"
import type { FilaTabla, OrdenAmpliar } from "@/features/inicio/api/types/inicio"
import { DESGLOSES_PROTOTIPO } from "@/mocks/db/inicio/desgloses-prototipo"

/** Establecimientos con información pendiente y qué les falta, una causa por línea (H.1.SUP.1b). */
const PENDIENTES_SUP: { establecimiento: string; falta: string[] }[] = [
  {
    establecimiento: "IE Mirador",
    falta: [
      "Período Académico 2027 con información obligatoria incompleta",
      "3 grados sin grupo",
      "2 grados sin plan de estudio",
      "Sin criterios de promoción",
    ],
  },
  {
    establecimiento: "IE Villa Nueva",
    falta: ["Sin rector(a) registrado", "Sede Norte con información obligatoria incompleta", "5 grupos sin estudiantes matriculados"],
  },
  { establecimiento: "IE Los Almendros", falta: ["Sin Sede", "Sin Período Académico"] },
]

/** Matriculados y asignados vigentes al cierre de cada semana desde la primera ubicación (H.1.ATE.1g). */
const INGRESO_POR_SEMANA: [number, number][] = [
  [0, 310],
  [68, 380],
  [150, 430],
  [244, 470],
  [320, 500],
  [371, 515],
  [412, 520],
]

/** Estudiantes con deserción y matriculados de cada establecimiento de la entidad (H.1.ATE.1i). */
const DESERCION_POR_ESTABLECIMIENTO: [string, number, number][] = [
  ["IE Central", 26, 455],
  ["IE Los Pinos", 24, 443],
  ["IE San José", 22, 431],
  ["IE Norte", 20, 419],
  ["IE Sur", 18, 407],
  ["IE La Esperanza", 16, 395],
  ["IE El Prado", 14, 383],
  ["IE Santa Rita", 12, 371],
  ["IE Bolívar", 10, 359],
  ["IE Simón Rodríguez", 8, 347],
  ["IE Las Palmas", 6, 335],
  ["IE Camilo Torres", 4, 323],
  ["IE Granada", 3, 311],
  ["IE Mirador", 3, 299],
  ["IE Villa Nueva", 3, 282],
]

/** Con menos evaluaciones que esto en un establecimiento, el avance se reserva (no se identifica a nadie). */
const MINIMO_EVALUACIONES = 5

function ordenar(filas: FilaTabla[], orden: OrdenAmpliar, desc: boolean, valor: (f: FilaTabla) => number | null) {
  return [...filas].sort((a, b) => {
    const va = valor(a)
    const vb = valor(b)
    // Las reservadas van siempre al final, en cualquier orden.
    if ((va == null) !== (vb == null)) return va == null ? 1 : -1
    const r = orden === "NOMBRE" || va == null ? String(a.nombre).localeCompare(String(b.nombre)) : va - vb!
    return desc ? -r : r
  })
}

export function tablaAmpliarPropia(t: TarjetaRow, orden: OrdenAmpliar, desc: boolean, territorial: boolean): TablaRow | null {
  if (t.codigo === "ES_INFORMACION_PENDIENTE") {
    const filas = PENDIENTES_SUP.map((p, i) => ({ id: i + 1, nombre: p.establecimiento, pendientes: p.falta.length, falta: p.falta.join("\n") }))
    return {
      columnas: [
        { id: "nombre", rotulo: "Establecimiento", tipo: "TEXTO", enlace: "ESTABLECIMIENTO" },
        { id: "pendientes", rotulo: "Pendientes", tipo: "CANTIDAD" },
        { id: "falta", rotulo: "Qué falta", tipo: "TEXTO" },
      ],
      // Valor: más pendientes primero.
      filas: ordenar(filas, orden, orden === "NOMBRE" ? desc : !desc, (f) => Number(f.pendientes)),
      total: null,
    }
  }
  if (t.codigo === "ED_AVANCE_EVALUACION" && territorial) {
    const filas = DESGLOSES_PROTOTIPO["IND.30"].filas.map((f) => {
      const reservado = Number(f.c1) < MINIMO_EVALUACIONES
      return {
        nombre: f.grupo,
        avance: reservado ? "Reservado" : Math.round(Number(f.c7)),
        en_firme: reservado ? "Reservado" : `${f.c6} de ${f.c1}`,
      }
    })
    return {
      columnas: [
        { id: "nombre", rotulo: "Establecimiento", tipo: "TEXTO", enlace: "ESTABLECIMIENTO" },
        { id: "avance", rotulo: "Avance", tipo: "PORCENTAJE" },
        { id: "en_firme", rotulo: "Evaluaciones en firme", tipo: "TEXTO" },
      ],
      // Valor: menor avance primero (lo que más necesita seguimiento); los reservados al final.
      filas: ordenar(filas, orden, desc, (f) => (typeof f.avance === "number" ? f.avance : null)),
      total: null,
    }
  }
  if (t.codigo === "CO_CUPO_INGRESO") {
    const filas = INGRESO_POR_SEMANA.map(([num, den], k) => ({
      nombre: `Semana ${k}`,
      num,
      den,
      pct: den > 0 ? Math.round((num / den) * 1000) / 10 : null,
    }))
    return {
      columnas: [
        { id: "nombre", rotulo: "Semana", tipo: "TEXTO" },
        { id: "num", rotulo: "Matriculados", tipo: "CANTIDAD" },
        { id: "den", rotulo: "Asignados vigentes", tipo: "CANTIDAD" },
        { id: "pct", rotulo: "Porcentaje", tipo: "PORCENTAJE" },
      ],
      filas: desc ? filas.reverse() : filas,
      total: null,
    }
  }
  if (t.codigo === "CO_DESERCION" && territorial) {
    const pct = (n: number, d: number) => (d > 0 ? Math.round((n / d) * 1000) / 10 : null)
    const filas = DESERCION_POR_ESTABLECIMIENTO.map(([nombre, s0, den]) => ({ nombre, s0, den, pct: pct(s0, den) }))
    const n = filas.reduce((a, f) => a + f.s0, 0)
    const d = filas.reduce((a, f) => a + f.den, 0)
    return {
      columnas: [
        { id: "nombre", rotulo: "Establecimiento", tipo: "TEXTO" },
        { id: "s0", rotulo: "Estudiantes con deserción", tipo: "CANTIDAD", serie: t.grafica?.series[0]?.id ?? "s0" },
        { id: "den", rotulo: "Matriculados", tipo: "CANTIDAD" },
        { id: "pct", rotulo: "% deserción", tipo: "PORCENTAJE" },
      ],
      filas: ordenar(filas, orden, orden === "NOMBRE" ? desc : !desc, (f) => Number(f.s0)),
      total: { nombre: "Total entidad", s0: n, den: d, pct: pct(n, d) },
    }
  }
  const rendEst = t.codigo === "GA_RENDIMIENTO_ESTABLECIMIENTO" && territorial
  if ((rendEst || t.codigo === "GA_RENDIMIENTO_SEDE_JORNADA_NIVEL") && t.grafica) {
    const g = t.grafica
    const pct = (n: number, d: number) => (d > 0 ? Math.round((n / d) * 1000) / 10 : null)
    const aprobatoria = g.series.map((s) => s.nombre !== "Bajo")
    const filas = g.categorias.map((nombre, i) => {
      const v = g.series.map((_, j) => g.valores[i]?.[j] ?? 0)
      const total = v.reduce((a, b) => a + b, 0)
      const ap = v.reduce((a, b, j) => a + (aprobatoria[j] ? b : 0), 0)
      return { nombre, ...Object.fromEntries(g.series.map((s, j) => [s.id, v[j]])), total, pct: pct(ap, total), ap } as FilaTabla
    })
    const suma = (k: string) => filas.reduce((acc, f) => acc + Number(f[k] ?? 0), 0)
    return {
      columnas: [
        { id: "nombre", rotulo: rendEst ? "Establecimiento" : "Sede · Jornada · Nivel", tipo: "TEXTO" },
        ...g.series.map((s) => ({ id: s.id, rotulo: s.nombre, tipo: "CANTIDAD" as const, serie: s.id })),
        { id: "total", rotulo: "Evaluados", tipo: "CANTIDAD" },
        { id: "pct", rotulo: "% con desempeño esperado", tipo: "PORCENTAJE" },
      ],
      filas: ordenar(filas, orden, orden === "NOMBRE" ? desc : !desc, (f) => Number(rendEst ? f.pct : f.total)).map(({ ap: _ap, ...f }) => f),
      total: {
        nombre: rendEst ? "Total entidad" : "Total",
        ...Object.fromEntries(g.series.map((s) => [s.id, suma(s.id)])),
        total: suma("total"),
        pct: pct(suma("ap"), suma("total")),
      },
    }
  }
  if (t.codigo === "CO_AVANCE_MATRICULA" && t.grafica) {
    const g = t.grafica
    const miles = (n: number) => n.toLocaleString("es-CO")
    const signo = (d: number) => (d >= 0 ? "+" : "−")
    const filas = g.categorias.map((nombre, i) => {
      const n = g.valores[i]?.[0] ?? 0
      const ant = i > 0 ? (g.valores[i - 1]?.[0] ?? 0) : null
      return {
        nombre,
        n,
        var: ant == null ? "—" : `${signo(n - ant)}${miles(Math.abs(n - ant))}`,
        var_pct: ant == null || ant === 0 ? "—" : `${signo(n - ant)}${(Math.abs(n - ant) * 100 / ant).toFixed(1).replace(".", ",")} %`,
      }
    })
    return {
      columnas: [
        { id: "nombre", rotulo: "Semana", tipo: "TEXTO" },
        { id: "n", rotulo: "Matriculados", tipo: "CANTIDAD" },
        { id: "var", rotulo: "Variación", tipo: "TEXTO" },
        { id: "var_pct", rotulo: "Variación %", tipo: "TEXTO" },
      ],
      filas: desc ? filas.reverse() : filas,
      total: null,
    }
  }
  if (t.codigo === "CO_CUPOS_RESERVAS" && t.grafica) {
    const g = t.grafica
    const pct = (ocu: number, tot: number) => (tot > 0 ? Math.round((ocu / tot) * 1000) / 10 : null)
    const ids = g.series.map((s) => s.id)
    const filas = g.categorias.map((nombre, i) => {
      const v = ids.map((_, j) => g.valores[i]?.[j] ?? 0)
      const total = v.reduce((a, b) => a + b, 0)
      return { nombre, ...Object.fromEntries(ids.map((id, j) => [id, v[j]])), total, pct: pct(v[0], total) } as FilaTabla
    })
    const suma = (k: string) => filas.reduce((acc, f) => acc + Number(f[k] ?? 0), 0)
    return {
      columnas: [
        { id: "nombre", rotulo: "Establecimiento", tipo: "TEXTO" },
        ...g.series.map((s) => ({ id: s.id, rotulo: s.nombre, tipo: "CANTIDAD" as const, serie: s.id })),
        { id: "total", rotulo: "Total", tipo: "CANTIDAD" },
        { id: "pct", rotulo: "% ocupados", tipo: "PORCENTAJE" },
      ],
      filas: ordenar(filas, orden, orden === "NOMBRE" ? desc : !desc, (f) => Number(f.pct)),
      total: {
        nombre: "Total entidad",
        ...Object.fromEntries(ids.map((id) => [id, suma(id)])),
        total: suma("total"),
        pct: pct(suma(ids[0]), suma("total")),
      },
    }
  }
  return null
}
