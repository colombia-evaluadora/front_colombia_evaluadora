/**
 * Piezas que comparten los Inicios de los roles de un establecimiento (GES, SSE, ORI, TSO y las variantes de
 * Evaluación del desempeño): las tarjetas que son las mismas del Administrador del establecimiento se toman de
 * `ROL_ADM` para no repetir cifras, y se pasan a solo consulta porque estos roles no editan los umbrales
 * (Guía, Sección 23: «Ver configuración»).
 */
import type { ContextoRow, TarjetaRow } from "@/features/inicio/api/rows"
import { barras, ficha, lista, nivel, pct, tarjeta, verDesglose, verVista } from "@/mocks/db/inicio/helpers"
import { ROL_ADM } from "@/mocks/db/inicio/tarjetas-adm"

/** El engranaje de estos roles abre la configuración del establecimiento en solo consulta. */
export const consultar = (t: TarjetaRow): TarjetaRow =>
  t.engranaje ? { ...t, engranaje: { ...t.engranaje, modo: "CONSULTAR" } } : t

/** Tarjeta del Administrador del establecimiento con el mismo dato, en solo consulta. */
export function deAdm(codigo: string): TarjetaRow {
  const t = [...ROL_ADM.atencion, ...ROL_ADM.indicadores].find((x) => x.codigo === codigo)
  if (!t) throw new Error(`La tarjeta ${codigo} no está en el catálogo del Administrador del establecimiento`)
  return consultar(t)
}

/** Los 9 indicadores de extraedad, inclusión y planes de acompañamiento del establecimiento. */
export const INDICADORES_9: TarjetaRow[] = [
  "GE_RIESGO_EXTRAEDAD",
  "GE_ALERTAS_EXTRAEDAD",
  "GE_ALTERNATIVAS",
  "GE_PLANES_ACOMPANAMIENTO",
  "GE_HISTORIAS_ESCOLARES",
  "GE_PIAR_ELABORADOS",
  "GE_APOYOS_AJUSTES",
  "GE_CONDICION_ORIENTACION",
  "GE_ESTUDIANTES_POR_PROFESIONAL",
].map(deAdm)

/** Los 11: los 9 más el registro de asistencia y las alertas de inasistencia (ADM y SSE). */
export const INDICADORES_11: TarjetaRow[] = [...INDICADORES_9, deAdm("GA_REGISTRO_ASISTENCIA"), deAdm("GA_ALERTAS_INASISTENCIA")]

/** Opciones de filtro del establecimiento (las mismas del ADM). */
export const FILTROS_ESTABLECIMIENTO = ROL_ADM.contexto.filtros

/** Contexto base de un rol del establecimiento: solo cambian nombre, rol, ámbito y filtros. */
export const contexto = (c: Pick<ContextoRow, "nombre" | "rol" | "ambito"> & Partial<ContextoRow>): ContextoRow => ({
  designaciones: [],
  entorno_prueba: false,
  filtros: { establecimiento: null, sede: null, jornada: null, nivel_educativo: null, grado_grupo: null },
  puede_personalizar: true,
  configuracion_inicio: null,
  ...c,
})

/** Eficiencia docente por docente (SSE y ORI): sin nombres de colegas, «Docente A…». */
export const EFICIENCIA_POR_DOCENTE = tarjeta({
  codigo: "GA_EFICIENCIA_POR_DOCENTE",
  titulo: "Eficiencia docente por docente",
  patron: "CIFRA_BARRAS",
  ficha: ficha(
    "Registros de asistencia y evaluaciones hechos a tiempo por cada docente.",
    "Más alto es mejor.",
    "Registrados a tiempo ÷ registros esperados × 100, promedio de los docentes.",
  ),
  ver: verVista("/app/gestion-academica/informes", "Informes y consolidados"),
  ampliar: true,
  engranaje: { tipo: "INDICADOR", modo: "CONSULTAR" },
  cifras: [pct(80.8, "promedio de eficiencia de 4 docentes")],
  grafica: barras(["Docente A", "Docente B", "Docente C", "Docente D"], ["% a tiempo"], [[92], [85], [77], [69]]),
  nivel: nivel("Nivel de eficiencia", "MEDIO", "Alto = mejor cumplimiento oportuno", "MAYOR_MEJOR", 80, 90),
})

/** Convivencia por tipo de situación sobre la Sede (SSE) o las sedes del profesional (ORI); sin nivel en el prototipo. */
export const CONVIVENCIA_TIPO_SEDE = tarjeta({
  codigo: "GE_CONVIVENCIA_TIPO",
  titulo: "Convivencia por tipo de situación",
  patron: "CIFRA_BARRAS",
  ficha: ficha("Estudiantes involucrados en situaciones de convivencia, por tipo.", "Más alto es peor.", "Con situaciones ÷ estudiantes × 100."),
  ver: verDesglose("GE_CONVIVENCIA_TIPO"),
  ampliar: true,
  cifras: [pct(5.4, "con situaciones de convivencia 27 de 500 estudiantes")],
  grafica: barras(["Tipo I", "Tipo II", "Tipo III"], ["Situaciones"], [[17], [8], [2]]),
})

/**
 * Evaluación del desempeño (Guía, Sección 23 «Por función»): Ver ↗ abre Mi evaluación.
 */
export const MI_EVALUACION = tarjeta({
  codigo: "ED_MI_EVALUACION",
  titulo: "Mi evaluación",
  ver: verVista("/app/evaluacion-desempeno/mi-evaluacion", "Mi evaluación"),
  patron: "CIFRA_LISTA",
  cifras: [{ valor: 2, unidad: "CANTIDAD", texto: null, estilo: "GRANDE", mensaje: "pasos pendientes en su evaluación" }],
  lista: lista(3, [
    { texto: "Etapa del ciclo", detalle: "Seguimiento" },
    { texto: "Siguiente fecha", detalle: "30/11/2026", fecha: "2026-11-30" },
    { texto: "Plazo de reposición o apelación", detalle: "Aún no notificada" },
  ]),
})

/** Solo desde que la evaluación está Notificada. El nivel «Destacado» no es un ValorNivel: va como marca. */
export const MI_NIVEL_PUNTAJE = tarjeta({
  codigo: "ED_MI_NIVEL_PUNTAJE",
  titulo: "Mi nivel y mi puntaje",
  ver: verVista("/app/evaluacion-desempeno/mi-evaluacion", "Mi evaluación"),
  patron: "CIFRA_BARRAS",
  ficha: ficha(
    "El puntaje de su evaluación de desempeño notificada, por tipo de competencia.",
    "Más alto es mejor. Solo lo ve usted y su evaluador.",
    "Puntaje ponderado de las competencias funcionales y comportamentales.",
  ),
  ampliar: true,
  marca: "Nivel: Destacado",
  cifras: [{ valor: 88.5, unidad: "CANTIDAD", texto: null, estilo: "GRANDE", mensaje: "puntos de su evaluación notificada, por tipo de competencia" }],
  grafica: barras(["Funcional", "Comportamental"], ["Puntos"], [[92], [85]]),
})
