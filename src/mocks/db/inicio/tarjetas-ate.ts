/**
 * Catálogo del Administrador territorial (H.1.ATE.1) con las cifras del prototipo navegable (corte 04/12/2026) y
 * sus variantes: evaluador de rectores y superior jerárquico (H.1.ATE.1e) e indicadores sin datos (H.1.ATE.1f).
 * El Supervisor territorial (tarjetas-ste.ts) reutiliza estas tarjetas en solo consulta. Las series que el prototipo
 * solo dibuja (semanas, meses) y los tramos de barras que no rotula llevan valores verosímiles que cuadran con los
 * totales que sí muestra.
 */
import type { ContextoRow, TarjetaRow } from "@/features/inicio/api/rows"
import { barras, cant, ficha, linea, lista, nivel, pct, SEMANAS, tarjeta, verDesglose, verVista } from "@/mocks/db/inicio/helpers"
import type { RolInicioMock } from "@/mocks/db/inicio/tipos"

/** Los 15 establecimientos de la entidad territorial, en el orden en que los dibuja el prototipo. */
export const ESTABLECIMIENTOS_ENTIDAD = [
  "IE Central",
  "IE Los Pinos",
  "IE San José",
  "IE Norte",
  "IE Sur",
  "IE La Esperanza",
  "IE El Prado",
  "IE Santa Rita",
  "IE Bolívar",
  "IE Simón Rodríguez",
  "IE Las Palmas",
  "IE Camilo Torres",
  "IE Granada",
  "IE Mirador",
  "IE Villa Nueva",
]

const MESES = ["Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre"]
const EDITAR = { tipo: "INDICADOR" as const, modo: "EDITAR" as const }

/** Lectura común de los indicadores territoriales de cumplimiento (H.1.IND.CNF.1 y letras). */
const OPORTUNO = "Alto = mejor cumplimiento oportuno"

/** Los 15 indicadores de matrícula contratada, extraedad, inclusión, planes, registro de asistencia y alertas. */
const INDICADORES_TERRITORIALES: TarjetaRow[] = [
  tarjeta({
    codigo: "CO_CUPO_INGRESO",
    titulo: "Cupo contratado con ingreso confirmado",
    patron: "CIFRA_TENDENCIA",
    ficha: ficha(
      "Estudiantes asignados a la matrícula contratada que ya ingresaron con matrícula Cursando.",
      "Más alto es mejor: más cupos contratados con ingreso confirmado.",
      "Matriculados ÷ asignados vigentes × 100, por semana desde la primera ubicación.",
    ),
    ver: verDesglose("CO_CUPO_INGRESO"),
    ampliar: true,
    cifras: [pct(79.2, "matriculados 412 de 520 asignados")],
    grafica: linea(["Semana 0", ...SEMANAS], ["Ingreso confirmado"], [[12.5], [31.0], [48.3], [60.4], [69.8], [75.6], [79.2]]),
  }),
  tarjeta({
    codigo: "CO_CONCORDANCIA",
    titulo: "Concordancia matrícula contratada",
    patron: "CIFRA_LINEA",
    ficha: ficha(
      "Cupos contratados cuya matrícula en el sistema coincide con la matrícula contratada cargada del SIMAT.",
      "Más alto es mejor.",
      "Concuerdan ÷ cupos contratados con matrícula en el SIMAT × 100.",
    ),
    ver: verDesglose("CO_CONCORDANCIA"),
    engranaje: EDITAR,
    cifras: [pct(94.2, "concuerdan 468 de 497")],
    nivel: nivel("Nivel de concordancia", "ALTO", OPORTUNO, "MAYOR_MEJOR", 80, 90),
  }),
  tarjeta({
    codigo: "CO_CUPOS_VERIFICADOS",
    titulo: "Cupos contratados confirmados verificados",
    patron: "CIFRA_LINEA",
    ficha: ficha(
      "Cupos contratados con ingreso confirmado que ya se verificaron dentro del plazo.",
      "Más alto es mejor.",
      "Verificados ÷ cupos contratados confirmados × 100.",
    ),
    ver: verDesglose("CO_CUPOS_VERIFICADOS"),
    engranaje: EDITAR,
    cifras: [pct(92.1, "verificados 431 de 468 cupos contratados confirmados")],
    nivel: nivel("Nivel de verificación", "ALTO", OPORTUNO, "MAYOR_MEJOR", 80, 90),
  }),
  tarjeta({
    codigo: "CO_MATRICULA_DUPLICADA",
    titulo: "Matrícula duplicada",
    patron: "CIFRA_BARRAS",
    ficha: ficha(
      "Estudiantes de la matrícula contratada que tienen otra matrícula Cursando.",
      "Lo esperado es cero: cada caso es un pendiente por resolver.",
      "Conteo de estudiantes con otra matrícula Cursando, por condición.",
    ),
    ver: verDesglose("CO_MATRICULA_DUPLICADA"),
    ampliar: true,
    cifras: [cant(14, "estudiantes con otra matrícula Cursando · lo esperado es cero")],
    grafica: barras(["Circuito oficial", "Otro oferente", "Duplicado en el SIMAT"], ["Estudiantes"], [[6], [5], [3]]),
  }),
  tarjeta({
    codigo: "GA_REGISTRO_ASISTENCIA",
    titulo: "Cumplimiento del registro de asistencia",
    patron: "CIFRA_LINEA",
    ficha: ficha("Sesiones con la asistencia registrada dentro del plazo.", "Más alto es mejor.", "Registradas a tiempo ÷ sesiones esperadas × 100."),
    ver: verDesglose("GA_REGISTRO_ASISTENCIA"),
    engranaje: EDITAR,
    cifras: [pct(94.5, "registradas a tiempo 2.845 de 3.010 sesiones esperadas", "ANILLO")],
    nivel: nivel("Nivel de registro", "ALTO", OPORTUNO, "MAYOR_MEJOR", 80, 90),
  }),
  tarjeta({
    codigo: "GA_ALERTAS_INASISTENCIA",
    titulo: "Alertas de inasistencia",
    patron: "CIFRA_LINEA",
    ficha: ficha("Alertas de inasistencia emitidas que ya se atendieron.", "Más alto es mejor.", "Atendidas ÷ alertas emitidas × 100."),
    ver: verDesglose("GA_ALERTAS_INASISTENCIA"),
    engranaje: EDITAR,
    cifras: [pct(88.3, "atendidas 212 de 240 alertas de inasistencia emitidas", "ANILLO")],
    nivel: nivel("Nivel de atención", "MEDIO", OPORTUNO, "MAYOR_MEJOR", 80, 90),
  }),
  tarjeta({
    codigo: "GE_RIESGO_EXTRAEDAD",
    titulo: "Riesgo de extraedad intervenido antes de materializarse",
    patron: "CIFRA_LINEA",
    ficha: ficha(
      "Estudiantes con riesgo de extraedad que recibieron un plan antes de que el riesgo se materializara.",
      "Más alto es mejor: más estudiantes intervenidos a tiempo.",
      "Intervenidos (a tiempo o tarde) ÷ estudiantes con riesgo exigible × 100.",
    ),
    ver: verDesglose("GE_RIESGO_EXTRAEDAD"),
    engranaje: EDITAR,
    cifras: [pct(79.9, "intervenidos con plan 131 de 164 estudiantes con riesgo exigible")],
    nivel: nivel("Nivel de intervención", "MEDIO", OPORTUNO),
  }),
  tarjeta({
    codigo: "GE_ALERTAS_EXTRAEDAD",
    titulo: "Alertas de extraedad valoradas con plan de acción",
    patron: "CIFRA_LINEA",
    ficha: ficha("Alertas de extraedad valoradas con plan dentro del plazo.", "Más alto es mejor.", "Valorados con plan ÷ alertas exigibles × 100."),
    ver: verDesglose("GE_ALERTAS_EXTRAEDAD"),
    engranaje: EDITAR,
    cifras: [pct(90.7, "valorados con plan 88 de 97 estudiantes con alerta exigible")],
    nivel: nivel("Nivel de valoración", "ALTO", OPORTUNO),
  }),
  tarjeta({
    codigo: "GE_ALTERNATIVAS",
    titulo: "Alternativas educativas efectivamente iniciadas",
    patron: "CIFRA_LINEA",
    ficha: ficha("Alternativas educativas acordadas que ya iniciaron.", "Más alto es mejor.", "Iniciadas ÷ alternativas exigibles × 100."),
    ver: verDesglose("GE_ALTERNATIVAS"),
    engranaje: EDITAR,
    cifras: [pct(73.9, "iniciaron 34 de 46 estudiantes con alternativa exigible")],
    nivel: nivel("Nivel de inicio", "MEDIO", OPORTUNO),
  }),
  tarjeta({
    codigo: "GE_PLANES_ACOMPANAMIENTO",
    titulo: "Planes de acompañamiento preventivo cumplidos",
    patron: "CIFRA_LINEA",
    ficha: ficha("Planes de acompañamiento terminados que se superaron.", "Más alto es mejor.", "Superados ÷ planes terminados × 100."),
    ver: verDesglose("GE_PLANES_ACOMPANAMIENTO"),
    engranaje: EDITAR,
    cifras: [pct(72.6, "superados 61 de 84 planes terminados")],
    nivel: nivel("Nivel de cumplimiento", "MEDIO", OPORTUNO),
  }),
  tarjeta({
    codigo: "GE_HISTORIAS_ESCOLARES",
    titulo: "Historias escolares completas y actualizadas",
    patron: "CIFRA_LINEA",
    ficha: ficha(
      "Estudiantes con condición especial con historia escolar completa y al día.",
      "Más alto es mejor.",
      "Con historia completa y actualizada ÷ estudiantes con condición especial × 100.",
    ),
    ver: verDesglose("GE_HISTORIAS_ESCOLARES"),
    engranaje: EDITAR,
    cifras: [pct(75.0, "con historia completa y actualizada 96 de 128 estudiantes con condición especial")],
    nivel: nivel("Nivel de historias escolares", "MEDIO", OPORTUNO),
  }),
  tarjeta({
    codigo: "GE_PIAR_ELABORADOS",
    titulo: "PIAR elaborados oportunamente y con componentes aplicables",
    patron: "CIFRA_LINEA",
    ficha: ficha("Estudiantes con PIAR exigible que ya lo tienen elaborado.", "Más alto es mejor.", "Con PIAR (a tiempo o tarde) ÷ PIAR exigibles × 100."),
    ver: verDesglose("GE_PIAR_ELABORADOS"),
    engranaje: EDITAR,
    cifras: [pct(84.9, "con PIAR elaborado 101 de 119 estudiantes con PIAR exigible")],
    nivel: nivel("Nivel de elaboración del PIAR", "MEDIO", OPORTUNO),
  }),
  tarjeta({
    codigo: "GE_APOYOS_AJUSTES",
    titulo: "Apoyos y ajustes razonables revisados con evidencia de resultados",
    patron: "CIFRA_LINEA",
    ficha: ficha("Ciclos de seguimiento con las tres evidencias completas.", "Más alto es mejor.", "Completos ÷ ciclos exigibles × 100."),
    ver: verDesglose("GE_APOYOS_AJUSTES"),
    engranaje: EDITAR,
    cifras: [pct(80.2, "con evidencia completa 210 de 262 ciclos de seguimiento exigibles")],
    nivel: nivel("Nivel de seguimiento de apoyos", "MEDIO", OPORTUNO),
  }),
  tarjeta({
    codigo: "GE_CONDICION_ORIENTACION",
    titulo: "Estudiantes con condición especial con profesional de orientación",
    patron: "CIFRA_BARRAS",
    ficha: ficha(
      "Estudiantes con condición especial que tienen un profesional de orientación a cargo.",
      "Más alto es mejor.",
      "Con profesional a cargo ÷ estudiantes con condición especial × 100.",
    ),
    ver: verDesglose("GE_CONDICION_ORIENTACION"),
    engranaje: EDITAR,
    cifras: [pct(91.4, "con profesional a cargo 117 de 128 estudiantes con condición especial")],
    grafica: barras(["IE San José", "IE Central", "IE Sur"], ["Estudiantes"], [[5], [3], [3]], "BARRAS", "Estudiantes sin profesional a cargo"),
    nivel: nivel("Nivel de cobertura de orientación", "ALTO", OPORTUNO),
  }),
  tarjeta({
    codigo: "GE_ESTUDIANTES_POR_PROFESIONAL",
    titulo: "Estudiantes por profesional de orientación",
    patron: "CIFRA_BARRAS",
    ficha: ficha("Cuántos estudiantes con condición especial tiene a cargo cada profesional.", "Sin juicio: muestra la carga.", "Estudiantes a cargo por profesional."),
    ver: verDesglose("GE_ESTUDIANTES_POR_PROFESIONAL"),
    ampliar: true,
    cifras: [{ valor: null, unidad: "RANGO", texto: "5 a 29", estilo: "GRANDE", mensaje: "117 estudiantes a cargo · 8 profesionales de orientación" }],
    grafica: barras(
      [
        "IE Central · Sede Principal · Mañana",
        "IE San José · Sede Única · Mañana",
        "IE Sur · Sede Sur · Mañana",
        "IE Central · Sede Principal · Tarde",
        "IE San José · Sede Única · Tarde",
      ],
      ["Estudiantes"],
      [[29], [18], [16], [14], [13]],
      "BARRAS",
      "Estudiantes por profesional",
    ),
  }),
]

const ESTABLECIMIENTOS = ESTABLECIMIENTOS_ENTIDAD

/**
 * Cupos frente a reservas: el prototipo rotula ocupados y el total de cada barra, y solo algunos tramos de
 * reservados y disponibles; estos siguen la progresión de los rotulados y suman el total de cada fila.
 */
const CUPOS_RESERVAS = ESTABLECIMIENTOS.map((_, i) => [820 - 40 * i, 140 - 5 * i, 40 + 8 * i])

/**
 * Rendimiento por establecimiento: el prototipo rotula Superior, Alto, Bajo y el total; Básico es lo que falta para
 * el total. Cuadra con «con desempeño esperado 20.700 de 26.070».
 */
const RENDIMIENTO_ATE = ESTABLECIMIENTOS.map((_, i) => [540 - 12 * i, 980 - 30 * i, 210 - 8 * i, 260 + 14 * i])

const DESERCION_ATE = [26, 24, 22, 20, 18, 16, 14, 12, 10, 8, 6, 4, 3, 3, 3]

const GRAFICAS_Y_CIFRAS: TarjetaRow[] = [
  tarjeta({
    codigo: "CO_CUPOS_RESERVAS",
    titulo: "Cupos frente a reservas de la entidad",
    patron: "CIFRA_BARRAS",
    ficha: ficha(
      "Cupos de la entidad ocupados por matrículas, reservados y disponibles, por establecimiento.",
      "Sin juicio: Alto = más cupos ocupados.",
      "Ocupados ÷ cupos de la entidad × 100.",
    ),
    ver: verVista("/app/cobertura/informes-reportes", "Cupos y reservas por establecimiento"),
    ampliar: true,
    // Ocupación de cupos (H.1.IND.CNF.1o; el Supervisor territorial la consulta, 2o).
    engranaje: EDITAR,
    cifras: [pct(72.9, "ocupados 8.100 de 11.115 cupos de la entidad")],
    grafica: barras(ESTABLECIMIENTOS, ["Ocupados", "Reservados", "Disponibles"], CUPOS_RESERVAS),
    nivel: nivel("Nivel de ocupación", "MEDIO", "Alto = más cupos ocupados; no es bueno ni malo", "SIN_JUICIO", 70, 90),
  }),
  tarjeta({
    codigo: "CO_AVANCE_MATRICULA",
    titulo: "Avance de la matrícula",
    patron: "CIFRA_TENDENCIA",
    ficha: ficha("Estudiantes con matrícula Cursando al cierre de cada semana.", "Sin juicio: muestra el avance.", "Conteo de matrículas Cursando por semana."),
    ver: verVista("/app/cobertura/informes-reportes", "Informes y reportes"),
    ampliar: true,
    cifras: [cant(5420, "matriculados al cierre de la semana 6 · 70 más que en la semana 5")],
    grafica: linea(SEMANAS, ["Matriculados"], [[4980], [5110], [5230], [5300], [5350], [5420]], "AREA"),
  }),
  tarjeta({
    codigo: "CO_FUERA_MATRICULA",
    titulo: "Estudiantes fuera de matrícula",
    patron: "CIFRA_BARRAS",
    ficha: ficha("Estudiantes que dejaron de estar Cursando, por motivo.", "Sin juicio.", "Conteo de matrículas que salieron de Cursando."),
    ver: verVista("/app/cobertura/informes-reportes", "Estudiantes fuera de matrícula"),
    ampliar: true,
    cifras: [cant(1850, "estudiantes que dejaron de estar Cursando")],
    grafica: barras(["Retirados", "Trasladados", "Graduados", "Promovidos"], ["Estudiantes"], [[96], [64], [210], [1480]]),
  }),
  tarjeta({
    codigo: "CO_DESERCION",
    titulo: "Deserción escolar",
    patron: "CIFRA_BARRAS",
    ficha: ficha("Estudiantes matriculados que dejaron el establecimiento sin traslado.", "Más alto es peor.", "Con deserción ÷ matriculados × 100."),
    ver: verVista("/app/cobertura/informes-reportes", "Estudiantes fuera de matrícula: deserción"),
    ampliar: true,
    engranaje: EDITAR,
    cifras: [pct(3.4, "con deserción 189 de 5.560 estudiantes matriculados")],
    grafica: barras(ESTABLECIMIENTOS, ["Estudiantes con deserción"], DESERCION_ATE.map((v) => [v])),
    nivel: nivel("Nivel de deserción", "MEDIO", "Alto = más deserción", "MAYOR_PEOR", 2, 5),
  }),
  tarjeta({
    codigo: "GA_AUSENTISMO_SESIONES",
    titulo: "Ausentismo (en sesiones)",
    patron: "CIFRA_TENDENCIA",
    ficha: ficha("Sesiones con inasistencia frente a las sesiones de la semana.", "Más alto es peor.", "Sesiones con inasistencia ÷ sesiones × 100."),
    ver: verVista("/app/asistencia", "Asistencias"),
    ampliar: true,
    cifras: [pct(7.2, "con inasistencia 1.440 de 20.000 sesiones de la semana 6")],
    grafica: linea(SEMANAS, ["Ausentismo"], [[6.8], [7.5], [6.9], [7.8], [7.0], [7.2]]),
  }),
  tarjeta({
    codigo: "GA_AUSENTISMO_CRONICO",
    titulo: "Ausentismo crónico",
    patron: "CIFRA_LINEA",
    ficha: ficha("Estudiantes con ausencias por encima del umbral de ausentismo crónico.", "Más alto es peor.", "Con ausentismo crónico ÷ estudiantes × 100."),
    ver: verVista("/app/asistencia", "Asistencias"),
    cifras: [pct(4.8, "con ausentismo crónico 96 de 2.000 estudiantes")],
  }),
  tarjeta({
    codigo: "GA_EFICIENCIA_DOCENTE",
    titulo: "Eficiencia docente por establecimiento",
    patron: "CIFRA_LINEA",
    ficha: ficha("Registros de asistencia y evaluaciones hechos a tiempo.", "Más alto es mejor.", "Registrados a tiempo ÷ registros esperados × 100."),
    ver: verDesglose("GA_EFICIENCIA_DOCENTE"),
    engranaje: EDITAR,
    cifras: [pct(82.0, "registrados a tiempo 15.990 de 19.500 registros esperados")],
    nivel: nivel("Nivel de eficiencia", "MEDIO", OPORTUNO, "MAYOR_MEJOR", 80, 90),
  }),
  tarjeta({
    codigo: "GA_RENDIMIENTO_ESTABLECIMIENTO",
    titulo: "Rendimiento académico por nivel de desempeño, por establecimiento",
    patron: "CIFRA_BARRAS",
    ficha: ficha(
      "Estudiantes evaluados por valoración del período, por establecimiento.",
      "Más alto es mejor: más con desempeño esperado.",
      "Con valoración aprobatoria ÷ evaluados × 100.",
    ),
    ver: verVista("/app/gestion-academica/informes", "Informes y consolidados"),
    ampliar: true,
    engranaje: EDITAR,
    cifras: [pct(79.4, "con desempeño esperado 20.700 de 26.070 estudiantes evaluados")],
    grafica: barras(ESTABLECIMIENTOS, ["Superior", "Alto", "Básico", "Bajo"], RENDIMIENTO_ATE),
    nivel: nivel("Nivel de rendimiento", "MEDIO", "Alto = mejor rendimiento", "MAYOR_MEJOR", 70, 85),
  }),
  tarjeta({
    codigo: "GE_ALERTAS_POR_SENAL",
    titulo: "Alertas abiertas por señal",
    patron: "CIFRA_BARRAS",
    ficha: ficha("Alertas abiertas de prevención y retención, por señal.", "Sin juicio.", "Conteo de alertas abiertas, sin salud mental."),
    ver: verVista("/app/gestion-estudiantil/prevencion-retencion", "Prevención y retención"),
    ampliar: true,
    cifras: [cant(481, "alertas abiertas, sin las señales de salud mental")],
    grafica: barras(["Inasistencia", "Bajo rendimiento", "Convivencia", "Cambio de contexto"], ["Alertas"], [[212], [148], [87], [34]]),
  }),
  tarjeta({
    codigo: "GE_EVOLUCION_ALERTAS",
    titulo: "Evolución de las alertas por mes",
    patron: "CIFRA_TENDENCIA",
    ficha: ficha("Alertas nuevas de prevención y retención, por mes.", "Más alto es peor.", "Conteo de alertas nuevas por mes."),
    ver: verVista("/app/gestion-estudiantil/prevencion-retencion", "Prevención y retención"),
    ampliar: true,
    cifras: [cant(160, "alertas nuevas en octubre · 12 menos que en septiembre")],
    grafica: linea(MESES, ["Alertas nuevas"], [[150], [158], [145], [165], [172], [160]], "AREA"),
  }),
  tarjeta({
    codigo: "GE_CONVIVENCIA_TIPO",
    titulo: "Convivencia por tipo de situación",
    patron: "CIFRA_BARRAS",
    ficha: ficha(
      "Estudiantes involucrados en situaciones de convivencia, por tipo (cifras agregadas, sin casos ni nombres).",
      "Más alto es peor.",
      "Con situaciones ÷ estudiantes × 100.",
    ),
    ver: verDesglose("GE_CONVIVENCIA_TIPO"),
    ampliar: true,
    cifras: [pct(6.1, "con situaciones de convivencia 412 de 6.800 estudiantes")],
    grafica: barras(["Tipo I", "Tipo II", "Tipo III"], ["Situaciones"], [[340], [58], [14]]),
  }),
  tarjeta({
    codigo: "GE_CONVIVENCIA_TIEMPO",
    titulo: "Convivencia en el tiempo",
    patron: "CIFRA_TENDENCIA",
    ficha: ficha("Situaciones de convivencia registradas por semana.", "Más alto es peor.", "Conteo de situaciones por semana."),
    ver: verVista("/app/gestion-estudiantil/convivencia", "Convivencia › Convivencia en el tiempo", { tab: "tiempo" }),
    ampliar: true,
    cifras: [cant(21, "situaciones de convivencia en la semana 6")],
    grafica: barras(SEMANAS, ["Tipo I", "Tipo II", "Tipo III"], [
      [10, 3, 1],
      [13, 4, 1],
      [9, 2, 1],
      [11, 4, 1],
      [14, 4, 1],
      [15, 5, 1],
    ]),
  }),
  tarjeta({
    codigo: "AS_BITACORA_ESTABLECIMIENTOS",
    titulo: "Actividad de la Bitácora por módulo de sus establecimientos",
    patron: "CIFRA_TENDENCIA",
    ficha: ficha("Eventos de la Bitácora de sus establecimientos, por módulo y mes.", "Sin juicio.", "Conteo de eventos."),
    ver: verVista("/app/registro-de-actividad/bitacora", "Bitácora"),
    ampliar: true,
    cifras: [cant(2600, "eventos de la Bitácora en octubre · Cobertura 1.450, Gestión académica 1.150")],
    grafica: linea(MESES, ["Cobertura", "Gestión académica"], [
      [1240, 980],
      [1310, 1020],
      [1280, 1060],
      [1390, 1090],
      [1420, 1120],
      [1450, 1150],
    ]),
  }),
  tarjeta({
    codigo: "ED_AVANCE_EVALUACION",
    titulo: "Avance de la evaluación de desempeño",
    patron: "CIFRA_BARRAS",
    ficha: ficha(
      "Evaluaciones del ciclo que ya tienen resultado en firme; sin resultados ni nombres.",
      "Más alto es mejor.",
      "En firme ÷ evaluaciones del ciclo × 100.",
    ),
    ver: verDesglose("ED_AVANCE_EVALUACION"),
    ampliar: true,
    cifras: [pct(75.7, "con evaluación en firme 259 de 342 evaluaciones del ciclo 2026")],
    grafica: barras(
      ["IE Norte", "IE Sur", "IE San José", "IE Los Almendros", "IE Central"],
      ["% en firme"],
      [[42], [55], [61], [68], [74]],
      "BARRAS",
      "Establecimientos con menor avance",
    ),
  }),
  tarjeta({
    codigo: "ED_AVANCE_RECTORES",
    titulo: "Avance de la evaluación de desempeño de rectores",
    patron: "CIFRA_BARRAS",
    ficha: ficha(
      "Evaluaciones del ciclo de rectores de la entidad que ya tienen resultado en firme; sin resultados ni nombres.",
      "Más alto es mejor.",
      "En firme ÷ evaluaciones del ciclo de rectores × 100.",
    ),
    ver: verDesglose("ED_AVANCE_RECTORES"),
    ampliar: true,
    cifras: [pct(62.5, "con evaluación en firme 5 de 8 evaluaciones del ciclo de rectores 2026")],
    grafica: barras(
      ["En seguimiento", "Valorada", "Notificada", "En recurso", "En firme"],
      ["Evaluaciones"],
      [[1], [1], [1], [0], [5]],
      "BARRAS",
      "Evaluaciones por estado",
    ),
  }),
]

/** Orden de origen del catálogo (Personalizar › Restablecer): el del prototipo H.1.ATE.1. */
export const INDICADORES_ATE: TarjetaRow[] = [...INDICADORES_TERRITORIALES, ...GRAFICAS_Y_CIFRAS]

/** Las dos tarjetas de demanda: también son de Requiere su atención del Supervisor territorial. */
export const DEMANDA_ATE: TarjetaRow[] = [
  tarjeta({
    codigo: "CO_DEMANDA_NO_ATENDIDA",
    titulo: "Demanda no atendida",
    patron: "CIFRA_BARRAS",
    ver: verVista("/app/cobertura/inscritos", "Entidad territorial › Redistribución", { tab: "territorial", terr: "redistribucion" }),
    ampliar: true,
    engranaje: { tipo: "COMPARACION", modo: "EDITAR" },
    cifras: [cant(128, "estudiantes que están en redistribución o sin cupo")],
    variacion: {
      valor: -12,
      porcentaje: null,
      mostrar_como: "CANTIDAD",
      lectura: "MAYOR_PEOR",
      base: "PA_ANTERIOR",
      texto: "12 menos que en el período académico anterior",
    },
    grafica: barras(["Transición", "1° a 5°", "6° a 9°", "10° y 11°"], ["Estudiantes"], [[18], [46], [38], [26]]),
  }),
  tarjeta({
    codigo: "CO_ESTABLECIMIENTOS_DEMANDA",
    titulo: "Establecimientos con demanda no atendida",
    patron: "CIFRA_LISTA",
    ver: verVista("/app/cobertura/informes-reportes", "Informes y reportes"),
    ampliar: true,
    cifras: [cant(9, null)],
    lista: lista(9, [
      { texto: "IE Central", detalle: "54 estudiantes" },
      { texto: "IE Los Pinos", detalle: "49 estudiantes" },
      { texto: "IE San José", detalle: "44 estudiantes" },
      { texto: "IE Norte", detalle: "39 estudiantes" },
      { texto: "IE Sur", detalle: "34 estudiantes" },
    ]),
  }),
]

export const ATENCION_ATE: TarjetaRow[] = [
  tarjeta({
    codigo: "CO_PROYECCIONES_CUPO",
    titulo: "Proyecciones de cupo por aprobar",
    patron: "CIFRA_LISTA",
    ver: verVista("/app/cobertura/inscritos", "Entidad territorial › Proyección", { tab: "territorial", terr: "proyeccion" }),
    ampliar: true,
    cifras: [cant(9, null)],
    lista: lista(9, [
      { texto: "IE Central", detalle: "Vence en 2 días", fecha: "2026-12-06" },
      { texto: "IE Los Pinos", detalle: "Vence en 4 días", fecha: "2026-12-08" },
      { texto: "IE San José", detalle: "Vence en 6 días", fecha: "2026-12-10" },
      { texto: "IE Norte", detalle: "Vence en 8 días", fecha: "2026-12-12" },
      { texto: "IE Sur", detalle: "Vence en 10 días", fecha: "2026-12-14" },
    ]),
  }),
  tarjeta({
    codigo: "CO_SOLICITUDES_RETIRO",
    titulo: "Solicitudes de retiro por decidir",
    patron: "CIFRA_LISTA",
    ver: verVista("/app/cobertura/inscritos", "Entidad territorial › Solicitudes de retiro", { tab: "territorial", terr: "solicitudes-retiro" }),
    ampliar: true,
    cifras: [cant(8, null)],
    lista: lista(8, [
      { texto: "Solicitud IE Los Pinos", detalle: "Hace 8 días", fecha: "2026-11-26" },
      { texto: "Solicitud IE San José", detalle: "Hace 7 días", fecha: "2026-11-27" },
      { texto: "Solicitud IE Norte", detalle: "Hace 6 días", fecha: "2026-11-28" },
      { texto: "Solicitud IE Sur", detalle: "Hace 5 días", fecha: "2026-11-29" },
      { texto: "Solicitud IE La Esperanza", detalle: "Hace 4 días", fecha: "2026-11-30" },
    ]),
  }),
  ...DEMANDA_ATE,
  tarjeta({
    codigo: "ED_CICLOS_RECTORES",
    titulo: "Ciclos de rectores y recursos que le corresponden",
    ver: verVista("/app/evaluacion-desempeno/ciclos", "Ciclos"),
    patron: "CIFRA_LISTA",
    cifras: [cant(2, null)],
    lista: lista(2, [
      { texto: "Ciclo de rectores 2026 · evaluaciones en seguimiento", detalle: "Vence 30/11", fecha: "2026-11-30" },
      { texto: "Apelación · IE Norte", detalle: "Vence 18/11", fecha: "2026-11-18" },
    ]),
  }),
]

/** Las del Evaluador de rectores y superior jerárquico (H.1.ATE.1e), al final de Requiere su atención. */
const ATENCION_EVALUADOR: TarjetaRow[] = [
  tarjeta({
    codigo: "ED_EVALUACIONES_RECTORES_ASIGNADOS",
    titulo: "Evaluaciones de los rectores asignados",
    ver: verVista("/app/evaluacion-desempeno/evaluaciones", "Evaluaciones"),
    patron: "CIFRA_LISTA",
    cifras: [cant(5, "Valoradas 2 de 5")],
    lista: lista(5, [
      { texto: "IE Norte", detalle: "Planeación" },
      { texto: "IE Sur", detalle: "Seguimiento" },
      { texto: "IE San José", detalle: "Seguimiento" },
      { texto: "IE Los Pinos", detalle: "Valorada" },
      { texto: "IE Central", detalle: "Valorada" },
    ]),
  }),
  tarjeta({
    codigo: "ED_APELACIONES_POR_RESOLVER",
    titulo: "Apelaciones, impedimentos y recusaciones por resolver",
    ver: verVista("/app/evaluacion-desempeno/recursos-solicitudes", "Recursos y solicitudes"),
    patron: "CIFRA",
    cifras: [cant(2, "apelaciones, impedimentos y recusaciones por resolver · plazo más próximo: 18/11")],
  }),
]

/**
 * Estados vacíos de los indicadores (H.1.ATE.1f y H.1.STE.1b): Concordancia sin la matrícula del SIMAT, Cupos
 * verificados sin casos, Matrícula duplicada en 0 y todos los estudiantes con profesional de orientación. El botón
 * de carga solo lo lleva quien carga la matrícula (el Administrador territorial).
 */
export function indicadoresSinDatos(indicadores: TarjetaRow[], conCarga: boolean): TarjetaRow[] {
  const cambios: Record<string, Partial<TarjetaRow>> = {
    CO_CONCORDANCIA: {
      estado: "FALTA_INSUMO",
      estado_mensaje: "Falta cargar la matrícula contratada del SIMAT",
      estado_accion: conCarga ? { texto: "Cargar matrícula del SIMAT", ruta: "/app/cobertura/matricula/importaciones/simat" } : null,
      cifras: [{ valor: null, unidad: "PORCENTAJE", texto: null, estilo: "GRANDE", mensaje: "Sin carga no se mide la concordancia" }],
      nivel: null,
    },
    CO_CUPOS_VERIFICADOS: {
      estado: "SIN_CASOS",
      estado_mensaje: "Sin casos para medir",
      cifras: [{ valor: null, unidad: "PORCENTAJE", texto: null, estilo: "GRANDE", mensaje: "Ningún estudiante con plazo vencido" }],
      nivel: null,
    },
    CO_MATRICULA_DUPLICADA: {
      cifras: [cant(0, "estudiantes con otra matrícula Cursando · lo esperado es cero")],
      grafica: null,
    },
    GE_CONDICION_ORIENTACION: {
      cifras: [pct(100, "con profesional a cargo 128 de 128 estudiantes con condición especial")],
      grafica: null,
      marca: "Todos los estudiantes tienen profesional a cargo",
    },
  }
  return indicadores.map((t) => (cambios[t.codigo] ? { ...t, ...cambios[t.codigo] } : t))
}

const NIVELES_EDUCATIVOS = [
  { id: 1, nombre: "Preescolar" },
  { id: 2, nombre: "Básica primaria" },
  { id: 3, nombre: "Básica secundaria" },
  { id: 4, nombre: "Media" },
]

const CONTEXTO_ATE: ContextoRow = {
  nombre: "Elena",
  rol: "Administrador territorial",
  designaciones: [],
  ambito: "Secretaría de Educación",
  entorno_prueba: false,
  filtros: {
    establecimiento: ESTABLECIMIENTOS.map((nombre, i) => ({ id: i + 1, nombre })),
    sede: null,
    jornada: null,
    nivel_educativo: NIVELES_EDUCATIVOS,
    grado_grupo: null,
  },
  puede_personalizar: true,
  configuracion_inicio: { indicadores_apagados: "EDITAR", corte: "EDITAR" },
}

export const ROL_ATE: RolInicioMock = {
  clave: "ATE",
  etiqueta: "Administrador territorial",
  pantalla: "H.1.ATE.1",
  contexto: CONTEXTO_ATE,
  atencion: ATENCION_ATE,
  indicadores: INDICADORES_ATE,
  // «Convivencia por tipo de situación» llega como tarjeta nueva sin activar (Disponibles › Nueva, H.1.ATE.1b).
  nuevas: ["GE_CONVIVENCIA_TIPO"],
  editaPlazos: true,
  nivelDesglose: "TERRITORIAL",
}

export const ROL_ATE_EVALUADOR: RolInicioMock = {
  ...ROL_ATE,
  clave: "ATE_EVALUADOR",
  etiqueta: "Administrador territorial · evaluador de rectores",
  pantalla: "H.1.ATE.1e",
  atencion: [...ATENCION_ATE, ...ATENCION_EVALUADOR],
}

export const ROL_ATE_SIN_DATOS: RolInicioMock = {
  ...ROL_ATE,
  clave: "ATE_SIN_DATOS",
  etiqueta: "Administrador territorial · indicadores sin datos",
  pantalla: "H.1.ATE.1f",
  indicadores: indicadoresSinDatos(INDICADORES_ATE, true),
}
