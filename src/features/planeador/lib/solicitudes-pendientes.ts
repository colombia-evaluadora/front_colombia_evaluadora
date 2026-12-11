import { agruparPorSesion } from "@/features/academic-management/asistencia/api/query/use-aprobaciones-asistencia-query"
import type { SolicitudPendiente } from "@/features/planeador/api/types/aprobacion"
import { tipoLegibleSolicitud } from "@/features/planeador/lib/aprobacion-recuperacion"

export const TIPO_CORRECCION_ASISTENCIA = "CORRECCION_ASISTENCIA"
export const TIPO_CORRECCION_RESULTADO = "CORRECCION_RESULTADO"
export const TIPO_CORRECCION_OBSERVACION = "CORRECCION_OBSERVACION"
export const PREFIJO_RECUPERACION = "RECUPERACION_"

export type DestinoRevision =
  | {
      tipo: "asistencia"
      grupo: number
      fecha: string | undefined
      registro: "diaria" | "clase"
      asignatura: number | undefined
      formativa: number | undefined
    }
  | { tipo: "solicitud"; pkSolicitud: number }

export interface FilaAviso {
  clave: string
  responsable: string
  actividad: string
  grupo: string
  asignatura: string
  tipo: string
  /** yyyy-MM-dd */
  fecha: string
  destino: DestinoRevision
}

export function fechaCorta(iso: string | null | undefined): string {
  return iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : ""
}

export function esRecuperacion(tipo: string): boolean {
  return tipo.startsWith(PREFIJO_RECUPERACION)
}

export function etiquetaTipoSolicitud(
  s: Pick<SolicitudPendiente, "tipo" | "tipoNombre" | "lotePorDecidir" | "loteTotal"> & {
    origen?: Pick<SolicitudPendiente["origen"], "tabla_objeto">
  },
): string {
  if (s.tipo === TIPO_CORRECCION_RESULTADO && s.origen?.tabla_objeto === "TCUESTIONARIO_RESULTADO") return "Cuestionario"
  if (s.tipo === TIPO_CORRECCION_RESULTADO) return "Corrección de un resultado"
  if (s.tipo === TIPO_CORRECCION_OBSERVACION) return "Corrección de una observación"
  if (s.tipo === TIPO_CORRECCION_ASISTENCIA) return "Corrección de asistencia"
  if (esRecuperacion(s.tipo)) return `Recuperación · ${s.lotePorDecidir} de ${s.loteTotal} por decidir`
  return s.tipoNombre
}

/** Tipo de la cabecera de la revisión: el de recuperación nombra la modalidad, sin el avance del lote. */
export function tipoCabecera(tipo: string, tipoNombre: string): string {
  return esRecuperacion(tipo) ? tipoLegibleSolicitud(tipo, tipoNombre) : etiquetaTipoSolicitud({ tipo, tipoNombre, lotePorDecidir: 0, loteTotal: 0 })
}

function masAntigua(a: string, b: string): string {
  return a <= b ? a : b
}

/** Lo que el coordinador puede decidir: asistencia por sesión, lo demás por lote; la más antigua primero. */
export function agruparSolicitudes(solicitudes: SolicitudPendiente[]): FilaAviso[] {
  const decidibles = solicitudes.filter((s) => s.estado === "PENDIENTE" && s.puedeResolver)
  const asistencia = decidibles.filter((s) => s.tipo === TIPO_CORRECCION_ASISTENCIA)
  const sesiones = agruparPorSesion(asistencia.map((s) => s.origen))

  const filasAsistencia = sesiones.map((sesion): FilaAviso => {
    const fechas = sesion.solicitudes.map((x) => x.fecha_solicitud.slice(0, 10))
    return {
      clave: `sesion-${sesion.clave}`,
      responsable: sesion.solicitante ?? "Sin registro",
      actividad: `Sesión de asistencia del ${fechaCorta(sesion.fecha)}`,
      grupo: sesion.grupo,
      asignatura: sesion.solicitudes[0]?.asignatura ?? "",
      tipo: etiquetaTipoSolicitud({ tipo: TIPO_CORRECCION_ASISTENCIA, tipoNombre: "", lotePorDecidir: 0, loteTotal: 0 }),
      fecha: fechas.reduce(masAntigua),
      destino: {
        tipo: "asistencia",
        grupo: sesion.fkGrupo,
        fecha: sesion.fecha ?? undefined,
        registro: sesion.diaria ? "diaria" : "clase",
        asignatura: sesion.fkAsignatura ?? undefined,
        formativa: sesion.fkActividad ?? undefined,
      },
    }
  })

  const lotes = new Map<number, SolicitudPendiente>()
  for (const s of decidibles.filter((x) => x.tipo !== TIPO_CORRECCION_ASISTENCIA)) {
    const previa = lotes.get(s.lote)
    if (!previa || s.fechaSolicitud < previa.fechaSolicitud) lotes.set(s.lote, s)
  }
  const filasLote = [...lotes.values()].map(
    (s): FilaAviso => ({
      clave: `lote-${s.lote}`,
      responsable: s.solicitante ?? "Sin registro",
      actividad: s.actividad ?? "",
      grupo: s.grupo,
      asignatura: s.asignatura ?? "",
      tipo: etiquetaTipoSolicitud(s),
      fecha: s.fechaSolicitud,
      destino: { tipo: "solicitud", pkSolicitud: s.pkSolicitud },
    }),
  )

  return [...filasAsistencia, ...filasLote].sort((a, b) => a.fecha.localeCompare(b.fecha))
}
