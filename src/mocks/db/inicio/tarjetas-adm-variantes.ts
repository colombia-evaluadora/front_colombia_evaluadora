/**
 * Variantes del Inicio del Administrador del establecimiento (prototipo H.1.ADM.1c, 1g y 1k): mismo rol, con un
 * estado distinto que el selector «Ver como» deja revisar sin tocar los datos.
 */
import type { TarjetaRow } from "@/features/inicio/api/rows"
import { INDICADORES_ADM, ROL_ADM } from "@/mocks/db/inicio/tarjetas-adm"
import type { RolInicioMock } from "@/mocks/db/inicio/tipos"

/** Las valoraciones del rendimiento son Superior, Alto y Básico (aprobatorias) y Bajo (no aprobatoria). */
const APROBATORIAS = 3

/**
 * H.1.ADM.1c: el alcance tiene escalas distintas (p. ej. Preescolar y Media), así que el rendimiento no puede
 * mostrar cada valoración por su nombre: agrupa por Tipo de valoración (Aprobatoria en fríos, No aprobatoria en
 * cálidos) y avisa «Escalas distintas: agrupado por tipo» (Regla 46).
 */
function conEscalasDistintas(t: TarjetaRow): TarjetaRow {
  if (t.codigo !== "GA_RENDIMIENTO_SEDE_JORNADA_NIVEL" || !t.grafica) return t
  const g = t.grafica
  return {
    ...t,
    aviso_escalas: true,
    grafica: {
      ...g,
      series: [
        { id: "s0", nombre: "Aprobatoria", tono: 1, tipo: "APROBATORIA" },
        { id: "s1", nombre: "No aprobatoria", tono: 2, tipo: "NO_APROBATORIA" },
      ],
      valores: g.valores.map((fila) => {
        const valores = fila.map((v) => v ?? 0)
        return [
          valores.slice(0, APROBATORIAS).reduce((a, v) => a + v, 0),
          valores.slice(APROBATORIAS).reduce((a, v) => a + v, 0),
        ]
      }),
    },
  }
}

export const ROL_ADM_ESCALAS: RolInicioMock = {
  ...ROL_ADM,
  clave: "ADM_ESCALAS",
  etiqueta: "Administrador del establecimiento · escalas distintas",
  pantalla: "H.1.ADM.1c",
  indicadores: INDICADORES_ADM.map(conEscalasDistintas),
}

/**
 * H.1.ADM.1g: sin pendientes ni datos. Requiere su atención queda en una sola tarjeta «Todo al día» y cada
 * indicador dice «Aún no hay datos para este período.» (inicio del período, antes de los primeros registros).
 */
const sinDatosDelPeriodo = (t: TarjetaRow): TarjetaRow => ({
  ...t,
  estado: "SIN_DATOS_PERIODO",
  estado_mensaje: "Aún no hay datos para este período.",
  estado_accion: null,
  cifras: t.cifras.map((c) => ({ ...c, valor: null, texto: null, mensaje: null })),
  grafica: null,
  lista: null,
  nivel: null,
  ampliar: false,
  marca: null,
})

export const ROL_ADM_VACIO: RolInicioMock = {
  ...ROL_ADM,
  clave: "ADM_VACIO",
  etiqueta: "Administrador del establecimiento · sin pendientes ni datos",
  pantalla: "H.1.ADM.1g",
  atencion: [],
  indicadores: INDICADORES_ADM.map(sinDatosDelPeriodo),
  nuevas: [],
}

/**
 * H.1.ADM.1k: entorno de prueba. La franja «Entorno de prueba…» va fija arriba, a todo el ancho y con el color de
 * advertencia; las tarjetas son las de siempre.
 */
export const ROL_ADM_PRUEBA: RolInicioMock = {
  ...ROL_ADM,
  clave: "ADM_PRUEBA",
  etiqueta: "Administrador del establecimiento · entorno de prueba",
  pantalla: "H.1.ADM.1k",
  contexto: { ...ROL_ADM.contexto, entorno_prueba: true },
}
