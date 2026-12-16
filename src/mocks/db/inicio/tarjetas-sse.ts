/**
 * Catálogo del Supervisor de sede (H.1.SSE.1) con las cifras del prototipo navegable (corte 04/12/2026), sobre su
 * Sede y Jornada. Ve conteos de salud mental y BAP (Regla 1) y consulta los umbrales sin editarlos. Variantes de
 * Evaluación del desempeño: apoyo del evaluador (H.1.SSE.1b) y evaluado como coordinador (H.1.SSE.1c).
 */
import type { TarjetaRow } from "@/features/inicio/api/rows"
import { barras, cant, ficha, lista, nivel, pct, tarjeta, verVista } from "@/mocks/db/inicio/helpers"
import {
  CONVIVENCIA_TIPO_SEDE,
  contexto,
  deAdm,
  EFICIENCIA_POR_DOCENTE,
  FILTROS_ESTABLECIMIENTO,
  INDICADORES_11,
  MI_EVALUACION,
  MI_NIVEL_PUNTAJE,
} from "@/mocks/db/inicio/comunes-establecimiento"
import type { RolInicioMock } from "@/mocks/db/inicio/tipos"

const ATENCION_SSE: TarjetaRow[] = [
  tarjeta({
    codigo: "GA_INASISTENCIA_UMBRAL",
    titulo: "Inasistencia que alcanzó el umbral de intervención",
    patron: "CIFRA_LISTA",
    ver: verVista("/app/gestion-estudiantil/prevencion-retencion", "Prevención y retención"),
    ampliar: true,
    cifras: [cant(6, null)],
    lista: lista(6, [
      { texto: "Mateo Díaz · 7°A", detalle: "18 % de inasistencia" },
      { texto: "Sara Gil · 8°B", detalle: "16 % de inasistencia" },
      { texto: "Camila Rojas · 6°B", detalle: "15 % de inasistencia" },
      { texto: "Andrés Mora · 9°A", detalle: "14 % de inasistencia" },
      { texto: "Valentina Cruz · 7°B", detalle: "13 % de inasistencia" },
    ]),
  }),
  tarjeta({
    codigo: "GE_SITUACIONES_TIPO_II_III",
    titulo: "Situaciones Tipo II o III abiertas",
    patron: "CIFRA_LISTA",
    ver: verVista("/app/gestion-estudiantil/convivencia", "Convivencia", { tipo: ["II", "III"], estado: "ABIERTA" }),
    ampliar: true,
    cifras: [cant(5, null)],
    lista: lista(5, [
      { texto: "Situación 2026-041 · Tipo II", detalle: "Abierta" },
      { texto: "Situación 2026-044 · Tipo III", detalle: "En ruta" },
      { texto: "Situación 2026-046 · Tipo II", detalle: "Abierta" },
      { texto: "Situación 2026-048 · Tipo II", detalle: "En seguimiento" },
      { texto: "Situación 2026-050 · Tipo III", detalle: "En ruta" },
    ]),
  }),
  tarjeta({
    codigo: "GE_CITACIONES_VENCIDAS",
    titulo: "Citaciones y compromisos vencidos",
    patron: "CIFRA",
    ver: verVista("/app/gestion-estudiantil/citaciones-compromisos", "Citaciones y compromisos", { estado: "VENCIDO" }),
    cifras: [cant(8, "citaciones y compromisos vencidos")],
  }),
]

const GRUPOS = ["6°A", "6°B", "7°A", "7°B", "8°A", "8°B", "9°A", "9°B"]

const INDICADORES_SEDE: TarjetaRow[] = [
  tarjeta({
    codigo: "CO_DESERCION_SEDE",
    titulo: "Deserción escolar de la sede",
    patron: "CIFRA_LINEA",
    ficha: ficha("Estudiantes matriculados en la sede que la dejaron sin traslado.", "Más alto es peor.", "Con deserción ÷ matriculados × 100."),
    ver: verVista("/app/cobertura/informes-reportes", "Estudiantes fuera de matrícula"),
    engranaje: { tipo: "INDICADOR", modo: "CONSULTAR" },
    cifras: [pct(2.8, "con deserción 31 de 1.107 estudiantes matriculados")],
    nivel: nivel("Nivel de deserción", "BAJO", "Alto = más deserción", "MAYOR_PEOR", 3, 5),
  }),
  tarjeta({
    codigo: "GA_ASISTENCIA_SEDE_GRUPO_DIA",
    titulo: "Asistencia de la sede por grupo y día",
    patron: "CIFRA_MAPA_CALOR",
    ficha: ficha("Asistencia de cada grupo de la sede en los días de la semana.", "Más alto es mejor.", "Asistencias registradas ÷ esperadas × 100."),
    ver: verVista("/app/asistencia", "Asistencias"),
    ampliar: true,
    cifras: [pct(92.1, "asistencia promedio de los 8 grupos en la semana")],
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
        [88, 90, 87, 91, 86],
        [93, 94, 92, 95, 91],
        [90, 92, 89, 93, 88],
        [95, 96, 94, 97, 93],
        [89, 91, 88, 92, 87],
      ],
      escala_mapa: "ASISTENCIA",
    },
  }),
  deAdm("GA_AUSENTISMO_CRONICO"),
  tarjeta({
    codigo: "GA_RENDIMIENTO_GRADO_GRUPO",
    titulo: "Rendimiento académico por grado y grupo",
    patron: "CIFRA_BARRAS",
    ficha: ficha("Estudiantes evaluados de cada grupo, por valoración del período.", "Más alto es mejor: más con desempeño esperado.", "Con valoración aprobatoria ÷ evaluados × 100."),
    ver: verVista("/app/gestion-academica/informes", "Informes y consolidados"),
    ampliar: true,
    engranaje: { tipo: "INDICADOR", modo: "CONSULTAR" },
    cifras: [pct(86.7, "con desempeño esperado 267 de 308 estudiantes evaluados")],
    grafica: barras([...GRUPOS, "10°A"], ["Superior", "Alto", "Básico", "Bajo"], [
      [8, 12, 14, 3],
      [5, 10, 17, 5],
      [9, 14, 11, 2],
      [6, 12, 13, 4],
      [7, 11, 12, 3],
      [5, 9, 14, 6],
      [4, 10, 15, 5],
      [3, 9, 14, 7],
      [8, 13, 6, 2],
    ]),
    nivel: nivel("Nivel de rendimiento", "ALTO", "Alto = mejor rendimiento", "MAYOR_MEJOR", 70, 85),
  }),
  tarjeta({
    codigo: "GA_AVANCE_ENSENANZA_DOCENTE",
    titulo: "Avance de la enseñanza por docente",
    patron: "CIFRA_BARRAS",
    ficha: ficha("Avance de cada docente en la planeación, la calificación y la asistencia.", "Más alto es mejor.", "Promedio de los tres avances de cada docente."),
    ver: verVista("/app/gestion-academica/seguimiento-ensenanza", "Seguimiento de la enseñanza"),
    ampliar: true,
    cifras: [pct(78.3, "promedio de avance en planeación, calificación y asistencia de 4 docentes")],
    grafica: barras(["Docente A", "Docente B", "Docente C", "Docente D"], ["% de avance"], [[86], [64], [72], [91]]),
  }),
  EFICIENCIA_POR_DOCENTE,
  deAdm("GE_ALERTAS_POR_SENAL"),
  CONVIVENCIA_TIPO_SEDE,
  deAdm("GE_CONVIVENCIA_TIEMPO"),
  tarjeta({
    codigo: "GE_CONVIVENCIA_CASOS_ESTADO",
    titulo: "Casos de convivencia por estado",
    patron: "CIFRA_BARRAS",
    ficha: ficha("Casos de convivencia del período, por estado.", "Sin juicio.", "Conteo de casos por estado."),
    ver: verVista("/app/gestion-estudiantil/convivencia", "Convivencia"),
    ampliar: true,
    cifras: [cant(54, "casos de convivencia del período")],
    grafica: barras(["Abiertos", "En seguimiento", "Cerrados"], ["Casos"], [[12], [9], [33]]),
  }),
  deAdm("GE_SALUD_MENTAL"),
  deAdm("GE_MAPEO_BAP"),
]

const CONTEXTO_SSE = contexto({
  nombre: "Marta",
  rol: "Supervisor de sede",
  ambito: "Sede Principal · Mañana",
  filtros: {
    establecimiento: null,
    sede: null,
    jornada: null,
    nivel_educativo: FILTROS_ESTABLECIMIENTO.nivel_educativo,
    grado_grupo: [
      { id: 61, nombre: "6°A" },
      { id: 62, nombre: "6°B" },
      { id: 71, nombre: "7°A" },
      { id: 72, nombre: "7°B" },
      { id: 81, nombre: "8°A" },
      { id: 82, nombre: "8°B" },
      { id: 91, nombre: "9°A" },
      { id: 92, nombre: "9°B" },
      { id: 101, nombre: "10°A" },
    ],
  },
})

export const ROL_SSE: RolInicioMock = {
  clave: "SSE",
  etiqueta: "Supervisor de sede",
  pantalla: "H.1.SSE.1",
  contexto: CONTEXTO_SSE,
  atencion: ATENCION_SSE,
  indicadores: [...INDICADORES_11, ...INDICADORES_SEDE],
  nivelDesglose: "ESTABLECIMIENTO",
}

/** Designado apoyo del evaluador: evidencias y comentarios por revisar, sin valoraciones (Evaluación, 13.1). */
export const ROL_SSE_APOYO: RolInicioMock = {
  ...ROL_SSE,
  clave: "SSE_APOYO",
  etiqueta: "Supervisor de sede · apoyo del evaluador",
  pantalla: "H.1.SSE.1b",
  contexto: { ...CONTEXTO_SSE, designaciones: ["apoyo del evaluador"] },
  atencion: [
    ...ATENCION_SSE,
    tarjeta({
      codigo: "ED_EVIDENCIAS_PENDIENTES",
      titulo: "Evidencias y comentarios pendientes",
      ver: verVista("/app/evaluacion-desempeno/evaluaciones", "Evaluaciones"),
      patron: "CIFRA_LISTA",
      ampliar: true,
      cifras: [cant(6, null)],
      lista: lista(6, [
        { texto: "Evidencia · Docente de 7°A", detalle: "Hace 9 días", fecha: "2026-11-25" },
        { texto: "Comentario · Coordinador", detalle: "Hace 7 días", fecha: "2026-11-27" },
        { texto: "Evidencia · Docente de 8°B", detalle: "Hace 6 días", fecha: "2026-11-28" },
        { texto: "Evidencia · Docente de 6°A", detalle: "Hace 4 días", fecha: "2026-11-30" },
        { texto: "Comentario · Docente de 9°A", detalle: "Hace 3 días", fecha: "2026-12-01" },
      ]),
    }),
  ],
}

/** Evaluado como coordinador: Mi evaluación y, ya notificada, Mi nivel y mi puntaje. */
export const ROL_SSE_COORDINADOR: RolInicioMock = {
  ...ROL_SSE,
  clave: "SSE_COORDINADOR",
  etiqueta: "Supervisor de sede · evaluado como coordinador",
  pantalla: "H.1.SSE.1c",
  contexto: { ...CONTEXTO_SSE, designaciones: ["evaluado"] },
  atencion: [...ATENCION_SSE, MI_EVALUACION],
  indicadores: [...ROL_SSE.indicadores, MI_NIVEL_PUNTAJE],
}
