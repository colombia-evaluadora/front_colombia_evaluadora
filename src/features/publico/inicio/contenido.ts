import type { ComponentType } from "react"

import {
  BuildingsIcon,
  CalendarDotsIcon,
  ChalkboardTeacherIcon,
  ChartBarIcon,
  ChatCircleTextIcon,
  ClipboardCheckIcon,
  GraduationCapIcon,
  IdentificationCardIcon,
  ListChecksIcon,
  NotebookIcon,
  ShieldLockIcon,
  UsersIcon,
} from "@/components/ui/icons"

export type Icono = ComponentType<{ className?: string; "aria-hidden"?: boolean }>

// Fotos de Unsplash (licencia libre para uso comercial); el crédito va en el pie de cada imagen.
export const FOTOS = {
  portada: {
    src: "https://images.unsplash.com/photo-1577896851231-70ef18881754?auto=format&fit=crop&w=1600&q=80",
    alt: "Niños conversan en su aula con su docente.",
    autor: "National Cancer Institute",
    perfil: "https://unsplash.com/@nci",
  },
  familias: {
    src: "https://images.unsplash.com/photo-1752652012592-8f618322a63c?auto=format&fit=crop&w=1600&q=80",
    alt: "Una madre y su hija revisan juntas el celular en casa.",
    autor: "Vitaly Gariev",
    perfil: "https://unsplash.com/@silverkblack",
  },
  docentes: {
    src: "https://images.unsplash.com/photo-1589206946274-929e4da3996b?auto=format&fit=crop&w=1600&q=80",
    alt: "Una docente acompaña a un estudiante que señala su cuaderno.",
    autor: "Ronald Felton",
    perfil: "https://unsplash.com/@ronfel",
  },
  directivos: {
    src: "https://images.unsplash.com/photo-1792489067821-d8206a8e9f59?auto=format&fit=crop&w=1600&q=80",
    alt: "Una funcionaria trabaja en su computador en una oficina luminosa.",
    autor: "Rodrigo Rodrigues",
    perfil: "https://unsplash.com/@wolfart32",
  },
  cierre: {
    src: "https://images.unsplash.com/photo-1589206946274-929e4da3996b?auto=format&fit=crop&w=1600&q=80",
    alt: "Una docente acompaña a un estudiante en el aula.",
    autor: "Ronald Felton",
    perfil: "https://unsplash.com/@ronfel",
  },
}

export type Foto = (typeof FOTOS)[keyof typeof FOTOS]

// Datos públicos: solinces.com («más de 15 años») y portal.colombiaevaluadora.co (versiones y certificaciones).
export const CIFRAS = [
  { valor: "+15", texto: "años de Solinces en tecnología para la educación" },
  { valor: "2014", texto: "año de la primera versión en las establecimientos educativos" },
  { valor: "2.0", texto: "Colombia Evaluadora 2.0, la versión de 2026" },
  { valor: "4", texto: "certificaciones ISO de seguridad y privacidad" },
]

export const PUBLICOS: {
  id: string
  titulo: string
  foto: keyof typeof FOTOS
  frase: string
  puntos: string[]
}[] = [
  {
    id: "familias",
    titulo: "Familias",
    foto: "familias",
    frase: "Todo lo del establecimiento de sus hijos, en el celular.",
    puntos: [
      "Inscripción y matrícula en línea",
      "Notas, boletines y asistencia al día",
      "Mensajes y avisos del establecimiento",
      "Documentos verificables con QR",
    ],
  },
  {
    id: "docentes",
    titulo: "Docentes",
    foto: "docentes",
    frase: "Menos papeleo, más tiempo para enseñar.",
    puntos: [
      "Planeador de clases y unidades",
      "Planilla de calificaciones",
      "Asistencia en dos toques, también sin conexión",
      "Observaciones de preescolar con ayuda de IA",
    ],
  },
  {
    id: "directivos",
    titulo: "Directivos",
    foto: "directivos",
    frase: "La información de cada sede, en un solo lugar.",
    puntos: [
      "Matrícula, cupos y cobertura",
      "Periodos, planes de estudio y horarios",
      "Informes, boletines y consolidados",
      "Indicadores para decidir a tiempo",
    ],
  },
]

export const MODULOS: { icono: Icono; titulo: string; texto: string }[] = [
  {
    icono: BuildingsIcon,
    titulo: "Establecimiento educativo",
    texto: "Sedes, jornadas, funcionarios y permisos por rol.",
  },
  { icono: UsersIcon, titulo: "Cobertura", texto: "Inscripción, matrícula, traslados y retiros." },
  {
    icono: NotebookIcon,
    titulo: "Planeador",
    texto: "Unidades, actividades y evaluación por criterios.",
  },
  {
    icono: ClipboardCheckIcon,
    titulo: "Calificaciones",
    texto: "Planillas, escalas de valoración y consolidados.",
  },
  {
    icono: CalendarDotsIcon,
    titulo: "Asistencia",
    texto: "Registro por sesión, calendario y seguimiento.",
  },
  { icono: ChartBarIcon, titulo: "Informes", texto: "Boletines en PDF y reportes en Excel." },
  {
    icono: ChatCircleTextIcon,
    titulo: "Comunicaciones",
    texto: "Mensajes, comunicados y notificaciones por correo.",
  },
  {
    icono: ListChecksIcon,
    titulo: "Gestión estudiantil",
    texto: "Convivencia, observador, PIAR y elecciones.",
  },
  {
    icono: IdentificationCardIcon,
    titulo: "Documentos con QR",
    texto: "Certificados, constancias y carnés verificables.",
  },
]

export const CERTIFICACIONES = [
  { norma: "ISO/IEC 27001", texto: "Gestión de la seguridad de la información." },
  { norma: "ISO/IEC 27017", texto: "Seguridad en servicios en la nube." },
  { norma: "ISO/IEC 27018", texto: "Protección de datos personales en la nube." },
  { norma: "ISO/IEC 27701", texto: "Gestión de la privacidad de la información." },
]

export const SERVICIOS: { icono: Icono; titulo: string; texto: string }[] = [
  {
    icono: GraduationCapIcon,
    titulo: "Entrenamiento docente",
    texto: "Jornadas virtuales para empezar desde el primer día.",
  },
  {
    icono: ChalkboardTeacherIcon,
    titulo: "Entrenamiento directivo",
    texto: "Para rectores, coordinadores y personal administrativo.",
  },
  {
    icono: ShieldLockIcon,
    titulo: "Soporte técnico",
    texto: "Acompañamiento por teléfono, correo y en sitio según su plan.",
  },
]

export const PASOS = [
  { titulo: "Datos", texto: "Del aspirante y de su acudiente." },
  { titulo: "Opciones de cupo", texto: "Grado y hasta 3 opciones." },
  { titulo: "Código al correo", texto: "Válido por 15 minutos." },
  { titulo: "Comprobante", texto: "Con el número de inscripción." },
]

// Redactadas con los informes (Cobertura §3.3, Adm. §12.4 y §13); pendientes de validar.
export const PREGUNTAS = [
  {
    q: "¿Necesito una cuenta para inscribir a un aspirante?",
    a: "No. La inscripción se confirma con un código que enviamos al correo del acudiente y vale 15 minutos. Al terminar recibe el comprobante con el número de inscripción.",
  },
  {
    q: "¿Cuántas opciones de cupo puedo elegir?",
    a: "Hasta 3, en orden de preferencia, de uno o de varios establecimientos.",
  },
  {
    q: "¿Cómo sé si un documento es auténtico?",
    a: "Escriba el código que aparece junto al QR del documento, o escanee el QR. Verá si es auténtico, si fue reemplazado por una versión más reciente o si fue anulado.",
  },
  {
    q: "Olvidé mi contraseña, ¿qué hago?",
    a: "Use ¿Olvidó su contraseña? con su número de documento. Si corresponde a una cuenta activa, le enviamos un enlace al correo registrado que vale 1 hora.",
  },
  {
    q: "¿Mi establecimiento puede usar Colombia Evaluadora?",
    a: "Sí. Escríbanos o llámenos y le mostramos la plataforma con los datos de su establecimiento educativo.",
  },
]

export const CONTACTO = {
  soporte: {
    telefono: "301 796 4226",
    href: "tel:+573017964226",
    horario: "Lunes a jueves de 7:30 a 18:00, viernes hasta las 17:00",
  },
  comercial: { telefono: "300 700 5599", href: "tel:+573007005599" },
  correo: "soportes@colombiaevaluadora.com",
  portal: "https://portal.colombiaevaluadora.co/",
}
