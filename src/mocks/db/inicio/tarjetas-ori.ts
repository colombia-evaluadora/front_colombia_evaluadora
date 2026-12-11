/**
 * Catálogo del Profesional de orientación (H.1.ORI.1) con las cifras del prototipo navegable (corte 04/12/2026),
 * sobre los grupos de sus sedes. De BAP y salud mental ve solo conteos (Regla 1). La serie de alertas por mes solo
 * rotula octubre (160) y la diferencia con septiembre (172): los meses anteriores son verosímiles.
 * Variante evaluado (H.1.ORI.1b).
 */
import type { TarjetaRow } from "@/features/inicio/api/rows"
import { barras, cant, ficha, linea, lista, pct, tarjeta, verVista } from "@/mocks/db/inicio/helpers"
import {
  CONVIVENCIA_TIPO_SEDE,
  contexto,
  deAdm,
  EFICIENCIA_POR_DOCENTE,
  FILTROS_ESTABLECIMIENTO,
  INDICADORES_9,
  MI_EVALUACION,
  MI_NIVEL_PUNTAJE,
} from "@/mocks/db/inicio/comunes-establecimiento"
import type { RolInicioMock } from "@/mocks/db/inicio/tipos"

const INCLUSION = "/app/gestion-estudiantil/inclusion-orientacion"
const MESES = ["Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre"]

const ATENCION_ORI: TarjetaRow[] = [
  tarjeta({
    codigo: "GE_REMISIONES_POR_ATENDER",
    titulo: "Remisiones y acompañamientos por atender",
    patron: "CIFRA_LISTA",
    ver: verVista(INCLUSION, "Inclusión y orientación", { estado: "POR_ATENDER" }),
    ampliar: true,
    cifras: [cant(9, null)],
    lista: lista(9, [
      { texto: "Remisión a EPS · Luis Pérez", detalle: "Vence mañana", fecha: "2026-12-05" },
      { texto: "Acompañamiento · Sara Gil", detalle: "Vence en 3 días", fecha: "2026-12-07" },
      { texto: "Remisión a EPS · Mateo Díaz", detalle: "Vence en 4 días", fecha: "2026-12-08" },
      { texto: "Acompañamiento · Camila Rojas", detalle: "Vence en 5 días", fecha: "2026-12-09" },
      { texto: "Remisión a psicología · Andrés Mora", detalle: "Vence en 6 días", fecha: "2026-12-10" },
    ]),
  }),
  tarjeta({
    codigo: "GE_PIAR_POR_REVISAR",
    titulo: "PIAR por revisar o renovar",
    patron: "CIFRA_LISTA",
    ver: verVista(INCLUSION, "Inclusión y orientación", { piar: "POR_REVISAR" }),
    ampliar: true,
    cifras: [cant(6, null)],
    lista: lista(6, [
      { texto: "PIAR · Ana Ruiz", detalle: "Renovar 30/11", fecha: "2026-11-30" },
      { texto: "PIAR · Tomás Ruiz", detalle: "Revisar 15/12", fecha: "2026-12-15" },
      { texto: "PIAR · Sara Gil", detalle: "Revisar 18/12", fecha: "2026-12-18" },
      { texto: "PIAR · Mateo Díaz", detalle: "Renovar 20/12", fecha: "2026-12-20" },
      { texto: "PIAR · Camila Rojas", detalle: "Revisar 12/01", fecha: "2027-01-12" },
    ]),
  }),
]

const GRUPOS = ["6°A", "6°B", "7°A"]

const INDICADORES_ORI: TarjetaRow[] = [
  tarjeta({
    codigo: "GA_RENDIMIENTO_GRUPOS_SEDES",
    titulo: "Rendimiento académico de los grupos de sus sedes",
    patron: "CIFRA_BARRAS",
    ficha: ficha("Estudiantes evaluados de los grupos de sus sedes, por valoración del período.", "Más alto es mejor: más con desempeño esperado.", "Con valoración aprobatoria ÷ evaluados × 100."),
    ver: verVista("/app/gestion-academica/informes", "Informes y consolidados"),
    ampliar: true,
    cifras: [pct(90.9, "con desempeño esperado 100 de 110 estudiantes evaluados")],
    grafica: barras(GRUPOS, ["Superior", "Alto", "Básico", "Bajo"], [
      [8, 12, 14, 3],
      [5, 10, 17, 5],
      [9, 14, 11, 2],
    ]),
  }),
  tarjeta({
    codigo: "GA_ASISTENCIA_GRUPOS_SEDES",
    titulo: "Asistencia de los grupos de sus sedes por día",
    patron: "CIFRA_MAPA_CALOR",
    ficha: ficha("Asistencia de cada grupo de sus sedes en los días de la semana.", "Más alto es mejor.", "Asistencias registradas ÷ esperadas × 100."),
    ver: verVista("/app/asistencia", "Asistencias"),
    ampliar: true,
    cifras: [pct(93.6, "asistencia promedio de los grupos de sus sedes en la semana")],
    grafica: {
      tipo: "MAPA_CALOR",
      titulo: null,
      series: [{ id: "pct", nombre: "% de asistencia", tono: 1 }],
      categorias: GRUPOS,
      columnas: ["Lun", "Mar", "Mié", "Jue", "Vie"],
      valores: [
        [94, 95, 93, 96, 92],
        [91, 93, 90, 92, 89],
        [96, 95, 97, 96, 95],
      ],
      escala_mapa: "ASISTENCIA",
    },
  }),
  deAdm("GA_AUSENTISMO_CRONICO"),
  EFICIENCIA_POR_DOCENTE,
  tarjeta({
    codigo: "GE_SEGUIMIENTO_NIVEL_RIESGO",
    titulo: "Estudiantes en seguimiento por nivel de riesgo",
    patron: "CIFRA_BARRAS",
    ficha: ficha("Estudiantes en seguimiento de prevención en sus sedes, por nivel de riesgo.", "Sin juicio.", "Conteo de estudiantes en seguimiento por nivel de riesgo."),
    ver: verVista("/app/gestion-estudiantil/prevencion-retencion", "Prevención y retención"),
    ampliar: true,
    cifras: [cant(105, "estudiantes en seguimiento en sus sedes · 17 en riesgo alto")],
    grafica: barras(["Sede Principal", "Sede Norte"], ["Alto", "Medio", "Bajo"], [
      [12, 21, 34],
      [5, 14, 19],
    ]),
  }),
  tarjeta({
    codigo: "GE_CASOS_ORIENTACION_ESTADO",
    titulo: "Casos de orientación por estado",
    patron: "CIFRA_BARRAS",
    ficha: ficha("Casos de orientación del período, por estado.", "Sin juicio.", "Conteo de casos por estado."),
    ver: verVista(INCLUSION, "Inclusión y orientación"),
    ampliar: true,
    cifras: [cant(67, "casos de orientación del período")],
    grafica: barras(["Abiertos", "En seguimiento", "Cerrados"], ["Casos"], [[14], [22], [31]]),
  }),
  tarjeta({
    codigo: "GE_REINTEGRACION_ACCION_VENCIDA",
    titulo: "Casos de la ruta de reintegración con acción vencida",
    patron: "CIFRA_BARRAS",
    ficha: ficha("Casos abiertos de la Ruta de Reintegración con una acción vencida, por etapa.", "Más alto es peor.", "Conteo de casos con acción vencida."),
    ver: verVista("/app/gestion-estudiantil/reintegracion", "Ruta de Reintegración", { accion: "VENCIDA" }),
    ampliar: true,
    cifras: [cant(4, "casos de la Ruta de Reintegración con acción vencida")],
    grafica: barras(["Contacto", "Caracterización", "Plan de reintegración", "Seguimiento"], ["Casos"], [[1], [1], [0], [2]], "BARRAS", "Casos por etapa"),
  }),
  deAdm("GE_MAPEO_BAP"),
  deAdm("GE_SALUD_MENTAL"),
  tarjeta({
    codigo: "GE_EVOLUCION_ALERTAS",
    titulo: "Evolución de las alertas por mes",
    patron: "CIFRA_TENDENCIA",
    ficha: ficha("Alertas nuevas de prevención y retención por mes, sin las de salud mental.", "Más alto es peor.", "Conteo de alertas nuevas por mes."),
    ver: verVista("/app/gestion-estudiantil/prevencion-retencion", "Prevención y retención"),
    ampliar: true,
    cifras: [cant(160, "alertas nuevas en octubre · 12 menos que en septiembre")],
    grafica: linea(MESES, ["Alertas nuevas"], [[138], [151], [129], [165], [172], [160]]),
  }),
  CONVIVENCIA_TIPO_SEDE,
  deAdm("GE_CONVIVENCIA_TIEMPO"),
]

const CONTEXTO_ORI = contexto({
  nombre: "Laura",
  rol: "Profesional de orientación",
  ambito: "IE Central",
  filtros: { ...FILTROS_ESTABLECIMIENTO, grado_grupo: null },
})

export const ROL_ORI: RolInicioMock = {
  clave: "ORI",
  etiqueta: "Profesional de orientación",
  pantalla: "H.1.ORI.1",
  contexto: CONTEXTO_ORI,
  atencion: ATENCION_ORI,
  indicadores: [...INDICADORES_9, ...INDICADORES_ORI],
  nivelDesglose: "ESTABLECIMIENTO",
}

/** Evaluado: Mi evaluación y, ya notificada, Mi nivel y mi puntaje. */
export const ROL_ORI_EVALUADO: RolInicioMock = {
  ...ROL_ORI,
  clave: "ORI_EVALUADO",
  etiqueta: "Profesional de orientación · evaluado",
  pantalla: "H.1.ORI.1b",
  contexto: { ...CONTEXTO_ORI, designaciones: ["evaluado"] },
  atencion: [...ATENCION_ORI, MI_EVALUACION],
  indicadores: [...ROL_ORI.indicadores, MI_NIVEL_PUNTAJE],
}
