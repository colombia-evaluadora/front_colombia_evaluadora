import type { Actividad } from "@/features/planeador/api/types/actividad"
import type {
  CalificacionEstudiante,
  EstadoAprobacion,
  EstadoResultado,
  NotaCriterio,
} from "@/features/planeador/api/types/calificacion"
import { itemsPonderables, porcentajeFinal } from "@/features/planeador/api/types/calificacion"

export const APROBACION: Record<EstadoAprobacion, { etiqueta: string; color: "warning" | "success" | "destructive" }> = {
  SIN_ENVIAR: { etiqueta: "Sin enviar", color: "warning" },
  PENDIENTE: { etiqueta: "Pendiente de aprobación", color: "warning" },
  APROBADO: { etiqueta: "Aprobado", color: "success" },
  RECHAZADO: { etiqueta: "Rechazado", color: "destructive" },
}

interface ColumnaDescribible {
  titulo: string
  criterioId: number
  etiquetaValor: (nota: NotaCriterio | undefined) => string
}

/** El criterio que cambió entre dos capturas, con su valor anterior y el nuevo. */
export function describirCambioCriterio(
  columnas: ColumnaDescribible[],
  antes: NotaCriterio[],
  despues: NotaCriterio[],
): { criterio: string; anterior: string; nuevo: string } | null {
  for (const c of columnas) {
    const anterior = c.etiquetaValor(antes.find((n) => n.criterioId === c.criterioId))
    const nuevo = c.etiquetaValor(despues.find((n) => n.criterioId === c.criterioId))
    if (anterior !== nuevo) return { criterio: c.titulo, anterior, nuevo }
  }
  return null
}

/** «Criterio (valor), …» de lo capturado, para la confirmación de eliminar. */
export function detalleCapturado(columnas: ColumnaDescribible[], notas: NotaCriterio[]): string {
  return columnas
    .flatMap((c) => {
      const nota = notas.find((n) => n.criterioId === c.criterioId)
      return nota ? [`${c.titulo} (${c.etiquetaValor(nota)})`] : []
    })
    .join(", ")
}

export const esSoloLectura = (e: CalificacionEstudiante) =>
  e.cursando === false || e.homologada === true || e.pendienteNivelacion === true

export function etiquetaEstadoResultado(estado: EstadoResultado | undefined): string {
  if (estado === "NO_PRESENTO") return "No presentó"
  if (estado === "NO_ASISTIO_JUSTIFICADA") return "No asistido · Justificada"
  if (estado === "NO_ASISTIO_NO_JUSTIFICADA") return "No asistido · No justificada"
  return "Sin estado"
}

/** «% · nota» actual del estudiante (lo que quedaría sin resultado al eliminar). */
export function valorActualEstudiante(estudiante: CalificacionEstudiante, actividad: Actividad): string {
  const porcentaje = estudiante.calificacion ?? porcentajeFinal(estudiante.notas, itemsPonderables(actividad))
  if (porcentaje == null) return ""
  return estudiante.notaHomologada != null
    ? `${porcentaje} % · ${estudiante.notaHomologada.toFixed(1).replace(".", ",")}`
    : `${porcentaje} %`
}
