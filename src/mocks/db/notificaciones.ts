import { faker } from "@faker-js/faker"

import type {
  CategoriaNotificacion,
  HorarioSilenciosoRow,
  NotificacionRow,
  PreferenciaTipoRow,
  PrioridadNotificacion,
} from "@/features/notificaciones/api/types"
import { avisosLicencia } from "@/features/administration/licencia/lib/licencia"
import { licenciaDb } from "@/mocks/db/licencia"
import { matriculaDb } from "@/mocks/db/matricula"

/**
 * Bandeja y preferencias del centro de notificaciones (solo mock: el backend
 * de `notification-service` todavía no existe). DB en memoria: recargar la
 * página la resetea. Fechas relativas a "ahora" para que "Hoy"/"Ayer" se vean.
 */

interface TipoFixture {
  tipo: string
  categoria: CategoriaNotificacion
  etiqueta: string
  prioridad: PrioridadNotificacion
  silenciable: boolean
  push: boolean
  email: boolean
  titulo: () => string
  cuerpo: () => string
  deepLink: () => string
  agrupable?: boolean
}

// Los dos avisos de E.3.ROL.5, alternados sin gastar números de faker (no cambia el resto de la bandeja).
const ROLES_POR_VENCER = [
  {
    cuerpo: "El rol Supervisor de sede de Juan Carlos Ramírez Soto en IE Central · Tarde vence el 30/06/2027. Puede prorrogarlo desde Roles y permisos.",
    deepLink: "/app/establecimiento-educativo/funcionarios/roles/1?establecimiento=1",
  },
  {
    cuerpo: "El rol Responsable de enseñanza de Carlos Andrés Peña Ortiz en Sede 2 · Tarde vence el 02/07/2027. Puede prorrogarlo desde Roles y permisos.",
    deepLink: "/app/establecimiento-educativo/funcionarios/roles/7?establecimiento=1",
  },
]
let turnoRolPorVencer = 0

const TIPOS: TipoFixture[] = [
  {
    tipo: "CHAT_MENCION",
    categoria: "CHAT",
    etiqueta: "Menciones en el chat",
    prioridad: "ALTA",
    silenciable: true,
    push: true,
    email: false,
    titulo: () => `${faker.person.firstName()} te mencionó en #${faker.helpers.arrayElement(["docentes", "grado-5", "coordinacion"])}`,
    cuerpo: () => faker.lorem.sentence(),
    deepLink: () => `/app/comunicaciones/chat?canal=${faker.number.int({ min: 1, max: 6 })}`,
  },
  {
    tipo: "CHAT_MENSAJE",
    categoria: "CHAT",
    etiqueta: "Mensajes nuevos en grupos y foros",
    prioridad: "NORMAL",
    silenciable: true,
    push: true,
    email: false,
    titulo: () => `Nuevos mensajes en ${faker.helpers.arrayElement(["Proyecto feria", "docentes-general"])}`,
    cuerpo: () => faker.lorem.sentence(),
    deepLink: () => `/app/comunicaciones/chat?canal=${faker.number.int({ min: 2, max: 4 })}`,
    agrupable: true,
  },
  {
    tipo: "CHAT_LECTURA",
    categoria: "CHAT",
    etiqueta: "Confirmaciones de lectura",
    prioridad: "NORMAL",
    silenciable: true,
    push: true,
    email: false,
    titulo: () => `${faker.person.fullName()} leyó tu mensaje`,
    cuerpo: () => `“${faker.lorem.words(5)}”`,
    deepLink: () => `/app/comunicaciones/chat?canal=${faker.number.int({ min: 1, max: 6 })}`,
    agrupable: false,
  },
  {
    tipo: "CHAT_REACCION",
    categoria: "CHAT",
    etiqueta: "Reacciones a tus mensajes",
    prioridad: "NORMAL",
    silenciable: true,
    push: false,
    email: false,
    titulo: () => "reaccionaron a tu mensaje",
    cuerpo: () => `“${faker.lorem.words(5)}”`,
    deepLink: () => `/app/comunicaciones/chat?canal=${faker.number.int({ min: 1, max: 6 })}`,
    agrupable: true,
  },
  {
    tipo: "PLANEADOR_APROBADA",
    categoria: "PLANEADOR",
    etiqueta: "Actividad aprobada o rechazada",
    prioridad: "NORMAL",
    silenciable: true,
    push: true,
    email: true,
    titulo: () => faker.helpers.arrayElement(["Actividad aprobada", "Actividad devuelta con observaciones"]),
    cuerpo: () => `${faker.helpers.arrayElement(["Matemáticas", "Lenguaje", "Ciencias naturales"])} · ${faker.lorem.words(3)}`,
    deepLink: () => `/app/planeador/actividades?actividad=${faker.number.int({ min: 1, max: 60 })}`,
  },
  {
    tipo: "PLANEADOR_VALIDACION",
    categoria: "PLANEADOR",
    etiqueta: "Actividad enviada a validación",
    prioridad: "NORMAL",
    silenciable: true,
    push: true,
    email: false,
    titulo: () => `${faker.person.fullName()} envió una actividad a validación`,
    cuerpo: () => faker.lorem.sentence(),
    deepLink: () => `/app/planeador/actividades?actividad=${faker.number.int({ min: 1, max: 60 })}`,
  },
  {
    tipo: "ASISTENCIA_CORRECCION",
    categoria: "ASISTENCIA",
    etiqueta: "Solicitud de corrección de asistencia",
    prioridad: "NORMAL",
    silenciable: true,
    push: true,
    email: true,
    titulo: () => "Nueva solicitud de corrección de asistencia",
    cuerpo: () => `Grupo ${faker.number.int({ min: 1, max: 11 })}-${faker.helpers.arrayElement(["A", "B"])}`,
    deepLink: () => "/app/asistencia",
  },
  {
    tipo: "ASISTENCIA_SIN_REGISTRAR",
    categoria: "ASISTENCIA",
    etiqueta: "Asistencia sin registrar",
    prioridad: "ALTA",
    silenciable: true,
    push: true,
    email: false,
    titulo: () => "Asistencia sin registrar: 2 clases",
    cuerpo: () => "Pasó el plazo para registrar la asistencia de: 6A · Matemáticas · 03/11/2026",
    deepLink: () => "/app/asistencia",
  },
  {
    tipo: "INFORMES_BOLETIN",
    categoria: "INFORMES",
    etiqueta: "Boletín generado",
    prioridad: "NORMAL",
    silenciable: true,
    push: false,
    email: true,
    titulo: () => "Los boletines del periodo están listos",
    cuerpo: () => `Periodo ${faker.number.int({ min: 1, max: 4 })}`,
    deepLink: () => "/app/gestion-academica/informes",
  },
  {
    tipo: "ESTABLECIMIENTO_ASIGNACION",
    categoria: "ESTABLECIMIENTO",
    etiqueta: "Asignación académica",
    prioridad: "NORMAL",
    silenciable: true,
    push: true,
    email: true,
    titulo: () => "Tienes una nueva asignación académica",
    cuerpo: () => faker.helpers.arrayElement(["Matemáticas 5°A", "Inglés 7°B", "Sociales 9°A"]),
    deepLink: () => "/app/planeador/actividades",
  },
  {
    // Regla 81 / Regla 116 (sso #1004): un establecimiento pide la autorización de datos.
    tipo: "AUTORIZACION_PENDIENTE",
    categoria: "ESTABLECIMIENTO",
    etiqueta: "Autorización pendiente",
    prioridad: "NORMAL",
    silenciable: true,
    push: true,
    email: true,
    titulo: () => "IE Central le pide autorización para consultar su información",
    cuerpo: () => "Abrir Mi cuenta · Autorizar ahora",
    deepLink: () => "/app/cuenta?seccion=autorizaciones",
  },
  {
    // Aviso de la tarea diaria de vencimiento de roles (sso V579.11): tres días antes.
    tipo: "ROL_POR_VENCER",
    categoria: "ESTABLECIMIENTO",
    etiqueta: "Roles por vencer",
    prioridad: "NORMAL",
    silenciable: true,
    push: true,
    email: true,
    titulo: () => "Rol por vencer",
    cuerpo: () => ROLES_POR_VENCER[turnoRolPorVencer % 2].cuerpo,
    deepLink: () => ROLES_POR_VENCER[turnoRolPorVencer++ % 2].deepLink,
  },
  {
    tipo: "ROL_VENCIDO",
    categoria: "ESTABLECIMIENTO",
    etiqueta: "Roles vencidos",
    prioridad: "NORMAL",
    silenciable: true,
    push: true,
    email: true,
    titulo: () => "Rol vencido",
    cuerpo: () =>
      "El rol Responsable de enseñanza de Juan Carlos Ramírez Soto en Sede 2 · Tarde venció el 15/11/2026 y quedó inactivo. Puede activarlo o prorrogarlo desde Roles y permisos.",
    deepLink: () => "/app/establecimiento-educativo/funcionarios/roles/1?establecimiento=1",
  },
  {
    // Confirmación de una acción propia (sso V590): la etiqueta de la escritura.
    // Solo bandeja por defecto (sin push): espejo de CatalogoTipos del backend.
    tipo: "APP_ACCION",
    categoria: "SISTEMA",
    etiqueta: "Confirmaciones de tus acciones",
    prioridad: "NORMAL",
    silenciable: true,
    push: false,
    email: false,
    titulo: () => "Creación de la sede Norte",
    cuerpo: () => "Hiciste este cambio desde la pantalla de sedes.",
    deepLink: () => "/app/establecimiento-educativo/sedes",
  },
  {
    tipo: "SISTEMA_MANTENIMIENTO",
    categoria: "SISTEMA",
    etiqueta: "Avisos de la institución",
    prioridad: "URGENTE_INSTITUCIONAL",
    silenciable: false,
    push: true,
    email: true,
    titulo: () => "Mantenimiento programado de la plataforma",
    cuerpo: () => "La plataforma no estará disponible el sábado de 10 p. m. a 2 a. m.",
    // Deep link externo a propósito: el front debe caer a `/app/notificaciones`.
    deepLink: () => "https://example.com/mantenimiento",
  },
]

faker.seed(20261015)

function crearNotificacion(minutosAtras: number): NotificacionRow {
  const t = faker.helpers.arrayElement(TIPOS)
  const leida = minutosAtras > 60 * 24 ? faker.datatype.boolean(0.8) : faker.datatype.boolean(0.3)
  const creada = new Date(Date.now() - minutosAtras * 60_000)
  const actores = t.agrupable
    ? faker.helpers.multiple(() => faker.person.firstName(), { count: { min: 1, max: 5 } })
    : null
  return {
    id: faker.string.uuid(),
    tipo: t.tipo,
    categoria: t.categoria,
    titulo: t.titulo(),
    cuerpo_corto: t.cuerpo(),
    deep_link: t.deepLink(),
    prioridad: t.prioridad,
    creada_en: creada.toISOString(),
    leida_en: leida ? new Date(creada.getTime() + 5 * 60_000).toISOString() : null,
    actores,
    conteo: actores ? actores.length : null,
  }
}

/** Bandeja del usuario, ordenada por `creada_en` desc (orden del cursor). */
// `usuario` (correo): solo la ve esa persona (avisos del chat multiusuario); sin él, cualquiera.
export const notificacionesDb: (NotificacionRow & { archivada: boolean; usuario?: string })[] = (() => {
  let minutos = 2
  return Array.from({ length: 75 }, () => {
    const row = crearNotificacion(minutos)
    minutos += faker.number.int({ min: 5, max: 600 })
    return { ...row, archivada: false }
  })
})()

// Avisos de membresía de grupos (comms-service): solo preferencias; no entran a la bandeja
// aleatoria del fixture (la sembrada con faker no cambia). Espejo de CatalogoTipos.
const TIPOS_MEMBRESIA = [
  { tipo: "CHAT_GRUPO_AGREGADO", categoria: "CHAT", etiqueta: "Te agregaron a un grupo o foro", push: true, email: false, silenciable: true },
  { tipo: "CHAT_GRUPO_INVITACION", categoria: "CHAT", etiqueta: "Invitaciones a grupos", push: true, email: false, silenciable: true },
  { tipo: "CHAT_GRUPO_QUITADO", categoria: "CHAT", etiqueta: "Te quitaron de un grupo o foro", push: true, email: false, silenciable: true },
  { tipo: "CHAT_GRUPO_SALIDA", categoria: "CHAT", etiqueta: "Alguien salió de un grupo que administras", push: false, email: false, silenciable: true },
] as const

// Resultados disponibles de elecciones y encuestas (comms-service avisa una vez al cerrar).
const TIPOS_RESULTADOS = [
  { tipo: "CHAT_RESULTADOS_ELECCION", categoria: "CHAT", etiqueta: "Resultados de elecciones", push: true, email: false, silenciable: true },
  { tipo: "CHAT_RESULTADOS_ENCUESTA", categoria: "CHAT", etiqueta: "Resultados de encuestas", push: true, email: false, silenciable: true },
] as const

// Regla 71 (sso V496.19 fn_informe_desactualizado_notificar_interno): fuera de TIPOS
// para no mover la bandeja sembrada con faker; un aviso fijo para el admin (el coordinador del mock no tiene el menú de Informes).
const TIPOS_INFORMES = [
  { tipo: "INFORME_DESACTUALIZADO", categoria: "INFORMES", etiqueta: "Informes desactualizados por una aprobación", push: true, email: false, silenciable: true },
  { tipo: "CIERRE_ACADEMICO", categoria: "INFORMES", etiqueta: "Habilitaciones pendientes para el cierre académico", push: true, email: false, silenciable: true },
] as const

notificacionesDb.unshift({
  id: "cierre-academico-502",
  tipo: "CIERRE_ACADEMICO",
  categoria: "INFORMES",
  titulo: "Habilitaciones pendientes para el cierre académico",
  cuerpo_corto: "Aritmética · 6°A · 2 estudiantes",
  deep_link: "/app/planeador/actividades",
  prioridad: "NORMAL",
  creada_en: new Date(Date.now() - 120_000).toISOString(),
  leida_en: null,
  actores: null,
  conteo: null,
  archivada: false,
  usuario: "admin@example.com",
})

notificacionesDb.unshift({
  id: "informe-desactualizado-502-201",
  tipo: "INFORME_DESACTUALIZADO",
  categoria: "INFORMES",
  titulo: "Informe desactualizado",
  cuerpo_corto:
    "Se aprobó la recuperación de Luis Pérez Rincón: 2 informes quedaron desactualizados\nInforme de período PE1 · Consolidado del grupo 6°A",
  deep_link: "/app/gestion-academica/informes?sede=1&anio=2026&jornada=11&periodos=%5B201%5D&grupos=%5B502%5D&tab=502",
  prioridad: "NORMAL",
  creada_en: new Date(Date.now() - 60_000).toISOString(),
  leida_en: null,
  actores: null,
  conteo: null,
  archivada: false,
  usuario: "admin@example.com",
})

// AVI.1 (Matrícula): aviso del sistema por 30 días calendario sin asistir. Fuera de TIPOS
// para no mover la bandeja sembrada; dos avisos fijos sobre matrículas del mock.
const TIPOS_MATRICULA = [
  { tipo: "MATRICULA_INASISTENCIA", categoria: "SISTEMA", etiqueta: "Estudiantes con 30 días sin asistir", push: true, email: false, silenciable: true },
] as const

// Avisos del estudiante (M.3.AVI.1, W.19.CUE.4): solo campana, con el destino que se pide al back.
const avisoEstudiante = (id: string, tipo: string, categoria: "CHAT" | "PLANEADOR", titulo: string, cuerpo: string, deep_link: string, horas: number) =>
  notificacionesDb.unshift({
    id,
    tipo,
    categoria,
    titulo,
    cuerpo_corto: cuerpo,
    deep_link,
    prioridad: "NORMAL",
    creada_en: new Date(Date.now() - horas * 60 * 60_000).toISOString(),
    leida_en: null,
    actores: null,
    conteo: null,
    contexto: "Ciencias naturales · 7°B",
    archivada: false,
  })
avisoEstudiante("espacio-mencion-1", "ESPACIO_ACADEMICO", "CHAT", "Te mencionaron en Debate: el agua en la ciudad", "@Andrés, ¿traes el mapa de la cuenca?", "/app/comunicaciones/espacios/detalle/1", 1)
avisoEstudiante("espacio-encuesta-1", "ESPACIO_ACADEMICO", "CHAT", "Encuesta nueva en Debate: el agua en la ciudad", "¿Qué ejemplo prefiere para el informe?", "/app/comunicaciones/espacios/detalle/1", 1.5)
avisoEstudiante("cuestionario-disponible-1", "CUESTIONARIO_DISPONIBLE", "PLANEADOR", "Ya puede presentar: El ciclo del agua", "Cierra 24/05/2027 18:00 · 2 intentos", "/app/comunicaciones/espacios/cuestionario/101", 3)

matriculaDb.slice(0, 2).forEach((m, i) => {
  const estudiante = `${m.firstName} ${m.lastName}`.trim()
  notificacionesDb.unshift({
    id: `matricula-inasistencia-${m.id}`,
    tipo: "MATRICULA_INASISTENCIA",
    categoria: "SISTEMA",
    titulo: "Aviso del sistema",
    cuerpo_corto: `${estudiante} lleva 30 días calendario sin asistir. Si corresponde, registre su retiro con el motivo de la novedad Inasistencia continua de más de 30 días calendario sin justificación válida.`,
    deep_link: `/app/cobertura/matricula/detalle/${m.id}?accion=retirar`,
    prioridad: "NORMAL",
    creada_en: new Date(Date.now() - (i + 2) * 60 * 60_000).toISOString(),
    leida_en: null,
    actores: null,
    conteo: null,
    contexto: `Matrícula · ${m.group}`,
    archivada: false,
  })
})

// S.15.AVI.1: con `licencia-mock-escenario` en una situación que restringe crear establecimientos (sso V588.17).
const TIPOS_LICENCIA = [
  { tipo: "LICENCIA_INSTALACION", categoria: "SISTEMA", etiqueta: "Avisos de la licencia", push: false, email: false, silenciable: false },
] as const

avisosLicencia(licenciaDb(), true).forEach((aviso, i) =>
  notificacionesDb.unshift({
    id: `licencia-${i}`,
    tipo: "LICENCIA_INSTALACION",
    categoria: "SISTEMA",
    titulo: "Licencia de Colombia Evaluadora",
    cuerpo_corto: aviso.texto,
    deep_link: "/app/administracion/licencia",
    prioridad: "ALTA",
    creada_en: new Date(Date.now() - 30_000).toISOString(),
    leida_en: null,
    actores: null,
    conteo: null,
    archivada: false,
    usuario: "admin@example.com",
  }),
)

export const preferenciasTiposDb: PreferenciaTipoRow[] = [...TIPOS, ...TIPOS_MEMBRESIA, ...TIPOS_RESULTADOS, ...TIPOS_INFORMES, ...TIPOS_MATRICULA, ...TIPOS_LICENCIA].map((t) => ({
  tipo: t.tipo,
  categoria: t.categoria,
  etiqueta: t.etiqueta,
  in_app: true,
  push: t.push,
  email: t.email,
  silenciable: t.silenciable,
  // Los avisos institucionales no se pueden apagar por push (piso D-3.3).
  push_bloqueado: !t.silenciable,
  email_bloqueado: false,
  silenciado_hasta: null,
}))

export const horarioSilenciosoDb: HorarioSilenciosoRow = {
  activo: false,
  desde: "22:00",
  hasta: "06:00",
  dias: [1, 2, 3, 4, 5, 6, 7],
  zona: "America/Bogota",
  bloqueado: false,
}
