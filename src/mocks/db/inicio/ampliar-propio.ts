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
  return null
}
