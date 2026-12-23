import type { EstadoEvaluacion, FuncionEvaluacion, PestanaFicha, TipoEtapa } from "@/features/evaluacion-desempeno/api/types"
import { fecha } from "@/features/evaluacion-desempeno/lib/formato"

/**
 * Reglas puras de la ficha de la evaluación (D.2.FIC; informe, Secciones 10 a 12), compartidas con el mock: qué
 * pestañas recibe cada función según el estado, cuál es la etapa actual de una evaluación y qué le falta. El back las
 * calcula y las manda ya resueltas (contrato §4.1 y §4.2); el front no las recalcula, solo las muestra.
 */

// --- Límites de los formularios de la ficha (contrato §4.3 a §4.5) ------------------------------------------

export const COMPROMISO_MIN = 20
export const COMPROMISO_MAX = 500
export const EVIDENCIA_ESPERADA_MIN = 10
export const EVIDENCIA_ESPERADA_MAX = 300
export const OBSERVACIONES_DECISION_MIN = 10
export const OBSERVACIONES_DECISION_MAX = 500
export const DESCRIPCION_EVIDENCIA_MIN = 10
export const DESCRIPCION_EVIDENCIA_MAX = 500
export const MAX_ARCHIVOS_EVIDENCIA = 5
export const MAX_MB_ARCHIVO_EVIDENCIA = 10
/** Ejecutables y scripts: no se aceptan como evidencia (D.2.FIC.12). */
export const EXTENSIONES_PROHIBIDAS = ["exe", "bat", "cmd", "com", "msi", "scr", "sh", "ps1", "vbs", "js", "jar", "apk", "dll"]
export const OBSERVACIONES_EVALUADOR_MIN = 20
export const OBSERVACIONES_EVALUADOR_MAX = 2000
export const ACUERDOS_MAX = 1000
export const OBSERVACIONES_APOYO_MIN = 10
export const OBSERVACIONES_APOYO_MAX = 2000
export const OBSERVACIONES_EVALUADO_MAX = 1000

/** Extensión de un archivo en minúsculas (`acta.PDF` → `pdf`). */
export const extension = (nombre: string) => (nombre.includes(".") ? nombre.split(".").pop()!.toLowerCase() : "")

/** Un archivo de evidencia que no se acepta: ejecutable o de más de 10 MB. Devuelve el mensaje o null. */
export function problemaArchivoEvidencia(f: { name: string; size: number }): string | null {
  if (EXTENSIONES_PROHIBIDAS.includes(extension(f.name))) return `${f.name} es un ejecutable: no se acepta como evidencia.`
  if (f.size > MAX_MB_ARCHIVO_EVIDENCIA * 1024 * 1024) return `${f.name} supera los ${MAX_MB_ARCHIVO_EVIDENCIA} MB.`
  return null
}

// --- Pestañas -------------------------------------------------------------------------------------------------

const DESDE_VALORADA: EstadoEvaluacion[] = ["VALORADA", "NOTIFICADA", "EN_RECURSO", "EN_FIRME"]
const DESDE_NOTIFICADA: EstadoEvaluacion[] = ["NOTIFICADA", "EN_RECURSO", "EN_FIRME"]

/**
 * Pestañas de la ficha según la función y el estado (contrato §4.2). El apoyo no recibe Valoración ni Plan; la
 * Valoración preliminar la reciben el apoyo (para escribirla) y el evaluador (para leerla), y no aplica a rectores;
 * Notificación y Plan aparecen después de la valoración final (pregunta 14); el superior ve la Notificación desde
 * que la evaluación está Notificada (resuelve la apelación). Compromisos solo si el cronograma activa la etapa. El
 * evaluado (Mi evaluación, D.6) tiene siempre Valoración, Plan y Evaluaciones anteriores, nunca la Notificación.
 */
export function pestanasFicha(p: {
  funcion: FuncionEvaluacion
  estado: EstadoEvaluacion
  conCompromisos: boolean
  esRector: boolean
}): PestanaFicha[] {
  const base: PestanaFicha[] = ["RESUMEN", ...(p.conCompromisos ? (["COMPROMISOS"] as const) : []), "EVIDENCIAS", "SEGUIMIENTOS"]
  const valorada = DESDE_VALORADA.includes(p.estado)
  switch (p.funcion) {
    case "EVALUADOR":
      return [
        ...base,
        ...(p.esRector ? [] : (["VALORACION_PRELIMINAR"] as const)),
        "VALORACION",
        ...(valorada ? (["NOTIFICACION", "PLAN"] as const) : []),
      ]
    case "APOYO":
      return [...base, ...(p.esRector ? [] : (["VALORACION_PRELIMINAR"] as const))]
    case "SUPERIOR":
      return [...base, ...(DESDE_NOTIFICADA.includes(p.estado) ? (["NOTIFICACION"] as const) : [])]
    case "EVALUADO":
      return [...base, "VALORACION", "PLAN", "ANTERIORES"]
  }
}

// --- Etapa actual y pendientes --------------------------------------------------------------------------------

export interface EtapaRegla {
  id: number
  tipo: TipoEtapa
  nombre: string
  inicio: string
  fin: string
}

export interface SeguimientoRegla {
  etapaId: number
  registrado: boolean
}

export interface CompromisoRegla {
  estado: "EN_CONCERTACION" | "CONCERTADO" | "DEVUELTO"
  /** La evidencia esperada del compromiso ya se aportó. */
  evidenciaAportada: boolean
}

const porInicio = (a: EtapaRegla, b: EtapaRegla) => a.inicio.localeCompare(b.inicio) || a.id - b.id

/**
 * Etapa en que está una evaluación (columna «Etapa actual» y «Fecha límite» de D.2.LIS.1): En seguimiento, el primer
 * seguimiento ya iniciado que falta registrar (Juan Ramírez sigue en «Seguimiento II» aunque la etapa venció); si no
 * falta ninguno, la valoración final cuando ya empezó (Sandra Pineda), o la etapa en curso o la siguiente. Valorada,
 * Notificada o En recurso: Notificación y recursos. En firme, excluida o anulada: ninguna.
 */
export function etapaActual(estado: EstadoEvaluacion, etapas: EtapaRegla[], seguimientos: SeguimientoRegla[], hoy: string): EtapaRegla | null {
  const orden = [...etapas].sort(porInicio)
  if (estado === "VALORADA" || estado === "NOTIFICADA" || estado === "EN_RECURSO") {
    return orden.find((e) => e.tipo === "NOTIFICACION_RECURSOS") ?? null
  }
  if (estado !== "EN_SEGUIMIENTO") return null
  const registrado = (id: number) => seguimientos.some((s) => s.etapaId === id && s.registrado)
  const seguimiento = orden.find((e) => e.tipo === "SEGUIMIENTO" && e.inicio <= hoy && !registrado(e.id))
  if (seguimiento) return seguimiento
  const final = orden.find((e) => e.tipo === "VALORACION_FINAL")
  if (final && final.inicio <= hoy) return final
  return orden.find((e) => e.inicio <= hoy && hoy <= e.fin) ?? orden.find((e) => e.inicio > hoy) ?? null
}

/**
 * Plazo de la etapa actual: «hasta el 30/09/2026» o, si ya pasó, que venció. En seguimiento, una etapa vencida solo sigue
 * siendo la actual porque falta registrarla (ver `etapaActual`).
 */
export function plazoEtapa(p: { hasta: string; estado: EstadoEvaluacion; hoy: string }): string {
  if (p.hoy <= p.hasta) return `hasta el ${fecha(p.hasta)}`
  const vencio = `venció el ${fecha(p.hasta)}`
  return p.estado === "EN_SEGUIMIENTO" ? `${vencio} y está pendiente de registrar` : vencio
}

export type AccionEvaluacion = "ficha" | "seguimiento" | "evidencia" | "valoracion" | "anular" | "reasignar" | "autoridad"

/**
 * Acciones de la fila para el Administrador territorial (D.2.LIS.5): reasignar y anular por decisión de autoridad, sin
 * abrir la ficha. Si además tiene una función en el caso (superior jerárquico, o evaluador de un rector), también las de
 * esa función.
 */
export function accionesFilaTerritorial(funcion: FuncionEvaluacion | null): AccionEvaluacion[] {
  const propias: AccionEvaluacion[] =
    funcion === "SUPERIOR"
      ? ["ficha", "anular"]
      : funcion === "EVALUADOR" || funcion === "APOYO"
        ? ["ficha", "seguimiento", "evidencia", "valoracion", "anular"]
        : ["ficha"]
  return [...propias, "reasignar", "autoridad"]
}

/** «un seguimiento», «2 seguimientos»: el número en letras solo para uno (como «2 (un seguimiento y …)»). */
const cuenta = (n: number, uno: string, varios: string) => (n === 1 ? uno : `${n} ${varios}`)

/** `["a", "b", "c"]` → «a, b y c». */
export function enumerar(partes: string[]): string {
  if (partes.length <= 1) return partes[0] ?? ""
  return `${partes.slice(0, -1).join(", ")} y ${partes[partes.length - 1]}`
}

export interface Pendientes {
  cantidad: number
  /** «un seguimiento y una evidencia por aportar» (D.2.FIC.1); null sin pendientes. */
  detalle: string | null
}

/**
 * Lo que le falta a una evaluación (columna «Pendientes» y Resumen, D.2.LIS.1 y D.2.FIC.1). En seguimiento: los
 * seguimientos ya iniciados sin registrar, las evidencias esperadas de los compromisos concertados que aún no se
 * aportan y, si ya llegó a la valoración final, la valoración. Valorada: la notificación. En recurso: la decisión
 * del recurso. Los compromisos en concertación no cuentan: se deciden en su pestaña.
 */
export function pendientesEvaluacion(p: {
  estado: EstadoEvaluacion
  etapas: EtapaRegla[]
  seguimientos: SeguimientoRegla[]
  compromisos: CompromisoRegla[]
  hoy: string
}): Pendientes {
  if (p.estado === "VALORADA") return { cantidad: 1, detalle: "la notificación" }
  if (p.estado === "EN_RECURSO") return { cantidad: 1, detalle: "la decisión del recurso" }
  if (p.estado !== "EN_SEGUIMIENTO") return { cantidad: 0, detalle: null }

  const iniciadas = new Set(p.etapas.filter((e) => e.tipo === "SEGUIMIENTO" && e.inicio <= p.hoy).map((e) => e.id))
  const seguimientos = [...iniciadas].filter((id) => !p.seguimientos.some((s) => s.etapaId === id && s.registrado)).length
  const evidencias = p.compromisos.filter((c) => c.estado === "CONCERTADO" && !c.evidenciaAportada).length
  const valoracion = etapaActual(p.estado, p.etapas, p.seguimientos, p.hoy)?.tipo === "VALORACION_FINAL" ? 1 : 0

  const partes = [
    ...(seguimientos ? [cuenta(seguimientos, "un seguimiento", "seguimientos")] : []),
    ...(evidencias ? [cuenta(evidencias, "una evidencia por aportar", "evidencias por aportar")] : []),
    ...(valoracion ? ["la valoración final"] : []),
  ]
  const cantidad = seguimientos + evidencias + valoracion
  return { cantidad, detalle: cantidad ? enumerar(partes) : null }
}

// --- Textos ---------------------------------------------------------------------------------------------------

/** Función entre paréntesis tras el nombre: «Martha López (evaluador)», «Carmen Medina (apoyo)» (D.2.FIC.2 y 3). */
export const FUNCION_CORTA: Record<FuncionEvaluacion, string> = {
  EVALUADOR: "evaluador",
  APOYO: "apoyo",
  SUPERIOR: "superior jerárquico",
  EVALUADO: "evaluado",
}

/** «Martha López · Evaluador» (campo «Aportada por» de D.2.FIC.12). */
export const FUNCION_TITULO: Record<FuncionEvaluacion, string> = {
  EVALUADOR: "Evaluador",
  APOYO: "Apoyo del evaluador",
  SUPERIOR: "Superior jerárquico",
  EVALUADO: "Evaluado",
}

/** «Martha López (evaluador)»: quién propuso un compromiso o aportó una evidencia. */
export const autoria = (a: { nombre: string; funcion: FuncionEvaluacion }) => `${a.nombre} (${FUNCION_CORTA[a.funcion]})`

/** Competencias de una evidencia en una línea («Gestión académica; Comunicación», D.2.FIC.3). */
export const nombresCompetencias = (e: { competencias: { nombre: string }[] }) => e.competencias.map((c) => c.nombre).join("; ")
