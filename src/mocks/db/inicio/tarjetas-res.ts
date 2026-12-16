/**
 * Catálogo del Responsable de enseñanza (H.1.RES.1) con las cifras del prototipo navegable
 * (control-escolar-doc, corte 04/12/2026), y sus variantes: evaluado (H.1.RES.1b) y con varios Referentes
 * curriculares (H.1.RES.1c). Las series que el prototipo solo dibuja (asistencia por semana, reparto de las
 * ausencias por área) llevan valores verosímiles.
 */
import type { ContextoRow, TarjetaRow } from "@/features/inicio/api/rows"
import { SEMANAS, barras, cant, conValoraciones, ficha, linea, lista, nivel, pct, promedio, tarjeta, verVista } from "@/mocks/db/inicio/helpers"
import type { RolInicioMock } from "@/mocks/db/inicio/tipos"

/** Requiere su atención del Responsable de enseñanza (fijas), en su orden de origen. */
export const ATENCION_RES: TarjetaRow[] = [
  tarjeta({
    codigo: "GA_CLASES_SIN_ASISTENCIA",
    titulo: "Clases de hoy sin asistencia registrada",
    patron: "CIFRA_LISTA",
    ver: verVista("/app/asistencia", "Asistencias", { sin_registro: true }),
    cifras: [cant(2, null)],
    lista: lista(2, [
      { texto: "7°A · Matemáticas", detalle: "07:00" },
      { texto: "8°B · Matemáticas", detalle: "09:30" },
    ]),
  }),
  tarjeta({
    codigo: "GA_BAJO_POR_NIVELAR",
    titulo: "Estudiantes con Bajo o por nivelar en mis áreas",
    patron: "CIFRA_LISTA",
    ver: verVista("/app/planeador/actividades", "Planeador › Actividades", { pestana: "ejecuciones" }),
    ampliar: true,
    cifras: [cant(7, null)],
    lista: lista(7, [
      { texto: "Sara Gil · 8°B · Matemáticas", detalle: "Por nivelar" },
      { texto: "Mateo Díaz · 7°A · Matemáticas", detalle: "Debe nivelar" },
      { texto: "Camila Rojas · 7°B · Matemáticas", detalle: "Debe nivelar" },
      { texto: "Valentina Cruz · 8°B · Matemáticas", detalle: "Bajo" },
      { texto: "Andrés Mora · 8°A · Matemáticas", detalle: "Bajo" },
    ]),
  }),
  tarjeta({
    codigo: "CM_MENSAJES_SIN_LEER",
    titulo: "Mensajes sin leer",
    patron: "CIFRA",
    ver: verVista("/app/comunicaciones/chat", "Chat"),
    cifras: [cant(3, "conversaciones con mensajes sin leer")],
  }),
  tarjeta({
    codigo: "GE_ALERTAS_MIS_GRUPOS",
    titulo: "Estudiantes con alerta en mis grupos",
    patron: "CIFRA_LISTA",
    ver: verVista("/app/gestion-estudiantil/prevencion-retencion", "Prevención y retención"),
    cifras: [cant(4, null)],
    lista: lista(4, [
      { texto: "Mateo Díaz · 7°A", detalle: "Inasistencia" },
      { texto: "Sara Gil · 8°B", detalle: "Bajo rendimiento" },
      { texto: "Camila Rojas · 7°B", detalle: "Inasistencia" },
      { texto: "Andrés Mora · 8°A", detalle: "Convivencia" },
    ]),
  }),
  tarjeta({
    codigo: "GA_ACTIVIDADES_POR_CALIFICAR",
    titulo: "Actividades por calificar",
    patron: "CIFRA",
    ver: verVista("/app/planeador/actividades", "Planeador › Actividades", { pestana: "ejecuciones", estado: "por-calificar" }),
    cifras: [cant(6, "actividades por calificar · la más antigua: Taller 1 · 7°A · hace 9 días")],
  }),
  // «Mi agenda de hoy» no es un pendiente con urgencia: se arma como cifra con lista (patrón 4) con la hora a la derecha.
  tarjeta({
    codigo: "GA_MI_AGENDA_HOY",
    titulo: "Mi agenda de hoy",
    patron: "CIFRA_LISTA",
    ver: verVista("/app/planeador/actividades", "Planeador › Calendario"),
    cifras: [cant(3, null)],
    lista: lista(3, [
      { texto: "7°A · Matemáticas", detalle: "07:00" },
      { texto: "8°B · Matemáticas", detalle: "09:30" },
      { texto: "Reunión de área", detalle: "14:00" },
    ]),
  }),
  // «Cierre del período en N días»: cifra con unidad DIAS; el título lleva el número del prototipo.
  tarjeta({
    codigo: "GA_CIERRE_PERIODO",
    titulo: "Cierre del período en 12 días",
    patron: "CIFRA",
    ver: verVista("/app/planeador/actividades", "Planeador › Actividades", { pestana: "ejecuciones" }),
    cifras: [
      {
        valor: 12,
        unidad: "DIAS",
        texto: null,
        estilo: "GRANDE",
        mensaje: "días hábiles para cerrar el Período de Evaluación 2 · cierra el 28/11/2027",
      },
    ],
  }),
]

const DISTRIBUCION_VALORACIONES = "GA_DISTRIBUCION_VALORACIONES"

/** Indicadores y gráficas del Responsable de enseñanza (quitables), en su orden de origen. */
export const INDICADORES_RES: TarjetaRow[] = [
  tarjeta({
    codigo: "GA_ASISTENCIA_POR_GRUPO",
    titulo: "Asistencia por grupo en las últimas semanas",
    patron: "CIFRA_TENDENCIA",
    ficha: ficha("Asistencias registradas frente a las esperadas en cada uno de sus grupos, por semana.", "Más alto es mejor.", "Asistencias registradas ÷ esperadas × 100, por grupo y semana."),
    ver: verVista("/app/asistencia", "Asistencias"),
    ampliar: true,
    cifras: [pct(94, "asistencia promedio de sus grupos en la semana 6 · 7°A 97 %, 8°B 91 %")],
    grafica: linea(SEMANAS, ["7°A", "8°B"], [
      [95, 90],
      [96, 92],
      [94, 89],
      [97, 93],
      [96, 90],
      [97, 91],
    ]),
  }),
  tarjeta({
    codigo: "GA_ASISTENCIA_POR_AREA",
    titulo: "Asistencia por área que dicto",
    patron: "CIFRA_BARRAS",
    ficha: ficha("Registros de asistencia de sus áreas, por estado.", "Más alto es mejor: más registros con asistencia.", "Registros Asistió ÷ registros de sus áreas × 100."),
    ver: verVista("/app/asistencia", "Asistencias"),
    ampliar: true,
    cifras: [pct(85.7, "con asistencia 1.170 de 1.365 registros de sus áreas")],
    grafica: barras(["Matemáticas 7°A", "Matemáticas 8°B"], ["Asistió", "Llegó tarde", "No asistió", "Justificada"], [
      [610, 30, 35, 18],
      [560, 40, 50, 22],
    ]),
  }),
  tarjeta({
    codigo: "GA_RENDIMIENTO_POR_AREA",
    titulo: "Rendimiento por área que dicto",
    patron: "CIFRA_BARRAS",
    ficha: ficha("Promedio de las valoraciones de sus estudiantes en las áreas que dicta, por grupo.", "Más alto es mejor.", "Promedio de las valoraciones del período, por grupo."),
    ver: verVista("/app/gestion-academica/informes", "Informes y consolidados"),
    ampliar: true,
    cifras: [promedio(3.8, "promedio de las valoraciones de sus grupos")],
    grafica: conValoraciones(barras(["7°A", "7°B", "8°B"], ["Promedio"], [[4.1], [3.8], [3.5]]), ["Alto", "Alto", "Básico"]),
  }),
  tarjeta({
    codigo: DISTRIBUCION_VALORACIONES,
    // Con un solo Referente curricular el título usa su rótulo propio de la [Ejecución] (Guía, ejemplo «por experiencia»).
    titulo: "Distribución de valoraciones por experiencia",
    patron: "CIFRA_BARRAS",
    ficha: ficha("Estudiantes evaluados en cada una de sus actividades, por valoración.", "Más alto es mejor: más con desempeño esperado.", "Con valoración aprobatoria ÷ evaluados × 100."),
    ver: verVista("/app/gestion-academica/informes", "Informes y consolidados"),
    ampliar: true,
    cifras: [pct(88.6, "con desempeño esperado 62 de 70 estudiantes evaluados")],
    grafica: barras(["Taller 1", "Evaluación 1"], ["Superior", "Alto", "Básico", "Bajo"], [
      [6, 12, 14, 3],
      [4, 11, 15, 5],
    ]),
  }),
  tarjeta({
    codigo: "GA_AVANCE_PLANEACION_GRUPO",
    titulo: "Avance de la planeación y la calificación por grupo",
    patron: "CIFRA_BARRAS",
    ficha: ficha("Promedio del avance de la planeación y de la calificación en cada uno de sus grupos.", "Más alto es mejor.", "Promedio de los dos avances, por grupo."),
    ver: verVista("/app/planeador/actividades", "Planeador › Actividades", { pestana: "ejecuciones" }),
    ampliar: true,
    cifras: [pct(69.5, "promedio de avance en planeación y calificación de sus grupos")],
    grafica: barras(["7°A", "8°B"], ["% de avance"], [[78], [61]]),
  }),
  tarjeta({
    codigo: "GA_ENTREGAS_EN_LINEA",
    titulo: "Entregas en línea a tiempo",
    patron: "CIFRA_LINEA",
    ficha: ficha("Entregas en línea de sus actividades hechas dentro del plazo.", "Más alto es mejor.", "Entregas a tiempo ÷ entregas en línea × 100."),
    ver: verVista("/app/planeador/actividades", "Planeador › Actividades", { pestana: "ejecuciones" }),
    cifras: [pct(91, "entregas a tiempo 182 de 200 entregas en línea")],
    nivel: nivel("Nivel de entregas a tiempo", "ALTO", "Alto = más entregas a tiempo", "MAYOR_MEJOR", 70, 85),
  }),
  tarjeta({
    codigo: "GA_MIS_REGISTROS_A_TIEMPO",
    titulo: "Mis registros a tiempo",
    patron: "CIFRA_LINEA",
    ficha: ficha("Sus registros de asistencia y evaluaciones hechos dentro del plazo, sin compararlos con colegas.", "Más alto es mejor.", "Registros a tiempo ÷ registros esperados × 100."),
    ver: verVista("/app/planeador/actividades", "Planeador › Actividades", { pestana: "ejecuciones" }),
    cifras: [pct(88, "registros a tiempo 176 de 200 de asistencia y evaluaciones")],
    nivel: nivel("Nivel de registros a tiempo", "ALTO", "Alto = mejor cumplimiento oportuno", "MAYOR_MEJOR", 70, 85),
  }),
  tarjeta({
    codigo: "GA_AUSENTISMO_CRONICO_MIS_GRUPOS",
    titulo: "Estudiantes con ausentismo crónico en mis grupos",
    patron: "CIFRA_LISTA",
    ficha: ficha("Estudiantes de sus grupos con ausencias por encima del umbral de ausentismo crónico.", "Más alto es peor.", "Porcentaje de ausencias de cada estudiante en sus áreas."),
    ver: verVista("/app/asistencia", "Asistencias"),
    cifras: [cant(3, null)],
    lista: lista(3, [
      { texto: "Sara Gil · 8°B", detalle: "18 %" },
      { texto: "Mateo Díaz · 7°A", detalle: "14 %" },
      { texto: "Camila Rojas · 7°B", detalle: "11 %" },
    ]),
  }),
]

/** Evaluado (Evaluación del desempeño): Mi evaluación va en Requiere su atención. */
export const MI_EVALUACION: TarjetaRow = tarjeta({
  codigo: "ED_MI_EVALUACION",
  titulo: "Mi evaluación",
  ver: verVista("/app/evaluacion-desempeno/mi-evaluacion", "Mi evaluación"),
  patron: "CIFRA_LISTA",
  cifras: [cant(2, "pasos pendientes en su evaluación")],
  lista: lista(3, [
    { texto: "Etapa del ciclo", detalle: "Seguimiento" },
    { texto: "Siguiente fecha", detalle: "30/11/2026", fecha: "2026-11-30" },
    { texto: "Plazo de reposición o apelación", detalle: "Aún no notificada" },
  ]),
})

/** Evaluado con la evaluación Notificada: Mi nivel y mi puntaje, en Indicadores y gráficas. */
export const MI_NIVEL_PUNTAJE: TarjetaRow = tarjeta({
  codigo: "ED_MI_NIVEL_PUNTAJE",
  titulo: "Mi nivel y mi puntaje",
  ver: verVista("/app/evaluacion-desempeno/mi-evaluacion", "Mi evaluación"),
  patron: "CIFRA_BARRAS",
  ficha: ficha("Puntaje de su evaluación de desempeño notificada, por tipo de competencia, y su nivel.", "Más alto es mejor.", "Puntaje ponderado de las competencias funcionales y comportamentales."),
  ampliar: true,
  // El nivel de la evaluación (Destacado) no es Bajo, Medio ni Alto: va en el mensaje.
  cifras: [cant(88.5, "puntos de su evaluación notificada, por tipo de competencia · Nivel: Destacado")],
  grafica: barras(["Funcional", "Comportamental"], ["Puntos"], [[92], [85]]),
})

export const CONTEXTO_RES: ContextoRow = {
  nombre: "Andrés",
  rol: "Responsable de enseñanza",
  designaciones: [],
  ambito: "IE Central",
  entorno_prueba: false,
  filtros: {
    establecimiento: null,
    sede: [{ id: 1, nombre: "Sede Principal" }],
    jornada: [{ id: 1, nombre: "Mañana" }],
    nivel_educativo: null,
    // Mis grupos: los grupos en los que dicta.
    grado_grupo: [
      { id: 71, nombre: "7°A" },
      { id: 72, nombre: "7°B" },
      { id: 81, nombre: "8°A" },
      { id: 82, nombre: "8°B" },
    ],
  },
  puede_personalizar: true,
  configuracion_inicio: null,
}

export const ROL_RES: RolInicioMock = {
  clave: "RES",
  etiqueta: "Responsable de enseñanza",
  pantalla: "H.1.RES.1",
  contexto: CONTEXTO_RES,
  atencion: ATENCION_RES,
  indicadores: INDICADORES_RES,
  nivelDesglose: "ESTABLECIMIENTO",
}

export const ROL_RES_EVALUADO: RolInicioMock = {
  clave: "RES_EVALUADO",
  etiqueta: "Responsable de enseñanza (evaluado)",
  pantalla: "H.1.RES.1b",
  // La cabecera del prototipo no nombra la función de evaluado.
  contexto: CONTEXTO_RES,
  atencion: [...ATENCION_RES, MI_EVALUACION],
  indicadores: [...INDICADORES_RES, MI_NIVEL_PUNTAJE],
  nivelDesglose: "ESTABLECIMIENTO",
}

/** Con varios Referentes curriculares de rótulos distintos, el título usa el nombre común (H.1.RES.1c). */
export const ROL_RES_REFERENTES: RolInicioMock = {
  clave: "RES_REFERENTES",
  etiqueta: "Responsable de enseñanza (varios referentes)",
  pantalla: "H.1.RES.1c",
  contexto: CONTEXTO_RES,
  atencion: ATENCION_RES,
  indicadores: INDICADORES_RES.map((t) =>
    t.codigo === DISTRIBUCION_VALORACIONES ? { ...t, titulo: "Distribución de valoraciones por actividad de aprendizaje" } : t,
  ),
  nivelDesglose: "ESTABLECIMIENTO",
}
