import type { ConsultaCreacion } from "@/lib/cupo-licencia"

export type OperacionCreacion = "crear" | "convertir"

export const TITULO_BLOQUEO: Record<OperacionCreacion, string> = {
  crear: "No se puede crear el establecimiento",
  convertir: "No se puede convertir la sede en establecimiento",
}

const fechaCorta = (iso: string) => iso.slice(0, 10).split("-").reverse().join("/")

/** Parte del mensaje que va en negrita: la fecha en que venció la licencia o el cupo usado. */
export function resaltadoBloqueoCreacion(consulta: ConsultaCreacion): string | null {
  if (consulta.permitida) return null
  if (consulta.motivo === "CUPO_COMPLETO") return `${consulta.cupoUtilizado} de ${consulta.cupoContratado}`
  if (consulta.motivo === "VENCIDA" && consulta.fechaFin) return fechaCorta(consulta.fechaFin)
  return null
}

/** Mensajes literales del Servicio de Licencias, Sección 8 (E.1.EST.4 a 4g y E.2.MOV.2a). */
export function mensajeBloqueoCreacion(consulta: ConsultaCreacion, esSuperadmin: boolean): string | null {
  if (consulta.permitida) return null
  switch (consulta.motivo) {
    case "CUPO_COMPLETO": {
      const cupo = `Alcanzó el cupo de establecimientos contratado (${consulta.cupoUtilizado} de ${consulta.cupoContratado}).`
      return esSuperadmin
        ? `${cupo} Para ampliarlo, use Solicitar ampliación en Licencia.`
        : `${cupo} Para ampliarlo, solicítelo al Superadministrador.`
    }
    case "VENCIDA":
      return `La licencia venció el ${consulta.fechaFin ? fechaCorta(consulta.fechaFin) : ""}. No se pueden crear establecimientos; los existentes siguen funcionando. Comuníquese con SOLINCES para renovarla.`
    case "SUSPENDIDA":
      return "La licencia está suspendida. No se pueden crear establecimientos; los existentes siguen funcionando. Comuníquese con SOLINCES."
    case "SIN_CONEXION":
      return "No hay conexión con el servicio de licencias. Intente crear el establecimiento cuando se restablezca."
    case "NO_VALIDA":
      return "No se pudo validar la licencia de esta instalación. Se registró el incidente. Comuníquese con SOLINCES."
    case "RESPALDO":
      return esSuperadmin
        ? "Este es un entorno de respaldo y no puede crear establecimientos. Para operar desde aquí, solicite una migración al personal técnico."
        : "Este es un entorno de respaldo y no puede crear establecimientos. Use el entorno de producción."
    default:
      return null
  }
}
