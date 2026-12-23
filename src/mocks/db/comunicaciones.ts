import type {
  Persona,
  AutorMensaje,
  Conversacion,
  Mensaje,
  ArchivoCompartido,
  Borrador,
  Miembro,
  TipoVotacionRapida,
} from "@/features/comunicaciones/chat/api/types"
import { ETIQUETAS_VOTACION_RAPIDA } from "@/features/comunicaciones/chat/lib/votacion-rapida"
import { ultimoMensajeDe } from "@/features/comunicaciones/chat/lib/vista-previa"
import {
  POLITICA_CHAT_SUGERIDA,
  type PoliticaChat,
} from "@/features/comunicaciones/chat/lib/politica-chat"

// Datos del chat. Fechas relativas a hoy para que "Hoy"/"Ayer" siempre se vean.

export const USUARIO_ACTUAL: AutorMensaje = { id: 1, nombre: "Andrés Gómez", enLinea: true }

const darlene: AutorMensaje = { id: 2, nombre: "Darlene Robertson", enLinea: true }
const marta: AutorMensaje = { id: 3, nombre: "Marta Lucía Ríos", enLinea: false }
const colevabot: AutorMensaje = { id: 99, nombre: "Colevabot", enLinea: true }

const MIEMBROS = ["Darlene Robertson", "Marta Lucía Ríos", "Jorge Pineda"]

export const conversaciones: Conversacion[] = [
  {
    id: 1,
    nombre: "Colevabot",
    tipo: "DIRECTO",
    categoria: "GENERAL",
    noLeidos: 0,
    actividadAbierta: false,
    esBot: true,
    totalMiembros: 2,
    miembrosDestacados: ["Colevabot"],
    silenciadoHasta: null,
    archivada: false,
  },
  {
    id: 2,
    nombre: "01-matematicas-secundaria",
    tipo: "CANAL",
    categoria: "GENERAL",
    noLeidos: 1,
    actividadAbierta: false,
    esBot: false,
    totalMiembros: 48,
    miembrosDestacados: MIEMBROS,
    silenciadoHasta: null,
    archivada: false,
  },
  {
    id: 3,
    nombre: "02-docentes-general",
    tipo: "CANAL",
    categoria: "GENERAL",
    noLeidos: 0,
    actividadAbierta: false,
    esBot: false,
    totalMiembros: 11629,
    miembrosDestacados: MIEMBROS,
    silenciadoHasta: null,
    archivada: false,
  },
  {
    id: 4,
    nombre: "03-planeacion-clases",
    tipo: "CANAL",
    categoria: "GENERAL",
    noLeidos: 0,
    actividadAbierta: false,
    esBot: false,
    totalMiembros: 132,
    miembrosDestacados: MIEMBROS,
    silenciadoHasta: null,
    archivada: false,
  },
  {
    id: 5,
    nombre: "Elección personero 2026",
    tipo: "CANAL",
    categoria: "VOTACION",
    noLeidos: 0,
    actividadAbierta: true,
    esBot: false,
    totalMiembros: 860,
    // Igual que la elección del mock (`db/comunicaciones-elecciones.ts`): la creó el usuario.
    esCreador: true,
    miembrosDestacados: MIEMBROS,
    silenciadoHasta: null,
    archivada: false,
  },
  {
    id: 6,
    nombre: "Encuesta satisfacción",
    tipo: "CANAL",
    categoria: "ENCUESTA",
    noLeidos: 0,
    actividadAbierta: true,
    esBot: false,
    totalMiembros: 410,
    miembrosDestacados: MIEMBROS,
    silenciadoHasta: null,
    archivada: false,
  },
  {
    id: 7,
    nombre: "Examen matemáticas",
    tipo: "CANAL",
    categoria: "EXAMEN",
    noLeidos: 0,
    actividadAbierta: true,
    esBot: false,
    totalMiembros: 35,
    miembrosDestacados: MIEMBROS,
    silenciadoHasta: null,
    archivada: false,
  },
  // DM con una persona del colegio: encabezado con avatar, nombre y perfil; no leído en naranja.
  {
    id: 9,
    nombre: "Darlene Robertson",
    tipo: "DIRECTO",
    categoria: "GENERAL",
    noLeidos: 1,
    actividadAbierta: false,
    esBot: false,
    totalMiembros: 2,
    miembrosDestacados: ["Darlene Robertson"],
    silenciadoHasta: null,
    archivada: false,
  },
  // Foro archivado: sección "Archivados" arriba de la lista.
  {
    id: 10,
    nombre: "04-proyecto-lectura-2025",
    tipo: "CANAL",
    categoria: "GENERAL",
    noLeidos: 0,
    actividadAbierta: false,
    esBot: false,
    totalMiembros: 18,
    miembrosDestacados: MIEMBROS,
    silenciadoHasta: null,
    archivada: true,
  },
  {
    id: 8,
    nombre: "Suspensión de clases por mantenimiento",
    tipo: "CANAL",
    categoria: "ANUNCIO",
    noLeidos: 0,
    actividadAbierta: false,
    esBot: false,
    totalMiembros: 1240,
    miembrosDestacados: MIEMBROS,
    silenciadoHasta: null,
    archivada: false,
  },
]

function haceDias(dias: number, hora: number, minuto: number) {
  const d = new Date()
  d.setDate(d.getDate() - dias)
  d.setHours(hora, minuto, 0, 0)
  return d.toISOString()
}

let siguienteId = 100

function mensaje(
  conversacionId: number,
  autor: AutorMensaje,
  texto: string,
  fecha: string,
  adjunto: Mensaje["adjunto"] = null,
): Mensaje {
  siguienteId += 1
  return {
    id: siguienteId,
    conversacionId,
    autor,
    esPropio: autor.id === USUARIO_ACTUAL.id,
    texto,
    fecha,
    adjunto,
    editado: false,
    fijado: false,
  }
}

export const mensajes: Mensaje[] = [
  mensaje(3, marta, "Buenos días, ¿cómo van con el cierre del periodo?", haceDias(3, 9, 2)),
  mensaje(
    3,
    USUARIO_ACTUAL,
    "Todo bien, gracias. 😊 Andrés, ¿me podrías compartir la planeación de fracciones?",
    haceDias(3, 9, 15),
  ),
  mensaje(
    3,
    darlene,
    "Claro que sí, te la envío en un momento. ¿La necesitas en PDF o en Word?",
    haceDias(1, 10, 14),
  ),
  mensaje(3, USUARIO_ACTUAL, "En Word está perfecto, ¡muchas gracias!", haceDias(1, 10, 25)),
  {
    ...mensaje(
      3,
      darlene,
      "Listo, ya te la adjunté. Avísame si necesitas algo más.",
      haceDias(0, 7, 30),
      { nombre: "planeación_fracciones.docx", formato: "WORD", eliminadoEn: null },
    ),
    reacciones: [
      { emoji: "🙌", total: 2, mia: true, personas: ["Tú", "Marta Lucía Ríos"], usuarios: [USUARIO_ACTUAL.id, marta.id] },
      { emoji: "📚", total: 1, mia: false, personas: ["Jorge Pineda"], usuarios: [6] },
    ],
  },
  mensaje(
    3,
    USUARIO_ACTUAL,
    "¡La recibí! Gracias de nuevo, me será de mucha ayuda. 👍",
    haceDias(0, 7, 31),
  ),
  mensaje(3, USUARIO_ACTUAL, "Les dejo la versión con los ajustes.", haceDias(0, 7, 40), {
    nombre: "planeación_fracciones_v2.docx",
    formato: "WORD",
    eliminadoEn: null,
  }),
  // Colevabot (comms-service BotService): bienvenida y tarjeta de aprobación (diseño 4428:64360).
  {
    ...mensaje(1, colevabot, "Hola, soy Colevabot", haceDias(1, 6, 40)),
    bot: {
      clave: "bienvenida",
      encabezado: "👋 BIENVENIDA",
      titulo: "Hola, soy Colevabot",
      descripcion:
        "Aquí te aviso de lo que necesita tu atención en Colombia Evaluadora, como las solicitudes de aprobación pendientes. En el chat escribe «/» para crear encuestas, votaciones rápidas, elecciones o comunicados, adjuntar archivos o programar un mensaje.",
      campos: [],
      acciones: [{ etiqueta: "Ver notificaciones", url: "/app/notificaciones" }],
    },
  },
  // Lo que ve el docente cuando se resuelve su solicitud (diseño 400:47651 / 400:47937).
  ...(["APROBADA", "RECHAZADA"] as const).map((estado, i) => ({
    ...mensaje(1, colevabot, `Solicitud #${124 - i} ${estado.toLowerCase()}`, haceDias(2, 11, 20 + i)),
    bot: {
      clave: `aprobacion:${124 - i}:${estado.toLowerCase()}:mock`,
      encabezado: `📣 SOLICITUD #${124 - i} ${estado}`,
      titulo: `Solicitud #${124 - i} ${estado.toLowerCase()}`,
      descripcion:
        estado === "APROBADA"
          ? "Los cambios propuestos por el docente Jesús Torres en el curso 6° - 601 - Matemáticas han sido aplicados exitosamente."
          : "Los cambios propuestos por el docente Jesús Torres en el curso 6° - 601 - Matemáticas han sido rechazados. Sigue vigente el valor anterior.",
      campos: estado === "RECHAZADA" ? [{ etiqueta: "Motivo del rechazo", valor: "Nota mal digitada" }] : [],
      acciones: [],
      aprobacion: {
        solicitudId: 124 - i,
        tipo: "CORRECCION_RESULTADO",
        estado,
        grupoId: 1,
        asignaturaId: 1,
        periodoId: 1,
        matriculaId: null,
        resolver: false,
      },
    },
  })),
  {
    ...mensaje(1, colevabot, "Solicitud de aprobación de cambios en calificaciones", haceDias(0, 6, 45)),
    bot: {
      clave: "aprobacion:planilla:1:1:1:pendiente:mock",
      encabezado: "📣 NUEVA SOLICITUD DE APROBACIÓN",
      titulo: "Solicitud de aprobación de cambios en calificaciones",
      descripcion: null,
      campos: [
        { etiqueta: "Docente", valor: "Jesús Torres" },
        { etiqueta: "Curso", valor: "6° - 601 - Matemáticas" },
        { etiqueta: "Periodo", valor: "Parcial 2024 (Cerrado)" },
        { etiqueta: "Cambios realizados", valor: "2 modificaciones" },
        { etiqueta: "Motivo", valor: "\"Corrección de errores al registrar notas\"" },
      ],
      acciones: [{ etiqueta: "Ir a planilla", url: "/app/gestion-academica/informes/planilla/1/1/1" }],
      aprobacion: {
        solicitudId: 125,
        tipo: "CORRECCION_RESULTADO",
        estado: "PENDIENTE",
        grupoId: 1,
        asignaturaId: 1,
        periodoId: 1,
        matriculaId: null,
        resolver: true,
      },
    },
  },
  mensaje(
    2,
    marta,
    "Recuerden subir las notas del segundo periodo antes del viernes.",
    haceDias(0, 8, 5),
  ),
  mensaje(9, darlene, "Hola Andrés, ¿tienes un momento para revisar la planilla de 7°B?", haceDias(0, 6, 50)),
  mensaje(10, marta, "Cerramos el proyecto de lectura. ¡Gracias a todos!", haceDias(30, 9, 0)),
]

// Estados del diseño en "02-docentes-general" (id 3): un mensaje fijado, uno propio editado y uno
// borrado (comms-service: el original solo lo ve quien modera; ver el handler de mensajes).
{
  const fijado = mensajes.find((m) => m.conversacionId === 3 && m.texto.startsWith("Claro que sí"))
  if (fijado) fijado.fijado = true
  const editado = mensajes.find((m) => m.conversacionId === 3 && m.texto.startsWith("En Word"))
  if (editado) Object.assign(editado, { editado: true, editadoEn: haceDias(1, 10, 33) })
  const borrado = mensaje(3, marta, "Les comparto mi número personal para coordinar: 300 000 0000.", haceDias(0, 7, 35))
  Object.assign(borrado, { eliminado: true, eliminadoEn: haceDias(0, 7, 36) })
  mensajes.splice(mensajes.findIndex((m) => m.texto.startsWith("Les dejo la versión")), 0, borrado)
  // Varios adjuntos (V560): el propio con dos archivos, uno ya descargado por otra persona
  // (no se puede eliminar), y el ajeno con su id para registrar la descarga.
  const conVersion = mensajes.find((m) => m.texto.startsWith("Les dejo la versión"))
  if (conVersion?.adjunto) {
    conVersion.adjunto = { ...conVersion.adjunto, id: 9001, descargado: true }
    conVersion.adjuntos = [
      conVersion.adjunto,
      { nombre: "rubrica_fracciones.pdf", formato: "PDF", eliminadoEn: null, id: 9002, descargado: false, peso: 182_000 },
    ]
  }
  const ajeno = mensajes.find((m) => m.texto.startsWith("Listo, ya te la adjunté"))
  if (ajeno?.adjunto) {
    ajeno.adjunto = { ...ajeno.adjunto, id: 9003, descargado: false }
    ajeno.adjuntos = [ajeno.adjunto]
  }
}

// Votación rápida nueva del usuario actual, publicada como mensaje.
export function nuevaVotacionRapida(
  conversacionId: number,
  pregunta: string,
  tipo: TipoVotacionRapida,
  minutos: number,
  votos: [number, number] = [0, 0],
  creadaEn = new Date(),
) {
  const m = mensaje(conversacionId, USUARIO_ACTUAL, "", creadaEn.toISOString())
  m.votacion = {
    pregunta,
    tipo,
    minutos,
    cierraEn: new Date(creadaEn.getTime() + minutos * 60_000).toISOString(),
    opciones: ETIQUETAS_VOTACION_RAPIDA[tipo].map((etiqueta, i) => ({ id: i + 1, etiqueta, votos: votos[i] })),
    miVoto: null,
  }
  mensajes.push(m)
  return m
}

export function nuevoMensaje(
  conversacionId: number,
  texto: string,
  adjunto: Mensaje["adjunto"] = null,
  extra: Pick<Mensaje, "respuestaA" | "menciones"> = {},
  autor: AutorMensaje = USUARIO_ACTUAL,
) {
  const m = { ...mensaje(conversacionId, autor, texto, new Date().toISOString(), adjunto), ...extra }
  mensajes.push(m)
  return m
}

/**
 * Política de DMs y menciones masivas que "configura la institución". Es la
 * matriz SUGERIDA del plan, pendiente de aprobación: cámbiala acá para probar
 * otras combinaciones (p. ej. `directos.DOCENTE.ESTUDIANTE = "CON_COPIA"`).
 */
export const politicaChat: PoliticaChat = structuredClone(POLITICA_CHAT_SUGERIDA)

/**
 * "Permitir que estudiantes menores inicien conversaciones" (M.2.CFG.1, SSO #1006). La comparten
 * la configuración de moderación y `/politica` (`puedeIniciarConversaciones`). En el mock todo
 * estudiante cuenta como menor.
 */
export const permisoMenores = { permitirMenoresIniciar: false }

export const MENOR_NO_INICIA =
  "Los estudiantes menores de edad no pueden iniciar conversaciones nuevas; pueden responder en las conversaciones donde los incluyeron."

/** Autor de mensaje a partir de una persona o miembro (para la simulación en vivo). */
export function autorDe(id: number, nombre: string, enLinea = true): AutorMensaje {
  return { id, nombre, enLinea }
}

export const archivos: ArchivoCompartido[] = [
  {
    id: 1,
    nombre: "planeación_fracciones.docx",
    formato: "WORD",
    compartidoPor: "Darlene Robertson",
    esPropio: false,
    fecha: haceDias(0, 7, 30),
    conversacionId: 3,
    conversacionNombre: "02-docentes-general",
    enMiCanal: true,
    editable: true,
  },
  {
    id: 2,
    nombre: "horario_segundo_periodo.pdf",
    formato: "PDF",
    compartidoPor: "Marta Lucía Ríos",
    esPropio: false,
    fecha: haceDias(4, 11, 10),
    conversacionId: 2,
    conversacionNombre: "01-matematicas-secundaria",
    enMiCanal: true,
  },
  {
    id: 3,
    nombre: "tablero_feria_ciencias.jpg",
    formato: "IMAGEN",
    compartidoPor: "Andrés Gómez",
    esPropio: true,
    fecha: haceDias(12, 15, 42),
    conversacionId: 4,
    conversacionNombre: "03-planeacion-clases",
    enMiCanal: true,
  },
  {
    id: 4,
    nombre: "circular_mantenimiento.pdf",
    formato: "PDF",
    compartidoPor: "Rectoría",
    esPropio: false,
    fecha: haceDias(40, 8, 0),
    conversacionId: 8,
    conversacionNombre: "Suspensión de clases por mantenimiento",
    enMiCanal: false,
  },
]

let siguienteBorrador = 0
const borrador = (
  conversacionId: number,
  texto: string,
  estado: Borrador["estado"],
  fecha: string,
): Borrador => ({
  id: ++siguienteBorrador,
  conversacionId,
  conversacionNombre: conversaciones.find((c) => c.id === conversacionId)?.nombre ?? "",
  texto,
  estado,
  fecha,
  programadoPara: estado === "PROGRAMADO" ? fecha : null,
})

const enDias = (dias: number, hora: number) => haceDias(-dias, hora, 0)

export const borradores: Borrador[] = [
  borrador(2, "Les comparto la rúbrica de la evaluación final para que la revisen", "BORRADOR", haceDias(0, 9, 12)),
  borrador(4, "Propuesta de cronograma para la semana de proyectos", "BORRADOR", haceDias(2, 16, 40)),
  borrador(3, "Recuerden que mañana hay reunión de área a las 7:00 a. m.", "PROGRAMADO", enDias(1, 18)),
  borrador(2, "Ya están publicadas las notas del primer periodo.", "ENVIADO", haceDias(6, 10, 5)),
]

export const personas: Persona[] = [
  { id: 2, nombre: "Darlene Robertson", correo: "darlene.robertson@iesimonbolivar.edu.co", perfil: "DOCENTE", cargo: "Docente" },
  { id: 3, nombre: "Marta Lucía Ríos", correo: "marta.rios@iesimonbolivar.edu.co", perfil: "DOCENTE", cargo: "Docente" },
  { id: 4, nombre: "Fernney Antonio Jaramillo Gomez", correo: "fernney.jaramillo@iesimonbolivar.edu.co", perfil: "DOCENTE", cargo: "Docente" },
  { id: 5, nombre: "Munera Gomez Carlos Antonio", correo: "carlos.munera@iesimonbolivar.edu.co", perfil: "DOCENTE", cargo: "Docente" },
  { id: 6, nombre: "Jorge Pineda", correo: "jorge.pineda@iesimonbolivar.edu.co", perfil: "DOCENTE", cargo: "Docente" },
  { id: 7, nombre: "Natalia Restrepo Vélez", correo: "natalia.restrepo@iesimonbolivar.edu.co", perfil: "DOCENTE", cargo: "Docente" },
  { id: 8, nombre: "Pedro Castaño Ruiz", correo: "pedro.castano@iesimonbolivar.edu.co", perfil: "DOCENTE", cargo: "Docente" },
  // Para probar la política de DMs (pendiente de aprobación, ver `politicaChat`).
  { id: 9, nombre: "Luis Fernando Henao", correo: "luis.henao@correo.com", perfil: "ACUDIENTE", cargo: "Acudiente" },
  { id: 10, nombre: "Sofía Henao Ruiz", correo: "sofia.henao@iesimonbolivar.edu.co", perfil: "ESTUDIANTE", cargo: "Estudiante" },
  { id: 11, nombre: "Rosa Elena Cárdenas", correo: "rosa.cardenas@iesimonbolivar.edu.co", perfil: "DIRECTIVO", cargo: "Rector" },
  { id: 12, nombre: "Hernán Quintero Mejía", correo: "hernan.quintero@correo.com", perfil: "TERRITORIAL", cargo: "Supervisor territorial" },
]

// "X se ha unido a <canal>."
export function avisoUnion(conversacionId: number, persona: Persona, canal: string) {
  const m = mensaje(
    conversacionId,
    { id: persona.id, nombre: persona.nombre, enLinea: false },
    `se ha unido a ${canal}.`,
    new Date().toISOString(),
  )
  m.sistema = true
  mensajes.push(m)
}

const LOREM =
  "<p>Lorem ipsum dolor sit amet, consectetur adipiscing elit. Proin lacinia nisi nec ex iaculis, quis laoreet tortor congue. Morbi sagittis eros vel enim convallis consequat. Morbi blandit sed enim eget venenatis. Suspendisse potenti.</p><p></p><p>Aliquam et accumsan justo. In ultrices eros lacinia, pellentesque erat non, egestas neque. Praesent odio tellus, iaculis ac sapien eget, semper consectetur turpis. Nam tincidunt iaculis magna et dictum.</p>"

// Contenido HTML de los documentos editables, por id de archivo.
export const contenidoDocumentos = new Map<number, string>(
  archivos
    .filter((a) => a.editable)
    .map((a) => [
      a.id,
      `<p style="text-align: center"><strong>${a.nombre.replace(/\.\w+$/, "").replace(/_/g, " ").toUpperCase()}</strong></p><p></p>${LOREM}`,
    ]),
)

const EXTRA_MIEMBROS = [
  "Lina Marcela Jaramillo Jaramillo",
  "Edwin Fernney Sierra Ramírez",
  "Fran Torres Gonzalez Gomez",
  "Camila Andrea Ospina",
  "Julián David Cardona",
  "Sara Valentina Mejía",
  "Mateo Esteban Arango",
  "Valeria Gómez Henao",
  "Santiago Restrepo Mora",
  "Laura Daniela Zapata",
  "Tomás Felipe Ochoa",
]

// Miembros por conversación, creados la primera vez que se piden.
const miembrosPorConversacion = new Map<number, Miembro[]>()

export function miembrosDe(conversacionId: number): Miembro[] {
  let lista = miembrosPorConversacion.get(conversacionId)
  if (!lista) {
    lista = [
      // Algunas personas del colegio quedan fuera para poder añadirlas.
      ...personas.slice(0, 3).map((p, i) => ({ id: p.id, nombre: p.nombre, rol: "Docente", cargo: "Docente", perfil: "DOCENTE" as const, enLinea: i % 3 !== 2, bloqueado: false })),
      ...EXTRA_MIEMBROS.map((nombre, i) => ({
        id: 100 + i,
        nombre,
        rol: i % 4 === 3 ? "Coordinador" : "Docente",
        cargo: i % 4 === 3 ? "Coordinador" : "Docente",
        perfil: i % 4 === 3 ? ("DIRECTIVO" as const) : ("DOCENTE" as const),
        enLinea: i % 2 === 0,
        bloqueado: i === 0,
      })),
    ]
    miembrosPorConversacion.set(conversacionId, lista)
  }
  return lista
}

// Una votación rápida ya cerrada para ver los resultados finales.
nuevaVotacionRapida(3, "¿Suspender clases mañana?", "SI_NO", 5, [18, 9], new Date(Date.now() - 60 * 60_000))

// Votación rápida de otra persona que se editó: quien vota ve "La votación fue modificada…".
{
  const v = nuevaVotacionRapida(2, "¿Hacemos la reunión de área el jueves?", "SI_NO", 30, [0, 0], new Date(Date.now() - 2 * 60_000))
  Object.assign(v, { autor: marta, esPropio: false, editado: true, editadoEn: new Date(Date.now() - 2 * 60_000).toISOString() })
}

// Confirmación de lectura (comms-service: menor `ultimo_leido_msg` de los miembros). Los demás
// leyeron todo menos el último mensaje propio de cada conversación: ✓✓ en los anteriores, ✓ en él.
for (const c of conversaciones) {
  const propios = mensajes.filter((m) => m.conversacionId === c.id && m.esPropio && !m.votacion)
  const ultimo = propios.at(-1)
  c.leidoHasta = ultimo ? ultimo.id - 1 : Math.max(0, ...mensajes.filter((m) => m.conversacionId === c.id).map((m) => m.id))
}

/**
 * Conversación con la vista previa del último mensaje visible, como la arma comms-service
 * (`ChatDtos.UltimoMensaje`): el mock la calcula al leer, a partir de `mensajes`.
 */
export function conVistaPrevia<T extends Conversacion>(c: T, usuarioId: number = USUARIO_ACTUAL.id): T {
  let ultimo: Mensaje | undefined
  for (const m of mensajes) {
    if (m.conversacionId !== c.id || m.eliminado) continue
    if (!ultimo || m.id > ultimo.id) ultimo = m
  }
  return { ...c, ultimoMensaje: ultimo ? ultimoMensajeDe(ultimo, usuarioId) : null }
}

/**
 * Correcciones de nota pendientes de la planilla (grupo 1, asignatura 1, periodo 1) que respaldan la
 * tarjeta de aprobación de Colevabot: las devuelve `GET /aprobaciones/pendientes` y se resuelven con
 * `POST /aprobaciones/aprobar-masivo` o `/aprobaciones/rechazar-masivo`.
 */
export const correccionesNotaPendientes: {
  pk_tsolicitud_aprobacion: number
  tipo: "CORRECCION_RESULTADO"
  fk_tgrupo: number
  fk_tasignatura: number
  fk_tperiodo_evaluacion: number
  fk_tmatricula: number
}[] = [125, 126].map((pk, i) => ({
  pk_tsolicitud_aprobacion: pk,
  tipo: "CORRECCION_RESULTADO",
  fk_tgrupo: 1,
  fk_tasignatura: 1,
  fk_tperiodo_evaluacion: 1,
  fk_tmatricula: i + 1,
}))

/** Quita de las pendientes las correcciones ya resueltas. */
export function resolverCorreccionesNota(debeQuitar: (c: (typeof correccionesNotaPendientes)[number]) => boolean) {
  for (let i = correccionesNotaPendientes.length - 1; i >= 0; i--) {
    if (debeQuitar(correccionesNotaPendientes[i])) correccionesNotaPendientes.splice(i, 1)
  }
}
