import { format, parseISO, subHours } from "date-fns"

import type {
  EstadoLicencia,
  Licencia,
  ModalidadAlojamiento,
} from "@/features/administration/licencia/api/types"

export const ESTADO_LABEL: Record<EstadoLicencia, string> = {
  PENDIENTE_ACTIVACION: "Pendiente de activación",
  PROGRAMADA: "Programada",
  VIGENTE: "Vigente",
  VENCIDA: "Vencida",
  SUSPENDIDA: "Suspendida",
  NO_VALIDA: "No válida",
}

export const ESTADO_COLOR = {
  PENDIENTE_ACTIVACION: "warning",
  PROGRAMADA: "neutral",
  VIGENTE: "success",
  VENCIDA: "destructive",
  SUSPENDIDA: "warning",
  NO_VALIDA: "destructive",
} as const satisfies Record<EstadoLicencia, string>

export const MODALIDAD_LABEL: Record<ModalidadAlojamiento, string> = {
  ADMINISTRADO_SOLINCES: "Alojamiento administrado por SOLINCES",
  INFRAESTRUCTURA_CLIENTE: "Infraestructura del cliente",
}

export const formatFecha = (iso: string) => format(parseISO(iso), "dd/MM/yyyy")
export const formatFechaHora = (iso: string) => format(parseISO(iso), "dd/MM/yyyy HH:mm")

export function cupoDisponible(l: Licencia) {
  return Math.max(0, l.cupoContratado - l.cupoUtilizado - l.cupoEnTramite)
}

export function porcentajeUso(l: Licencia) {
  return l.cupoContratado > 0 ? Math.round((l.cupoUtilizado / l.cupoContratado) * 100) : 0
}

export function sinConexionProlongada(l: Licencia, ahora = new Date()) {
  return !l.conectado && l.ultimaComunicacion != null && parseISO(l.ultimaComunicacion) < subHours(ahora, 24)
}

export interface AvisoLicencia {
  variante: "destructive" | "warning"
  texto: string
  /** Las dos líneas del aviso en Inicio: qué pasa y su efecto. */
  titulo: string
  efecto: string
}

/** Avisos fijos de la Sección 7.4, en el orden en que restringen la creación. */
export function avisosLicencia(l: Licencia, esSuperadmin: boolean, ahora = new Date()): AvisoLicencia[] {
  const avisos: AvisoLicencia[] = []
  if (l.estado === "NO_VALIDA") {
    avisos.push({
      variante: "destructive",
      texto: "No se pudo validar la licencia de esta instalación. Se registró el incidente. Comuníquese con SOLINCES.",
      titulo: "No se pudo validar la licencia de esta instalación",
      efecto: "No se pueden crear establecimientos. Comuníquese con SOLINCES.",
    })
  }
  if (l.estado === "SUSPENDIDA") {
    avisos.push({
      variante: "warning",
      texto: "La licencia está suspendida. No se pueden crear establecimientos; los existentes siguen funcionando. Comuníquese con SOLINCES.",
      titulo: "La licencia está suspendida",
      efecto: "No se pueden crear establecimientos. Comuníquese con SOLINCES.",
    })
  }
  if (l.estado === "VENCIDA" && l.fechaFin) {
    const vencio = `La licencia venció el ${formatFecha(l.fechaFin)}`
    avisos.push({
      variante: "destructive",
      texto: `${vencio}. No se pueden crear establecimientos; los existentes siguen funcionando. Comuníquese con SOLINCES para renovarla.`,
      titulo: vencio,
      efecto: "No se pueden crear establecimientos hasta que se renueve.",
    })
  }
  if (sinConexionProlongada(l, ahora)) {
    avisos.push({
      variante: "warning",
      texto: "No hay conexión con el servicio de licencias desde hace más de 24 horas. Los establecimientos existentes siguen funcionando; no se pueden crear nuevos hasta que se restablezca.",
      titulo: "No hay conexión con el servicio de licencias",
      efecto: "No se pueden crear establecimientos hasta que se restablezca.",
    })
  }
  if (l.cupoContratado > 0 && l.cupoUtilizado >= l.cupoContratado) {
    const alcanzado = `Alcanzó el cupo de establecimientos contratado (${l.cupoUtilizado} de ${l.cupoContratado})`
    avisos.push({
      variante: "warning",
      texto: esSuperadmin
        ? `${alcanzado}. Para ampliarlo, use Solicitar ampliación en Licencia.`
        : `${alcanzado}. La ampliación la solicita el Administrador.`,
      titulo: alcanzado,
      efecto: "No se pueden crear establecimientos hasta que se amplíe.",
    })
  }
  return avisos
}
