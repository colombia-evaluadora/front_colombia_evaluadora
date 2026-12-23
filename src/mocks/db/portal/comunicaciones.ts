import type { AutorMensaje, Conversacion, Mensaje } from "@/features/comunicaciones/chat/api/types"
import type { MiProceso } from "@/features/comunicaciones/procesos/api/procesos"
import { conversaciones, mensajes } from "@/mocks/db/comunicaciones"
import { elecciones } from "@/mocks/db/comunicaciones-elecciones"
import { hilosAcudientes } from "@/mocks/db/comunicaciones-hilos-acudientes"

/** Conversaciones del portal (prototipo W.17): solo las ve el acudiente; el backoffice las excluye. */
export const IDS_CONVERSACIONES_PORTAL = new Set([7201, 7202, 7203, 7204])
export const EMAIL_ACUDIENTE_SUSPENDIDO = "pedro.gil@example.com"
export const ID_CONVERSACION_RECLAMO = 7204

const javier: AutorMensaje = { id: 7301, nombre: "Javier Ramírez", enLinea: true }
const carolina: AutorMensaje = { id: 7302, nombre: "Carolina Medina", enLinea: false }
const nelly: AutorMensaje = { id: 7303, nombre: "Nelly Silva", enLinea: false }

const hace = (dias: number, hora: number, minuto: number) => {
  const d = new Date()
  d.setDate(d.getDate() - dias)
  d.setHours(hora, minuto, 0, 0)
  return d.toISOString()
}

const base = (id: number, nombre: string, tipo: Conversacion["tipo"], extra: Partial<Conversacion> = {}): Conversacion => ({
  id,
  nombre,
  tipo,
  categoria: "GENERAL",
  noLeidos: 0,
  actividadAbierta: false,
  esBot: false,
  totalMiembros: 2,
  miembrosDestacados: [],
  silenciadoHasta: null,
  archivada: false,
  ...extra,
})

let idMensaje = 720_000
const dicho = (conversacionId: number, autor: AutorMensaje, texto: string, fecha: string, extra: Partial<Mensaje> = {}): Mensaje => ({
  id: ++idMensaje,
  conversacionId,
  autor,
  esPropio: false,
  texto,
  fecha,
  adjunto: null,
  editado: false,
  fijado: false,
  ...extra,
})

conversaciones.push(
  base(7201, "Tareas de Matemáticas", "DIRECTO", { asunto: "Tareas de Matemáticas", noLeidos: 1, contraparteId: javier.id }),
  base(7202, "Matemáticas 7°B", "GRUPO", {
    asunto: "Matemáticas 7°B — Javier Ramírez",
    noLeidos: 2,
    totalMiembros: 14,
    miembrosDestacados: ["Javier Ramírez"],
    ultimoMensaje: null,
  }),
  base(7203, "Salida pedagógica 6°A", "DIRECTO", { asunto: "Salida pedagógica 6°A", contraparteId: carolina.id }),
  base(ID_CONVERSACION_RECLAMO, "Reclamo por una calificación", "DIRECTO", { asunto: "Reclamo por una calificación", contraparteId: nelly.id }),
)

mensajes.push(
  dicho(7201, javier, "Buenas tardes. Le recuerdo que las tareas de la semana se entregan el jueves.", hace(1, 15, 10)),
  dicho(7202, javier, "Bienvenidos al hilo de Matemáticas 7°B. Aquí publicaré los avisos del curso.", hace(3, 8, 0)),
  dicho(7202, carolina, "Gracias, profe. ¿La evaluación del viernes incluye fracciones?", hace(2, 9, 30)),
  dicho(7202, nelly, "", hace(2, 9, 45), { ocultoPorModerador: true }),
  dicho(7202, javier, "Sí, incluye fracciones y decimales.", hace(1, 7, 55)),
  dicho(7203, carolina, "La salida pedagógica es el 14 de mayo; el permiso se firma en la agenda.", hace(4, 11, 5)),
  dicho(ID_CONVERSACION_RECLAMO, nelly, "Recibimos su reclamo y lo revisaremos con la docente.", hace(2, 16, 20)),
)

hilosAcudientes.push({
  conversacionId: 7202,
  grupo: 702,
  nombre: "Matemáticas 7°B",
  asunto: "Matemáticas 7°B — Javier Ramírez",
  moderador: { id: javier.id, nombre: javier.nombre },
  soloLectura: false,
  silenciados: [],
})

const enDias = (dias: number, hora = 23, minuto = 59) => hace(-dias, hora, minuto)

const proceso = (
  eleccion: number,
  procesoId: number,
  procesoNombre: string,
  nombre: string,
  extra: Partial<MiProceso> = {},
): MiProceso => ({
  eleccion,
  proceso: procesoId,
  procesoNombre,
  nombre,
  etapa: "POSTULACIONES",
  condicion: "NORMAL",
  postulacionHasta: null,
  postulacion: null,
  postulacionEstado: null,
  subsanarHasta: null,
  propuestoPor: null,
  puedePostular: false,
  puedeProponer: false,
  enPadron: false,
  canal: null,
  votacionCierre: null,
  puedeReclamar: false,
  metodo: "VOTACION",
  yaVoto: null,
  cerradaEn: null,
  ...extra,
})

/** Mis procesos del acudiente y del estudiante (M.4.POS y M.4.VOT): un caso por estado del prototipo. */
export const misProcesosPortal: MiProceso[] = [
  proceso(7401, 7410, "Personero estudiantil 2027", "Personero estudiantil", {
    hayVotos: false,
    postulacionHasta: enDias(5),
    postulacion: 7501,
    postulacionEstado: "PRESENTADA",
    puedePostular: true,
  }),
  proceso(7402, 7411, "Representante de exalumnos", "Representante de exalumnos", {
    postulacion: 7502,
    postulacionEstado: "PENDIENTE",
    propuestoPor: "Carolina Medina",
    postulacionHasta: enDias(4),
  }),
  proceso(7403, 7410, "Personero estudiantil 2027", "Personero estudiantil", {
    etapa: "DECISION",
    hayVotos: true,
    enPadron: true,
    canal: 7601,
    votacionCierre: enDias(2, 16, 0),
    yaVoto: false,
  }),
  proceso(7404, 7412, "Representante de grupo 6°A", "Representante de grupo 6°A", {
    etapa: "DECISION",
    condicion: "SUSPENDIDA",
    enPadron: true,
    canal: 7602,
    votacionCierre: enDias(1, 16, 0),
    yaVoto: false,
  }),
  proceso(7405, 7413, "Consejo de acudientes 2027", "Consejo de acudientes", {
    etapa: "CERRADA",
    enPadron: true,
    canal: 7603,
    yaVoto: false,
    cerradaEn: hace(3, 16, 0),
    votacionCierre: hace(3, 16, 0),
  }),
  proceso(7406, 7414, "Contralor estudiantil 2026", "Contralor estudiantil", {
    etapa: "RESULTADOS",
    enPadron: true,
    canal: 7604,
    yaVoto: true,
    cerradaEn: hace(10, 16, 0),
    votacionCierre: hace(10, 16, 0),
  }),
]

const candidatosPersonero = [
  { id: 7701, nombre: "Valentina Ríos Mejía", numero: "12", lema: "Escuchar para mejorar", fotoUrl: null, votos: 0 },
  { id: 7702, nombre: "Samuel Duarte Peña", numero: "27", lema: "Un colegio para todos", fotoUrl: null, votos: 0 },
  { id: 7703, nombre: "Isabela Torres León", numero: "35", lema: "Ideas que se cumplen", fotoUrl: null, votos: 0 },
]

/** Urna de la elección abierta del portal (canal 7601): el voto la marca en `misProcesosPortal`. */
elecciones.push({
  conversacionId: 7601,
  nombre: "Personero estudiantil 2027",
  descripcion: "Elección del personero estudiantil para el año 2027.",
  fechaInicio: null,
  fechaCierre: enDias(2, 16, 0),
  jornadaId: 1,
  candidatos: candidatosPersonero,
  votosEnBlanco: 0,
  cerradaManualmente: false,
  yaVoto: false,
  totalHabilitados: 300,
  vieronCanal: 120,
  creadoPor: "Rectoría",
  esCreador: false,
})
