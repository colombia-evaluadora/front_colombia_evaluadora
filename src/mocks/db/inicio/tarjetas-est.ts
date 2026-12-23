/**
 * Inicio del portal del estudiante (H.1.EST.1, 1a y 1b) con las cifras del prototipo navegable. Plano: sin zonas por
 * estudiante, sin engranaje y con una sola tarjeta en Requiere su atención (contrato §10).
 */
import type { ContextoRow, TarjetaRow } from "@/features/inicio/api/rows"
import { barras, cant, ficha, linea, lista, nivel, pct, SEMANAS, tarjeta, verVista } from "@/mocks/db/inicio/helpers"
import type { RolInicioMock } from "@/mocks/db/inicio/tipos"

const PORTAL = {
  asistencia: "/app/portal/asistencia",
  informes: "/app/portal/informes-de-periodo",
  anotaciones: "/app/portal/anotaciones",
  agenda: "/app/portal/agenda",
  horario: "/app/portal/horario",
  comunicados: "/app/portal/comunicados",
  servicioSocial: "/app/portal/actividades-y-servicio-social",
}

const contextoEstudiante = (nombre: string, gradoGrupo: string): ContextoRow => ({
  nombre,
  rol: "Estudiante",
  designaciones: null,
  ambito: gradoGrupo,
  entorno_prueba: false,
  filtros: { establecimiento: null, sede: null, jornada: null, nivel_educativo: null, grado_grupo: null },
  puede_personalizar: true,
  configuracion_inicio: null,
})

const ATENCION_EST: TarjetaRow[] = [
  tarjeta({
    codigo: "CM_EST_COMUNICADOS_ACTIVIDADES",
    titulo: "Comunicados nuevos y actividades próximas",
    patron: "CIFRA_LISTA",
    ver: verVista(PORTAL.comunicados, "Portal › Comunicados"),
    cifras: [cant(3, null)],
    lista: lista(3, [
      { texto: "Comunicado: Calendario de cierre", detalle: "Hoy" },
      { texto: "Taller de Ciencias", detalle: "Entrega 12/11", fecha: "2026-11-12" },
      { texto: "Evaluación de Matemáticas", detalle: "13/11", fecha: "2026-11-13" },
    ]),
  }),
]

const SUPERIOR = { nombre: "Superior", tipo: "APROBATORIA" as const, posicion: 0 }
const ALTO = { nombre: "Alto", tipo: "APROBATORIA" as const, posicion: 1 }
const BASICO = { nombre: "Básico", tipo: "APROBATORIA" as const, posicion: 2 }

const INDICADORES_EST: TarjetaRow[] = [
  tarjeta({
    codigo: "GA_EST_ASISTENCIA",
    titulo: "Mi asistencia",
    patron: "CIFRA_TENDENCIA",
    ver: verVista(PORTAL.asistencia, "Portal › Asistencia"),
    ampliar: true,
    cifras: [pct(94, "asistencia del período · última ausencia el 08/11")],
    grafica: { ...linea(SEMANAS, ["Asistencia"], [[90], [96], [94], [98], [92], [94]]), porcentaje: true },
  }),
  tarjeta({
    codigo: "GA_EST_VALORACIONES",
    titulo: "Mis valoraciones del período",
    patron: "CIFRA_BARRAS",
    ver: verVista(PORTAL.informes, "Portal › Boletín"),
    ampliar: true,
    cifras: [cant(3.9, "promedio de las valoraciones del período")],
    grafica: {
      ...barras(["Matemáticas", "Lengua", "Ciencias"], ["Valoración"], [[4], [4.6], [3.2]]),
      valoraciones: [ALTO, SUPERIOR, BASICO],
    },
  }),
  tarjeta({
    codigo: "GA_EST_HORARIO_HOY",
    titulo: "Mi horario de hoy",
    patron: "CIFRA_LISTA",
    ampliar: true,
    ver: verVista(PORTAL.horario, "Portal › Horario"),
    cifras: [cant(3, null)],
    lista: lista(3, [
      { texto: "Matemáticas", detalle: "07:00–07:55" },
      { texto: "Lengua", detalle: "08:00–08:55" },
      { texto: "Ciencias", detalle: "09:30–10:25" },
    ]),
  }),
  tarjeta({
    codigo: "GE_EST_RECONOCIMIENTOS",
    titulo: "Mis reconocimientos",
    patron: "CIFRA_LISTA",
    ampliar: true,
    ver: verVista(PORTAL.anotaciones, "Portal › Anotaciones y reconocimientos"),
    cifras: [cant(1, null)],
    lista: lista(1, [{ texto: "Mejor trabajo en equipo", detalle: "Hace 5 días" }]),
  }),
  tarjeta({
    codigo: "GE_EST_ANOTACIONES_TIPO",
    titulo: "Anotaciones del período",
    patron: "CIFRA_BARRAS",
    ficha: ficha(
      "Anotaciones del período, por tipo, sin el detalle.",
      "Sin juicio: el detalle está en Anotaciones y reconocimientos.",
      "Conteo de sus anotaciones del período, positivas y negativas.",
    ),
    ver: verVista(PORTAL.anotaciones, "Portal › Anotaciones y reconocimientos"),
    ampliar: true,
    cifras: [cant(4, "anotaciones del período, por tipo")],
    grafica: barras(["Positivas", "Negativas"], ["Anotaciones"], [[3], [1]]),
  }),
  tarjeta({
    codigo: "GA_EST_ENTREGAS_A_TIEMPO",
    titulo: "Entregas en línea a tiempo",
    patron: "CIFRA",
    ficha: ficha(
      "Entregas en línea hechas dentro del plazo.",
      "Más alto es mejor.",
      "Entregas a tiempo entre las entregas en línea del período.",
    ),
    ver: verVista(PORTAL.agenda, "Portal › Actividades"),
    cifras: [pct(91, "entregas a tiempo 182 de 200 entregas en línea")],
    nivel: nivel("Nivel de entregas a tiempo", "ALTO", "Alto = más entregas a tiempo", "MAYOR_MEJOR", 70, 85),
  }),
  tarjeta({
    codigo: "GA_EST_NIVELACIONES",
    titulo: "Mis nivelaciones pendientes",
    patron: "CIFRA_LISTA",
    ampliar: true,
    ver: verVista(PORTAL.informes, "Portal › Boletín"),
    cifras: [cant(1, null)],
    lista: lista(1, [{ texto: "Matemáticas", detalle: "Debe nivelar" }]),
  }),
  tarjeta({
    codigo: "GA_EST_EVOLUCION_PERIODO",
    titulo: "Mi evolución por período",
    patron: "CIFRA_TENDENCIA",
    ver: verVista(PORTAL.informes, "Portal › Boletín"),
    ampliar: true,
    cifras: [cant(4, "rendimiento del período 4 · en el período 3 fue 4,1")],
    grafica: { ...linea(["Período 1", "Período 2", "Período 3", "Período 4"], ["Rendimiento"], [[3.6], [3.9], [4.1], [4]]), maximo: 5 },
  }),
]

/** Solo en los grados del servicio social (Media): el back no la lista si no aplica. */
const SERVICIO_SOCIAL: TarjetaRow = tarjeta({
  codigo: "GE_EST_HORAS_SERVICIO_SOCIAL",
  titulo: "Mis horas de servicio social",
  patron: "CIFRA_LINEA",
  ficha: ficha(
    "Horas de servicio social cumplidas frente a las exigidas.",
    "Solo en los grados del servicio social.",
    "Horas con asistencia de todas sus matrículas ÷ horas exigidas × 100.",
  ),
  ver: verVista(PORTAL.servicioSocial, "Portal › Actividades y servicio social"),
  cifras: [pct(75, "60 de 80 horas de servicio social cumplidas", "ANILLO")],
})

const rolEstudiante = (
  clave: string,
  etiqueta: string,
  pantalla: string,
  persona: { matricula_id: number; nombre: string; grado_grupo: string },
  indicadores: TarjetaRow[],
): RolInicioMock => ({
  clave,
  etiqueta,
  pantalla,
  contexto: contextoEstudiante(persona.nombre.split(" ")[0], persona.grado_grupo),
  atencion: ATENCION_EST,
  indicadores,
  estudiantes: [persona],
})

export const ROL_EST = rolEstudiante(
  "EST",
  "Estudiante (Ana, 6°A)",
  "H.1.EST.1",
  { matricula_id: 201, nombre: "Ana Ruiz Gómez", grado_grupo: "6°A" },
  INDICADORES_EST,
)

export const ROL_EST_MEDIA = rolEstudiante(
  "EST_MEDIA",
  "Estudiante de Media (Valeria, 10°B)",
  "H.1.EST.1b",
  { matricula_id: 203, nombre: "Valeria Ruiz Gómez", grado_grupo: "10°B" },
  [...INDICADORES_EST, SERVICIO_SOCIAL],
)
