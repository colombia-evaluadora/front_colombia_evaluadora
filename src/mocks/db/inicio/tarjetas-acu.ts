/**
 * Inicio del portal del acudiente (H.1.ACU.1, 1a y 1b) con las cifras del prototipo navegable. El prototipo repite
 * las mismas cifras en la zona de cada estudiante; aquí también.
 */
import type { ContextoRow, TarjetaRow } from "@/features/inicio/api/rows"
import { barras, cant, ficha, linea, lista, nivel, pct, SEMANAS, tarjeta, verVista } from "@/mocks/db/inicio/helpers"
import type { RolInicioMock } from "@/mocks/db/inicio/tipos"

const PORTAL = {
  asistencia: "/app/portal/asistencia",
  informes: "/app/portal/informes-de-periodo",
  anotaciones: "/app/portal/anotaciones-y-reconocimientos",
  agenda: "/app/portal/agenda",
  horario: "/app/portal/horario",
  observaciones: "/app/portal/observaciones-y-sugerencias",
  citaciones: "/app/portal/citaciones",
}

const contextoAcudiente = (estudiantes: number): ContextoRow => ({
  nombre: "Martha",
  rol: "Acudiente",
  designaciones: null,
  ambito: `${estudiantes} estudiantes a cargo`,
  entorno_prueba: false,
  filtros: { establecimiento: null, sede: null, jornada: null, nivel_educativo: null, grado_grupo: null },
  puede_personalizar: true,
  configuracion_inicio: null,
})

const ATENCION_ACU: TarjetaRow[] = [
  tarjeta({
    codigo: "CO_ACU_RESERVAS_DATOS",
    titulo: "Reservas por confirmar y actualización de datos",
    patron: "CIFRA_LISTA",
    ver: verVista("/app/portal/prematricula", "Portal › Matrícula"),
    cifras: [cant(2, null)],
    lista: lista(2, [
      { texto: "Ana Ruiz · reserva por confirmar", detalle: "Hasta 15/11", fecha: "2026-11-15" },
      { texto: "Tomás Ruiz · ventana de actualización abierta", detalle: "Hasta 30/11", fecha: "2026-11-30" },
    ]),
  }),
  tarjeta({
    codigo: "CM_ACU_COMUNICADOS_NUEVOS",
    titulo: "Comunicados nuevos",
    patron: "CIFRA_LISTA",
    ampliar: true,
    ver: verVista("/app/comunicaciones/comunicados", "Portal › Comunicados institucionales"),
    cifras: [cant(2, null)],
    lista: lista(2, [
      { texto: "Calendario de cierre del período 2", detalle: "Hoy", fecha: "2026-11-10" },
      { texto: "Reunión de padres de familia", detalle: "Ayer", fecha: "2026-11-09" },
    ]),
  }),
  tarjeta({
    codigo: "GE_ACU_COMPROMISOS_CITACIONES",
    titulo: "Compromisos y citaciones vigentes",
    patron: "CIFRA_LISTA",
    ver: verVista(PORTAL.citaciones, "Portal › Citaciones"),
    cifras: [cant(1, null)],
    lista: lista(1, [{ texto: "Valeria · Citación con el Responsable de grupo", detalle: "14/11 · 7:00", fecha: "2026-11-14" }]),
  }),
  tarjeta({
    codigo: "GA_ACU_AUSENCIAS_POR_INFORMAR",
    titulo: "Ausencias por informar",
    patron: "CIFRA_LISTA",
    ficha: ficha(
      "Ausencias de sus estudiantes a cargo que todavía puede informar.",
      "Cada una muestra los días hábiles que quedan para informarla; la de menos días va primero.",
      "Ausencias «No asistió» sin justificar dentro del plazo para que el acudiente informe una ausencia.",
    ),
    ver: verVista(PORTAL.asistencia, "Portal › Asistencia"),
    cifras: [cant(2, null)],
    lista: lista(2, [
      { texto: "Valeria · 05/05 · Ciencias", detalle: "1 día hábil" },
      { texto: "Ana Ruiz · 06/05 · Lenguaje", detalle: "2 días hábiles" },
    ]),
  }),
  tarjeta({
    codigo: "CM_MENSAJES_SIN_LEER",
    titulo: "Mensajes sin leer",
    patron: "CIFRA",
    ficha: ficha(
      "Conversaciones con mensajes que aún no ha leído.",
      "Se abren en Mensajes.",
      "Conversaciones de su bandeja con la marca de no leído.",
    ),
    ver: verVista("/app/comunicaciones/chat", "Portal › Mensajes"),
    cifras: [cant(3, "conversaciones con mensajes sin leer")],
  }),
  tarjeta({
    codigo: "AS_ACU_AUTORIZACION_DATOS",
    titulo: "Autorización de tratamiento de datos pendiente",
    patron: "CIFRA_LISTA",
    ver: verVista("/app/mi-cuenta", "Portal › Mi cuenta"),
    cifras: [cant(1, null)],
    lista: lista(1, [{ texto: "Tomás Ruiz Gómez", detalle: "IE Central" }]),
  }),
  tarjeta({
    codigo: "CO_ACU_PREMATRICULA_POSTULACION",
    titulo: "Prematrícula y postulación abiertas",
    patron: "CIFRA_LISTA",
    ver: verVista("/app/portal/prematricula", "Portal › Matrícula"),
    cifras: [cant(2, null)],
    lista: lista(2, [
      { texto: "Ana Ruiz · Prematrícula 2028", detalle: "15/11", fecha: "2026-11-15" },
      { texto: "Valeria Ruiz · Postulación a especialidades", detalle: "22/11", fecha: "2026-11-22" },
    ]),
  }),
]

/** Valoraciones de la escala del mock (Regla 46): posición dentro de su tipo, de la mejor a la peor. */
const SUPERIOR = { nombre: "Superior", tipo: "APROBATORIA" as const, posicion: 0 }
const ALTO = { nombre: "Alto", tipo: "APROBATORIA" as const, posicion: 1 }
const BASICO = { nombre: "Básico", tipo: "APROBATORIA" as const, posicion: 2 }

/** Una sola entrada por tipo de tarjeta: Personalizar la quita de todos los estudiantes a la vez (Guía, H.1.ACU.1b). */
const INDICADORES_ACU: TarjetaRow[] = [
  tarjeta({
    codigo: "GA_ACU_ASISTENCIA",
    titulo: "Asistencia del período y últimas ausencias",
    patron: "CIFRA_TENDENCIA",
    ver: verVista(PORTAL.asistencia, "Portal › Asistencia"),
    ampliar: true,
    cifras: [pct(94, "asistencia del período · última ausencia el 08/11")],
    grafica: { ...linea(SEMANAS, ["Asistencia"], [[90], [96], [94], [98], [92], [94]]), porcentaje: true },
  }),
  tarjeta({
    codigo: "GA_ACU_VALORACIONES_AREA",
    titulo: "Valoraciones del período por área",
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
    codigo: "GE_ACU_ANOTACIONES_TIPO",
    titulo: "Anotaciones del período",
    patron: "CIFRA_BARRAS",
    ficha: ficha(
      "Anotaciones del período del estudiante, por tipo, sin el detalle.",
      "Sin juicio: el detalle está en Anotaciones y reconocimientos.",
      "Conteo de anotaciones del período, positivas y negativas.",
    ),
    ver: verVista(PORTAL.anotaciones, "Portal › Anotaciones y reconocimientos"),
    ampliar: true,
    cifras: [cant(4, "anotaciones del período, por tipo")],
    grafica: barras(["Positivas", "Negativas"], ["Anotaciones"], [[3], [1]]),
  }),
  tarjeta({
    codigo: "GE_ACU_RECONOCIMIENTOS",
    titulo: "Reconocimientos recientes",
    patron: "CIFRA_LISTA",
    ver: verVista(PORTAL.anotaciones, "Portal › Reconocimientos"),
    cifras: [cant(1, null)],
    lista: lista(1, [{ texto: "Mejor trabajo en equipo", detalle: "Hace 5 días" }]),
  }),
  tarjeta({
    codigo: "GA_ACU_PROXIMAS_ACTIVIDADES",
    titulo: "Próximas actividades",
    patron: "CIFRA_LISTA",
    ver: verVista(PORTAL.agenda, "Portal › Actividades"),
    cifras: [cant(2, null)],
    lista: lista(2, [
      { texto: "Taller de Ciencias", detalle: "Entrega 12/11", fecha: "2026-11-12" },
      { texto: "Evaluación de Matemáticas", detalle: "13/11", fecha: "2026-11-13" },
    ]),
  }),
  tarjeta({
    codigo: "GA_ACU_ENTREGAS_A_TIEMPO",
    titulo: "Entregas en línea del estudiante a tiempo",
    patron: "CIFRA",
    ficha: ficha(
      "Entregas en línea del estudiante hechas dentro del plazo.",
      "Más alto es mejor.",
      "Entregas a tiempo entre las entregas en línea del período.",
    ),
    ver: verVista(PORTAL.agenda, "Portal › Actividades"),
    cifras: [pct(91, "entregas a tiempo 182 de 200 entregas en línea")],
    nivel: nivel("Nivel de entregas a tiempo", "ALTO", "Alto = más entregas a tiempo"),
  }),
  tarjeta({
    codigo: "GA_ACU_HORARIO_HOY",
    titulo: "Horario de hoy del estudiante",
    patron: "CIFRA_LISTA",
    ver: verVista(PORTAL.horario, "Portal › Horario"),
    cifras: [cant(3, null)],
    lista: lista(3, [
      { texto: "Matemáticas", detalle: "07:00–07:55" },
      { texto: "Lengua", detalle: "08:00–08:55" },
      { texto: "Ciencias", detalle: "09:30–10:25" },
    ]),
  }),
  tarjeta({
    codigo: "GA_ACU_NIVELACIONES",
    titulo: "Nivelaciones pendientes del estudiante",
    patron: "CIFRA_LISTA",
    ver: verVista(PORTAL.informes, "Portal › Boletín"),
    cifras: [cant(1, null)],
    lista: lista(1, [{ texto: "Matemáticas", detalle: "Debe nivelar" }]),
  }),
  tarjeta({
    codigo: "GE_ACU_OBSERVACIONES",
    titulo: "Observaciones y sugerencias nuevas",
    patron: "CIFRA_LISTA",
    ficha: ficha(
      "Observaciones y sugerencias nuevas sobre el estudiante, sin el autor.",
      "Se leen completas en Observaciones y sugerencias.",
      "Observaciones y sugerencias que aún no ha abierto.",
    ),
    ver: verVista(PORTAL.observaciones, "Portal › Observaciones y sugerencias"),
    cifras: [cant(2, null)],
    lista: lista(2, [
      { texto: "Actividades de refuerzo para vacaciones", detalle: "28/05", fecha: "2026-05-28" },
      { texto: "Avance en convivencia", detalle: "20/05", fecha: "2026-05-20" },
    ]),
  }),
]

const ESTUDIANTES = [
  { matricula_id: 101, nombre: "Ana Ruiz Gómez", grado_grupo: "6°A", asistencia: 94, promedio: "4,2", pendientes: 0 },
  { matricula_id: 102, nombre: "Tomás Ruiz Gómez", grado_grupo: "Transición A", asistencia: 93, promedio: "4,1", pendientes: 1 },
  { matricula_id: 103, nombre: "Valeria Ruiz Gómez", grado_grupo: "10°B", asistencia: 92, promedio: "4,2", pendientes: 2 },
  { matricula_id: 104, nombre: "Mateo Ruiz Gómez", grado_grupo: "3°C", asistencia: 91, promedio: "4,1", pendientes: 3 },
]

export const RESUMEN_ESTUDIANTE = "PO_RESUMEN_ESTUDIANTE"

/** Tarjeta compacta de H.1.ACU.1a: nombre, grado y grupo, asistencia, promedio y pendientes. */
const resumen = (e: (typeof ESTUDIANTES)[number]): TarjetaRow =>
  tarjeta({
    codigo: RESUMEN_ESTUDIANTE,
    titulo: e.nombre,
    patron: "CIFRA",
    ver: verVista(PORTAL.asistencia, "Portal"),
    cifras: [
      pct(
        e.asistencia,
        `${e.grado_grupo} · asistencia del período · promedio ${e.promedio} · ${e.pendientes} ${e.pendientes === 1 ? "pendiente" : "pendientes"}`,
      ),
    ],
  })

const rolAcudiente = (clave: string, etiqueta: string, pantalla: string, cuantos: number): RolInicioMock => {
  const estudiantes = ESTUDIANTES.slice(0, cuantos)
  return {
    clave,
    etiqueta,
    pantalla,
    contexto: contextoAcudiente(cuantos),
    atencion: ATENCION_ACU,
    indicadores: INDICADORES_ACU,
    estudiantes: estudiantes.map(({ matricula_id, nombre, grado_grupo }) => ({ matricula_id, nombre, grado_grupo })),
    resumenes: Object.fromEntries(estudiantes.map((e) => [e.matricula_id, resumen(e)])),
    rutasPendientes: [PORTAL.anotaciones, PORTAL.observaciones, PORTAL.citaciones],
  }
}

export const ROL_ACU = rolAcudiente("ACU", "Acudiente (3 estudiantes)", "H.1.ACU.1", 3)
export const ROL_ACU_4 = rolAcudiente("ACU_4", "Acudiente (4 estudiantes)", "H.1.ACU.1a", 4)
