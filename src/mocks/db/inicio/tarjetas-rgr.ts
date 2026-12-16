/**
 * Catálogo del Responsable de enseñanza designado Responsable de grupo (H.1.RGR.1), con las cifras del prototipo
 * navegable (control-escolar-doc, corte 04/12/2026), y su variante evaluado (H.1.RGR.1c). Es la unión de las
 * tarjetas del Responsable de enseñanza y las del grupo, sin duplicar (Entregas en línea a tiempo sale una vez);
 * cada tarjeta del grupo lleva la línea «Grupo 7°A». La serie de Convivencia en el tiempo es verosímil.
 */
import type { ContextoRow, TarjetaRow } from "@/features/inicio/api/rows"
import { SEMANAS, barras, cant, conValoraciones, ficha, lista, nivel, pct, promedio, tarjeta, verVista } from "@/mocks/db/inicio/helpers"
import { ATENCION_RES, CONTEXTO_RES, INDICADORES_RES, MI_EVALUACION, MI_NIVEL_PUNTAJE } from "@/mocks/db/inicio/tarjetas-res"
import type { RolInicioMock } from "@/mocks/db/inicio/tipos"

const GRUPO = "Grupo 7°A"

/** Requiere su atención propia de la designación Responsable de grupo (fijas). */
const ATENCION_GRUPO: TarjetaRow[] = [
  tarjeta({
    codigo: "GA_AUSENCIAS_POR_JUSTIFICAR",
    titulo: "Ausencias por justificar",
    patron: "CIFRA_LISTA",
    ver: verVista("/app/asistencia/revisar", "Revisar ausencias", { grupo: "7°A" }),
    ampliar: true,
    linea_grupo: GRUPO,
    cifras: [cant(7, null)],
    lista: lista(7, [
      { texto: "Mateo Díaz · aviso por revisar", detalle: "12/11", fecha: "2026-11-12" },
      { texto: "Sara Gil", detalle: "11/11", fecha: "2026-11-11" },
      { texto: "Camila Rojas", detalle: "11/11", fecha: "2026-11-11" },
      { texto: "Andrés Mora", detalle: "10/11", fecha: "2026-11-10" },
      { texto: "Valentina Cruz", detalle: "10/11", fecha: "2026-11-10" },
    ]),
  }),
  tarjeta({
    codigo: "GE_ALERTAS_GRUPO",
    titulo: "Alertas del grupo",
    patron: "CIFRA_LISTA",
    ver: verVista("/app/gestion-estudiantil/prevencion-retencion", "Prevención y retención", { grupo: "7°A" }),
    linea_grupo: GRUPO,
    cifras: [cant(3, null)],
    lista: lista(3, [
      { texto: "Mateo Díaz", detalle: "Inasistencia" },
      { texto: "Sara Gil", detalle: "Bajo rendimiento" },
      { texto: "Camila Rojas", detalle: "Inasistencia" },
    ]),
  }),
  tarjeta({
    codigo: "GE_OBSERVACION_PERIODO",
    titulo: "Observación del período por registrar",
    patron: "CIFRA_LINEA",
    ficha: ficha("Estudiantes del grupo que ya tienen la observación del período registrada.", "Más alto es mejor.", "Con observación del período ÷ estudiantes del grupo × 100."),
    ver: verVista("/app/gestion-academica/informes", "Informes y consolidados", { grupo: "7°A" }),
    linea_grupo: GRUPO,
    cifras: [pct(67.9, "con observación del período 19 de 28 estudiantes del grupo", "ANILLO")],
  }),
]

/** Indicadores y gráficas propios del grupo (quitables), en su orden de origen. */
const INDICADORES_GRUPO: TarjetaRow[] = [
  tarjeta({
    codigo: "GA_ASISTENCIA_GRUPO_DIA",
    titulo: "Asistencia del grupo por día",
    patron: "CIFRA_MAPA_CALOR",
    ficha: ficha(
      "Estudiantes presentes del grupo por día, en las últimas semanas.",
      "Más alto es mejor. El tono depende del porcentaje del total: 100 %, 90 a 99 %, 75 a 89 %, 51 a 74 % y 50 % o menos.",
      "Presentes ÷ posibles × 100.",
    ),
    ver: verVista("/app/asistencia", "Asistencias", { grupo: "7°A" }),
    ampliar: true,
    linea_grupo: GRUPO,
    cifras: [pct(96.4, "405 presentes de 420 posibles en las 3 semanas")],
    grafica: {
      tipo: "MAPA_CALOR",
      titulo: null,
      series: [{ id: "presentes", nombre: "Presentes", tono: 1 }],
      categorias: ["Semana 1", "Semana 2", "Semana 3"],
      columnas: ["Lun", "Mar", "Mié", "Jue", "Vie"],
      valores: [
        [28, 27, 28, 26, 27],
        [27, 28, 25, 28, 27],
        [28, 28, 27, 27, 24],
      ],
      escala_mapa: "ASISTENCIA",
    },
  }),
  tarjeta({
    codigo: "GA_AUSENTISMO_CRONICO",
    titulo: "Ausentismo crónico",
    patron: "CIFRA_LINEA",
    ficha: ficha("Estudiantes del grupo con ausencias por encima del umbral de ausentismo crónico.", "Más alto es peor.", "Con ausentismo crónico ÷ estudiantes del grupo × 100."),
    ver: verVista("/app/asistencia", "Asistencias", { grupo: "7°A" }),
    cifras: [pct(6.3, "con ausentismo crónico 2 de 32 estudiantes del grupo")],
  }),
  tarjeta({
    codigo: "GA_RENDIMIENTO_GRUPO",
    titulo: "Rendimiento académico (RA) del grupo",
    patron: "CIFRA_BARRAS",
    ficha: ficha("Promedio de las valoraciones del grupo en cada área.", "Más alto es mejor.", "Promedio de las valoraciones del período, por área."),
    ver: verVista("/app/gestion-academica/informes", "Informes y consolidados", { grupo: "7°A" }),
    ampliar: true,
    linea_grupo: GRUPO,
    cifras: [promedio(3.5, "promedio de las valoraciones del grupo 7°A por área")],
    grafica: conValoraciones(barras(["Matemáticas", "Lengua", "Ciencias", "Inglés"], ["Promedio"], [[3.9], [4.3], [3.1], [2.7]]), [
      "Alto",
      "Superior",
      "Básico",
      "Bajo",
    ]),
  }),
  tarjeta({
    codigo: "GE_RIESGO_POR_SENAL",
    titulo: "Estudiantes en riesgo por señal",
    patron: "CIFRA_BARRAS",
    ficha: ficha("Estudiantes del grupo con alerta abierta, por señal, sin las señales sensibles.", "Sin juicio.", "Conteo de estudiantes con alerta abierta, por señal."),
    ver: verVista("/app/gestion-estudiantil/prevencion-retencion", "Prevención y retención", { grupo: "7°A" }),
    ampliar: true,
    linea_grupo: GRUPO,
    cifras: [cant(6, "estudiantes del grupo 7°A en riesgo, por señal")],
    grafica: barras(["Inasistencia", "Bajo rendimiento", "Convivencia"], ["Estudiantes"], [[3], [2], [1]]),
  }),
  // Solo la parte del Tipo I: el prototipo la muestra como cifra con línea de cantidad, sin barras.
  tarjeta({
    codigo: "GE_CONVIVENCIA_TIPO",
    titulo: "Convivencia por tipo de situación",
    patron: "CIFRA_LINEA",
    ficha: ficha("Estudiantes del grupo involucrados en situaciones Tipo I.", "Más alto es peor.", "Con situaciones Tipo I ÷ estudiantes del grupo × 100."),
    linea_grupo: GRUPO,
    cifras: [pct(8.0, "con situaciones Tipo I 2 de 25 estudiantes de su grupo")],
  }),
  tarjeta({
    codigo: "GE_CONVIVENCIA_TIEMPO",
    titulo: "Convivencia en el tiempo",
    patron: "CIFRA_TENDENCIA",
    ficha: ficha("Situaciones Tipo I del grupo registradas por semana.", "Más alto es peor.", "Conteo de situaciones Tipo I por semana."),
    ver: verVista("/app/gestion-estudiantil/convivencia", "Convivencia › Convivencia en el tiempo", { tab: "tiempo", grupo: "7°A", tipo: "I" }),
    ampliar: true,
    cifras: [cant(3, "situaciones Tipo I del grupo en la semana 6")],
    grafica: barras(SEMANAS, ["Tipo I"], [[1], [2], [0], [1], [2], [3]]),
  }),
  tarjeta({
    codigo: "GA_EFICIENCIA_DOCENTE",
    titulo: "Eficiencia docente por docente",
    patron: "CIFRA_BARRAS",
    ficha: ficha("Registros de asistencia y evaluaciones hechos a tiempo por los docentes del grupo.", "Más alto es mejor.", "Registrados a tiempo ÷ registros esperados × 100, por docente."),
    ver: verVista("/app/gestion-academica/informes", "Informes y consolidados", { grupo: "7°A" }),
    ampliar: true,
    linea_grupo: GRUPO,
    cifras: [pct(81.0, "promedio de eficiencia de 3 docentes")],
    grafica: barras(["Docente de Matemáticas", "Docente de Lengua", "Docente de Ciencias"], ["% a tiempo"], [[90], [81], [72]]),
    nivel: nivel("Nivel de eficiencia", "MEDIO", "Alto = mejor cumplimiento oportuno", "MAYOR_MEJOR", 80, 90),
  }),
  tarjeta({
    codigo: "GE_CONSULTA_ACUDIENTES",
    titulo: "Regularidad de consulta de los acudientes del grupo",
    patron: "CIFRA_BARRAS",
    ficha: ficha(
      "Acudientes del grupo según las semanas con consulta efectiva en las últimas cuatro.",
      "Más alto es mejor. Sin consultas es una señal para comunicarse con la familia, no una calificación.",
      "Acudientes con consultas en 3 o 4 semanas ÷ acudientes del grupo × 100.",
    ),
    ver: verVista("/app/inicio/consulta-acudientes", "Consulta de los acudientes"),
    ampliar: true,
    linea_grupo: GRUPO,
    cifras: [pct(71.4, "acudientes con consultas en 3 o 4 semanas: 20 de 28")],
    grafica: barras(["Últimas 4 semanas"], ["3 o 4 semanas", "1 o 2 semanas", "Sin consultas"], [[20, 5, 3]], "BARRAS_APILADAS"),
  }),
]

const CONTEXTO_RGR: ContextoRow = {
  ...CONTEXTO_RES,
  nombre: "Patricia",
  designaciones: ["Responsable de grupo 7°A"],
}

export const ROL_RGR: RolInicioMock = {
  clave: "RGR",
  etiqueta: "Responsable de grupo (7°A)",
  pantalla: "H.1.RGR.1",
  contexto: CONTEXTO_RGR,
  atencion: [...ATENCION_RES, ...ATENCION_GRUPO],
  indicadores: [...INDICADORES_RES, ...INDICADORES_GRUPO],
  nivelDesglose: "ESTABLECIMIENTO",
}

export const ROL_RGR_EVALUADO: RolInicioMock = {
  clave: "RGR_EVALUADO",
  etiqueta: "Responsable de grupo (7°A, evaluado)",
  pantalla: "H.1.RGR.1c",
  contexto: CONTEXTO_RGR,
  atencion: [...ATENCION_RES, ...ATENCION_GRUPO, MI_EVALUACION],
  indicadores: [...INDICADORES_RES, ...INDICADORES_GRUPO, MI_NIVEL_PUNTAJE],
  nivelDesglose: "ESTABLECIMIENTO",
}
