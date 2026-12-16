import type { AsignaturaInforme, FilaInforme } from "@/features/academic-management/reports/api/types"
import type { AdscripcionNota, FilaPlanillaExterna } from "@/features/academic-management/reports/api/types/externa"
import type { ColumnaAsignatura } from "@/features/academic-management/reports/utils/agrupar-filas"
import { formatNota } from "@/features/academic-management/reports/utils/formato-nota"

export const MAX_SOPORTE_MB = 10
export const MIN_TEXTO_EXTERNA = 10
export const MAX_TEXTO_EXTERNA = 500
export const TEXTO_PENDIENTE_ADSCRIPCION = "Pendiente de notas de adscripción"

const PREFIJO_EXTERNA = /^Externa\s+—\s+/
const EXTENSIONES_SOPORTE = /\.(pdf|jpe?g|png)$/i

export const claveFilaExterna = (fila: { matriculaId: number; asignaturaId: number }) =>
  `${fila.matriculaId}|${fila.asignaturaId}`

export function institucionDeEtiqueta(etiqueta: string): string {
  return etiqueta.replace(PREFIJO_EXTERNA, "").trim()
}

export function validarArchivoSoporte(archivo: { name: string; size: number; type: string }): string | null {
  const tipoValido = archivo.type === "application/pdf" || archivo.type.startsWith("image/") || EXTENSIONES_SOPORTE.test(archivo.name)
  if (!tipoValido) return `${archivo.name}: el soporte debe ser un PDF o una imagen.`
  if (archivo.size > MAX_SOPORTE_MB * 1024 * 1024) return `${archivo.name}: pesa más de ${MAX_SOPORTE_MB} MB.`
  return null
}

/** Opcional: vacío es válido; con texto, 10 a 500 caracteres. */
export function errorTextoExterno(texto: string, { obligatorio }: { obligatorio: boolean }): string | null {
  const largo = texto.trim().length
  if (largo === 0) return obligatorio ? "Es obligatorio." : null
  if (largo < MIN_TEXTO_EXTERNA || largo > MAX_TEXTO_EXTERNA) {
    return `Debe tener entre ${MIN_TEXTO_EXTERNA} y ${MAX_TEXTO_EXTERNA} caracteres.`
  }
  return null
}

export interface FormatoNotaExterna {
  notaMaxima: number | null
  notaMinima?: number | null
  decimales: number | null
  esNumerico?: boolean
}

export function parsearNotaExterna(texto: string): number | null {
  const limpio = texto.trim().replace(",", ".")
  if (limpio === "") return null
  const valor = Number(limpio)
  return Number.isFinite(valor) ? valor : null
}

export function errorNotaExterna(texto: string, formato: FormatoNotaExterna): string | null {
  if (texto.trim() === "") return "Es obligatoria."
  const valor = parsearNotaExterna(texto)
  if (valor == null) return "Escriba un número."
  const minima = formato.notaMinima ?? 0
  if (valor < minima) return minima === 0 ? "No puede ser negativa." : `No puede ser menor a ${minima}.`
  if (formato.notaMaxima != null && valor > formato.notaMaxima) return `No puede superar ${formato.notaMaxima}.`
  const decimales = texto.trim().replace(",", ".").split(".")[1]?.length ?? 0
  if (formato.decimales != null && decimales > formato.decimales) {
    return formato.decimales === 0 ? "Sin decimales." : `Máximo ${formato.decimales} decimal${formato.decimales === 1 ? "" : "es"}.`
  }
  return null
}

export function formatoExternaLegible(fila: FormatoNotaExterna): string {
  if (fila.esNumerico === false) return "Cualitativo"
  if (fila.notaMaxima == null) return "Numérico"
  return `Numérico de ${formatNota(fila.notaMinima ?? 0)} a ${formatNota(fila.notaMaxima)}`
}

export interface BorradorExterna {
  nota: string
  /** Id de la valoración elegida en un área cualitativa; "" si no hay. */
  valoracionId: string
  archivo: File | null
  /** `pk_tarchivo` del soporte ya subido: un reintento no lo vuelve a subir. */
  archivoId: number | null
  observacion: string
}

export const BORRADOR_VACIO: BorradorExterna = { nota: "", valoracionId: "", archivo: null, archivoId: null, observacion: "" }

export const borradorTieneDatos = (b: BorradorExterna) =>
  b.nota.trim() !== "" || b.valoracionId !== "" || b.archivo != null || b.observacion.trim() !== ""

export interface ErroresExterna {
  nota?: string
  valoracion?: string
  soporte?: string
  observacion?: string
}

export function erroresBorrador(formato: FormatoNotaExterna, b: BorradorExterna): ErroresExterna {
  const errores: ErroresExterna = {}
  if (formato.esNumerico === false) {
    if (b.valoracionId === "") errores.valoracion = "Seleccione una valoración."
  } else {
    const nota = errorNotaExterna(b.nota, formato)
    if (nota) errores.nota = nota
  }
  if (!b.archivo) errores.soporte = "El soporte es obligatorio."
  const observacion = errorTextoExterno(b.observacion, { obligatorio: false })
  if (observacion) errores.observacion = observacion
  return errores
}

export function textoNotaExterna(fila: Pick<FilaPlanillaExterna, "esNumerico" | "nota" | "valoracion">): string {
  if (fila.esNumerico) return fila.nota != null ? formatNota(fila.nota) : "—"
  return fila.valoracion ?? "—"
}

export interface CeldaAdscripcionTexto {
  tipo: "nota" | "pendiente" | "vacia"
  texto: string
}

export function celdaAdscripcion(nota: AdscripcionNota | undefined, esFinal = false): CeldaAdscripcionTexto {
  if (!nota) return { tipo: "vacia", texto: "—" }
  if (esFinal) return nota.resultadoFinal ? { tipo: "nota", texto: nota.resultadoFinal } : { tipo: "vacia", texto: "—" }
  if (nota.notaHomologada == null && !nota.valoracionNombre) {
    return { tipo: "pendiente", texto: nota.estadoNota ?? TEXTO_PENDIENTE_ADSCRIPCION }
  }
  const partes = [nota.valoracionNombre, nota.notaHomologada != null ? formatNota(nota.notaHomologada) : null]
  return { tipo: "nota", texto: partes.filter(Boolean).join(" · ") }
}

export interface GrupoAdscripcion {
  titulo: string
  columnas: { asignaturaId: number; nombre: string }[]
}

export function agruparAdscripcion(listas: (AdscripcionNota[] | undefined)[]): GrupoAdscripcion[] {
  const grupos = new Map<string, Map<number, string>>()
  for (const nota of listas.flat()) {
    if (!nota || nota.asignaturaId == null) continue
    const titulo = nota.titulo ?? "Adscripción"
    const columnas = grupos.get(titulo) ?? new Map<number, string>()
    columnas.set(nota.asignaturaId, nota.asignatura ?? String(nota.asignaturaId))
    grupos.set(titulo, columnas)
  }
  return [...grupos].map(([titulo, columnas]) => ({
    titulo,
    columnas: [...columnas]
      .map(([asignaturaId, nombre]) => ({ asignaturaId, nombre }))
      .sort((a, b) => a.nombre.localeCompare(b.nombre, "es")),
  }))
}

/** La fila Final toma el resultado anual del área; las demás, la nota del período evaluativo de la fila. */
export function notaAdscripcion(
  notas: AdscripcionNota[] | undefined,
  asignaturaId: number,
  fila: Pick<FilaInforme, "modoPeriodo" | "periodoId">,
): AdscripcionNota | undefined {
  const delArea = notas?.filter((n) => n.asignaturaId === asignaturaId)
  return fila.modoPeriodo === "final"
    ? delArea?.find((n) => n.resultadoFinal)
    : delArea?.find((n) => n.periodoId === fila.periodoId)
}

export interface GrupoExterno {
  institucion: string
  columnas: ColumnaAsignatura[]
}

/** Las áreas externas salen de la planilla (también las aún sin registrar) y de la marca «Externa — …» de las celdas. */
export function agruparExternas(filas: FilaInforme[], planilla: FilaPlanillaExterna[]): GrupoExterno[] {
  const grupos = new Map<string, Map<number, ColumnaAsignatura>>()
  const agregar = (institucion: string, columna: ColumnaAsignatura) => {
    const columnas = grupos.get(institucion) ?? new Map<number, ColumnaAsignatura>()
    if (!columnas.has(columna.id)) columnas.set(columna.id, columna)
    grupos.set(institucion, columnas)
  }
  const ordenDe = new Map<number, number>()
  for (const asignatura of filas.flatMap((f) => f.asignaturas)) ordenDe.set(asignatura.asignaturaId, asignatura.orden)

  for (const fila of planilla) {
    agregar(fila.institucion ?? "Institución externa", {
      id: fila.asignaturaId,
      abreviacion: fila.abreviacion ?? fila.asignatura.slice(0, 3).toUpperCase(),
      nombre: fila.asignatura,
      orden: ordenDe.get(fila.asignaturaId) ?? 0,
    })
  }
  for (const asignatura of filas.flatMap((f) => f.asignaturas)) {
    if (!asignatura.externa) continue
    agregar(institucionDeEtiqueta(asignatura.externa), {
      id: asignatura.asignaturaId,
      abreviacion: asignatura.abreviacion,
      nombre: asignatura.nombre,
      orden: asignatura.orden,
    })
  }
  return [...grupos].map(([institucion, columnas]) => ({
    institucion,
    columnas: [...columnas.values()].sort((a, b) => a.orden - b.orden),
  }))
}

export function esNotaExterna(asignatura: AsignaturaInforme | undefined): boolean {
  return asignatura?.externa != null
}
