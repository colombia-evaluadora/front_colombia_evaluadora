import {
  BellIcon,
  BuildingsIcon,
  CalendarDotsIcon,
  ChatCircleTextIcon,
  ClipboardCheckIcon,
  FileTextIcon,
  GearIcon,
  VideoCameraIcon,
} from "@/components/ui/icons"

import type { CategoriaNotificacion, EstadoLectura } from "@/features/notificaciones/api/types"

export const CATEGORIA_LABELS: Record<CategoriaNotificacion, string> = {
  CHAT: "Chat",
  LLAMADAS: "Llamadas",
  PLANEADOR: "Planeador",
  ASISTENCIA: "Asistencia",
  INFORMES: "Informes",
  ESTABLECIMIENTO: "Establecimiento",
  GESTION_ESTUDIANTIL: "Gestión estudiantil",
  SISTEMA: "Sistema",
}

export const CATEGORIA_ICONS: Record<CategoriaNotificacion, typeof BellIcon> = {
  CHAT: ChatCircleTextIcon,
  LLAMADAS: VideoCameraIcon,
  PLANEADOR: CalendarDotsIcon,
  ASISTENCIA: ClipboardCheckIcon,
  INFORMES: FileTextIcon,
  ESTABLECIMIENTO: BuildingsIcon,
  GESTION_ESTUDIANTIL: BellIcon,
  SISTEMA: GearIcon,
}

/** Situación de la licencia de la instalación (S.15.AVI.1): Administrador y Administrador territorial. */
export const TIPO_LICENCIA = "LICENCIA_INSTALACION"

/**
 * Texto del enlace que algunas notificaciones muestran bajo el cuerpo (toda la fila abre
 * el `deepLink`; esto solo dice a dónde lleva). Los avisos de vencimiento de roles
 * (sso V579.11) llevan a Roles y permisos del funcionario.
 */
export const ENLACE_POR_TIPO: Record<string, string> = {
  ROL_POR_VENCER: "Abrir Roles y permisos",
  ROL_VENCIDO: "Abrir Roles y permisos",
  MATRICULA_INASISTENCIA: "Abrir Retirar",
  // W.19.CUE.4: los dos avisos del estudiante abren la pantalla del cuestionario.
  CUESTIONARIO_DISPONIBLE: "Abrir el cuestionario",
  CUESTIONARIO_RESULTADO_PUBLICADO: "Abrir el cuestionario",
  // M.3.AVI.1: mención, tema nuevo, cambio de equipo y sesión reprogramada o cancelada.
  ESPACIO_ACADEMICO: "Abrir el espacio",
  CUESTIONARIO_APROBADOS: "Abrir Registro de resultados",
  CUESTIONARIO_RECHAZADOS: "Abrir Registro de resultados",
  [TIPO_LICENCIA]: "Ver licencia ›",
}

/**
 * Etiqueta gris sobre el título ("Autorización pendiente · 08:30", prototipo M.1.CAM.4).
 * `AUTORIZACION_PENDIENTE` (sso #1004, categoría ESTABLECIMIENTO): un establecimiento pide
 * la autorización de tratamiento de datos; el cuerpo ya trae "Abrir Mi cuenta · Autorizar
 * ahora" y el deep link abre Mi cuenta › Autorizaciones.
 */
export const TIPO_AUTORIZACION_PENDIENTE = "AUTORIZACION_PENDIENTE"

/**
 * AVI.1 (Matrícula, Regla 74): el estudiante lleva 30 días calendario sin asistir (sso
 * fn_matricula_avisar_inasistencia_continua_interno). El deep link abre el Detalle de la
 * matrícula con `?accion=retirar`: Retirar se abre con la novedad de inasistencia.
 */
export const TIPO_MATRICULA_INASISTENCIA = "MATRICULA_INASISTENCIA"

/** Etiqueta de la primera línea del aviso en el portal («Comunicado · Hoy, 08:00»). */
export function etiquetaPortal(tipo: string): string {
  if (tipo === "CHAT_COMUNICADO") return "Comunicado"
  if (tipo.startsWith("CHAT_")) return "Mensaje"
  if (tipo.startsWith("PROCESO_")) return "Proceso"
  if (tipo === "AUTORIZACION_PENDIENTE") return "Autorización pendiente"
  if (tipo.startsWith("COMPLEMENTARIA_")) return "Postulación"
  if (tipo.startsWith("INSCRIPCION_")) return "Inscripción"
  return ETIQUETA_POR_TIPO[tipo] ?? "Aviso"
}

export const ETIQUETA_POR_TIPO: Record<string, string> = {
  [TIPO_AUTORIZACION_PENDIENTE]: "Autorización pendiente",
  [TIPO_MATRICULA_INASISTENCIA]: "Aviso del sistema",
  INFORME_DESACTUALIZADO: "Informe desactualizado",
  CIERRE_ACADEMICO: "Cierre académico",
  CUESTIONARIO_DISPONIBLE: "Cuestionario en línea",
  CUESTIONARIO_RESULTADO_PUBLICADO: "Cuestionario en línea",
  CUESTIONARIO_APROBADOS: "Cuestionario en línea",
  CUESTIONARIO_RECHAZADOS: "Cuestionario en línea",
  ESPACIO_ACADEMICO: "Espacio académico",
}

/** Tipos cuyo cuerpo es el enlace (se pinta como tal en lugar de la bajada normal). */
export const CUERPO_ES_ENLACE = new Set([TIPO_AUTORIZACION_PENDIENTE])

export const ESTADO_LECTURA_LABELS: Record<EstadoLectura, string> = {
  "no-leidas": "No leídas",
  leidas: "Leídas",
}

/** Días 1-7 del backend (domingo = 1) en el orden en que se muestran (lunes primero). */
export const DIAS_SEMANA: { value: number; label: string; corto: string }[] = [
  { value: 2, label: "Lunes", corto: "L" },
  { value: 3, label: "Martes", corto: "M" },
  { value: 4, label: "Miércoles", corto: "X" },
  { value: 5, label: "Jueves", corto: "J" },
  { value: 6, label: "Viernes", corto: "V" },
  { value: 7, label: "Sábado", corto: "S" },
  { value: 1, label: "Domingo", corto: "D" },
]
