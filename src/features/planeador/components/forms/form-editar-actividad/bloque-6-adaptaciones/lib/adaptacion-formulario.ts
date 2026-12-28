import { fileTooLarge, invalidFileType } from "@/lib/forms/messages"
import type { TipoAdaptacionOption } from "@/features/planeador/api/query/catalogos-lista-valor"
import type { Adaptacion } from "@/features/planeador/api/types/actividad"
import type { SugerenciaPiar } from "@/features/planeador/components/forms/form-editar-actividad/bloque-6-adaptaciones/components/sugerencias-piar"

// Formatos de la plantilla de adaptación (documentos, no multimedia).
export const ADAPTACION_ARCHIVO_ACCEPT = ".pdf,.doc,.docx,.jpg,.jpeg,.png"
export const ADAPTACION_ARCHIVO_MIME_ACCEPT = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "image/jpeg",
  "image/png",
]
export const ADAPTACION_ARCHIVO_MAX_BYTES = 10 * 1024 * 1024

/** Motivo por el que el archivo de plantilla se rechaza en el picker, o `null` si es válido. */
export function errorArchivoAdaptacion(file: { type: string; size: number }): string | null {
  if (!ADAPTACION_ARCHIVO_MIME_ACCEPT.includes(file.type)) {
    return invalidFileType("PDF, Word (.doc/.docx), JPG o PNG")
  }
  if (file.size > ADAPTACION_ARCHIVO_MAX_BYTES) return fileTooLarge(ADAPTACION_ARCHIVO_MAX_BYTES / (1024 * 1024), file.size)
  return null
}

/** Sin protocolo (`http`/`https`) no sirve como enlace. */
export function esUrlValida(value: string): boolean {
  try {
    const url = new URL(value)
    return url.protocol === "http:" || url.protocol === "https:"
  } catch {
    return false
  }
}

/** Adaptación nueva: arranca con el tipo predeterminado de Listas valor. */
export function adaptacionNueva(tipoPredeterminado: string): Adaptacion {
  return {
    tipo: tipoPredeterminado,
    especificacionTipo: "",
    descripcion: "",
    versionModificada: "no",
    versionModificadaRef: "",
    nombrePlantilla: "",
    aplicaA: "Estudiantes específicos",
    estudiantesIds: [],
    archivos: [],
  }
}

/** Adaptación precargada desde un ajuste del PIAR. */
export function adaptacionDesdeSugerencia(s: SugerenciaPiar, tipos: TipoAdaptacionOption[]): Adaptacion {
  // El back puede mandar el `VALOR` o el `NOMBRE` de la lista: se resuelve contra la lista servida.
  const tipo = tipos.find((t) => t.tipo === s.tipo_adaptacion || t.nombre === s.tipo_adaptacion)?.tipo
  return {
    piarAjusteIds: [s.fk_tpiar_ajuste],
    tipo: tipo ?? s.tipo_adaptacion,
    especificacionTipo: s.especificacion ?? "",
    descripcion: s.descripcion,
    versionModificada: "no",
    versionModificadaRef: "",
    nombrePlantilla: "",
    aplicaA: "Estudiantes específicos",
    estudiantesIds: [s.fk_tmatricula],
    archivos: [],
  }
}

/** BL6.4: aviso de que la adaptación ya tiene registros de aplicación y no se puede quitar. */
export function mensajeRegistroAplicacion(
  index: number,
  tipoEtiqueta: string,
  registros: { matriculaId: number; estado: string; fecha?: string | null }[] | undefined,
  matriculas: { id: number; nombre: string }[],
): string | null {
  if (!registros?.length) return null
  const detalle = registros
    .map(
      (r) =>
        `${matriculas.find((m) => m.id === r.matriculaId)?.nombre ?? "un estudiante"} (${r.estado}${r.fecha ? `, ${r.fecha.split("-").reverse().join("/")}` : ""})`,
    )
    .join("; ")
  return `Adaptación ${index + 1} · ${tipoEtiqueta} ya tiene un registro de aplicación de ${detalle}. Para cambiarla, corrija ese registro en Seguimiento de adaptaciones, que conserva la trazabilidad.`
}
