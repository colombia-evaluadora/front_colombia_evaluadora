/**
 * Calificaciones de una actividad. Una fila por estudiante del grupo: la
 * asistencia a la fecha de la actividad y, si es evaluativa, las notas por
 * criterio de la rúbrica.
 *
 * El porcentaje final del estudiante es la suma de sus notas por criterio
 * ponderadas por `criterio.ponderacion` (que ya está en `Actividad.rubrica`).
 * Lo que la UI muestra en la columna NOTA es ese número; "Agregar" es el
 * placeholder cuando todavía no se cargó ninguna nota.
 */

import type { Actividad, Nivel } from "@/features/planeador/api/types/actividad"

/** Estado posible de la asistencia a la fecha de la actividad. `"sin-
 *  registrar"` es el real confirmado: "Los campos de asistencia vienen
 *  todos NULL si no hay registro ese día — no es un error" (colección
 *  Postman, 7.8) — la asistencia se toma en otro módulo, así que llegar acá
 *  sin registro todavía es la normalidad, no una falla. */
export type EstadoAsistencia = "asistio" | "llego-tarde" | "no-asistio" | "sin-registrar"

export type Estudiante = {
  id: number
  nombres: string
  apellidos: string
}

/** Regla 62: estado del resultado, ya resuelto por el backend
 *  (`estado_resultado`). No asistido sale de la asistencia, no se marca a mano. */
export type EstadoResultado =
  | "PENDIENTE"
  | "CALIFICADO"
  | "NO_PRESENTO"
  | "NO_ASISTIO_JUSTIFICADA"
  | "NO_ASISTIO_NO_JUSTIFICADA"

export type Asistencia = {
  estado: EstadoAsistencia
  /** Regla 73: hay excusa (archivo de soporte) ese día, cargada en el
   *  módulo de Asistencia. El Planeador solo la refleja. */
  justificada: boolean
  /** Texto libre cuando el estado es "llego-tarde" o "no-asistio". */
  justificacion?: string
  /** Adjuntos que justifican la inasistencia/llegada tarde (badge con el
   * conteo en la UI). */
  adjuntos: number
  /** `FK_SOPORTE_ARCHIVO` del registro -- para poder ver el adjunto ya
   *  cargado (`useArchivoViewUrl`). `null`/`undefined` si no hay soporte. */
  fkSoporteArchivo?: number | null
}

/** Nota del estudiante en un criterio específico. */
export type NotaCriterio = {
  criterioId: number
  /** 0-100. Sin nota hasta que se ingrese (undefined). */
  valor?: number
  /** `pk` del nivel elegido (rúbrica / escala cualitativa) — el id real que
   *  exige el backend al calificar (`PK_NIVEL`). No aplica a lista de cotejo
   *  ni a un valor numérico puro, que se resuelven solo con `valor`. */
  nivelId?: number
}

/** Calificación completa de un estudiante en una actividad. */
export type CalificacionEstudiante = Estudiante & {
  /** `FK_TMATRICULA` -- distinto de `id` (`PK_TACTIVIDAD_ESTUDIANTE`, el que
   *  pide calificar/observar). Hace falta aparte para poder tomar asistencia
   *  desde acá (`POST /asistencias/registrar` exige la matrícula, no la
   *  actividad-estudiante). `undefined` en mock. */
  matriculaId?: number
  asistencia: Asistencia
  notas: NotaCriterio[]
  /** Porcentaje 0-100 YA CALCULADO por el backend real (`calificacion` de
   *  `GET .../calificaciones`) — cuando está presente, se prefiere sobre
   *  recalcularlo de `notas` con `porcentajeFinal` (que asume el desglose
   *  por criterio, que el real no siempre trae acá). `undefined` en mock,
   *  donde sí alcanza con `notas` + `porcentajeFinal`. */
  calificacion?: number | null
  /** `calificacion` ya convertida a la escala real del período — lo que debe
   *  mostrarse en vez del porcentaje, igual que `PlanillaCelda.notaHomologada`. */
  notaHomologada?: number | null
  /** Observación del docente (`nota_observacion`) — en una actividad de
   *  referente FORMATIVO reemplaza a la nota, que viene siempre `null`. */
  observacion?: string | null
  /** Regla 61: enlace de la evidencia (`evidencia_enlace`), alternativo a los archivos. */
  evidenciaEnlace?: string | null
  /** Momento del registro guardado (`momento`: INICIO/PROCESO/CIERRE). */
  momento?: string | null
  /** `yyyy-MM-dd` — `fecha_asistencia` (V442/V443): el día con asistencia
   *  válida de ESE estudiante, que es el que hay que mandar en `BODY.FECHA`
   *  al calificar u observar. `null` = no hay ninguno todavía; `undefined` en
   *  mock. */
  fechaAsistencia?: string | null
  /** Regla 62: asistió pero no presentó evidencia. Excluyente con la nota. */
  noPresento?: boolean
  /** `estado_resultado` del GET. `undefined` en mock. */
  estadoResultado?: EstadoResultado
  /** `false` si ya hay nota u observación: la asistencia queda congelada. */
  asistenciaEditable?: boolean
  /** Regla 55: corrección pendiente de aprobación (la nota vigente no cambia). */
  solicitudPendiente?: boolean
  /** Nota propuesta en esa solicitud, en la escala de la asignatura. */
  notaPropuestaHomologada?: number | null
  /** Body de calificar de esa corrección, para precargar el diálogo. */
  calificacionPropuesta?: unknown
  /** Matriculado y activo en el grupo; `false` = fila de solo lectura. */
  cursando?: boolean
  estadoMatricula?: string | null
  /** Tiene algún resultado registrado (nota, observación o No presentó). */
  registrado?: boolean
  tieneAdaptacion?: boolean
  /** Instrumento Cuestionario en línea: la nota sale al publicar, no se captura (22023 si se intenta). */
  notaPorCuestionario?: boolean
  /** Instrumento adaptado del estudiante (JSONB), solo lectura. */
  adaptacionInstrumento?: unknown
  /** Adaptaciones activas del estudiante en la actividad (REG.7). */
  adaptaciones?: AdaptacionEstudiante[]
  homologada?: boolean
  homologadaDetalle?: HomologadaDetalle | null
  pendienteNivelacion?: boolean
  periodoNombre?: string | null
  /** Recuperación: nota previa al intento, en porcentaje. */
  notaOriginal?: number | null
  /** La nota de recuperación quedó topada por la Nota Máxima. */
  topeRecuperacion?: boolean
  estadoAprobacion?: EstadoAprobacion | null
  motivoRechazo?: string | null
  /** Origen de un Refuerzo vigente: su resultado no se puede eliminar. */
  esOrigenRefuerzo?: boolean
  puedeEliminar?: boolean
}

/** Definitiva del periodo que el estudiante trae de otro grupo. */
export interface HomologadaDetalle {
  grupo: string | null
  nota: number | null
  periodo: string | null
}

export interface AdaptacionArchivo {
  pkTarchivo: number
  nombre: string | null
  peso: number | null
  fechaCarga: string | null
}

/** Una adaptación del estudiante con su versión modificada del instrumento (`adaptacion_detalle`). */
export interface AdaptacionEstudiante {
  pkAdaptacion: number
  tipo: string | null
  descripcion: string | null
  usaVersionModificada: boolean
  url: string | null
  nombrePlantilla: string | null
  ajustesPiar: { pkAjuste: number; ajuste: string }[]
  archivos: AdaptacionArchivo[]
}

export type EstadoAprobacion = "SIN_ENVIAR" | "PENDIENTE" | "APROBADO" | "RECHAZADO"

/** Motivo por el que no se puede calificar ni observar, o `null` si se puede. */
/** Calificado con contenido: un Calificado vacío no exime del bloqueo por asistencia. */
export function tieneResultadoReal(e: CalificacionEstudiante): boolean {
  return (
    e.estadoResultado === "CALIFICADO" &&
    (e.calificacion != null || Boolean(e.observacion?.trim()) || Boolean(e.evidenciaEnlace?.trim()))
  )
}

export const MOTIVO_NOTA_POR_CUESTIONARIO = "La nota de un cuestionario en línea se obtiene al publicar sus resultados."

export function bloqueoCalificar(e: CalificacionEstudiante): string | null {
  if (e.estadoResultado === "NO_PRESENTO" || e.noPresento) {
    return "El estudiante no presentó."
  }
  // Si el backend aún no manda el estado, la asistencia ausente basta.
  if (
    e.estadoResultado?.startsWith("NO_ASISTIO") ||
    (e.asistencia.estado === "no-asistio" && !tieneResultadoReal(e))
  ) {
    return "El estudiante no asistió"
  }
  // Un resultado ya registrado (congelado) se puede corregir.
  if (e.asistencia.estado === "sin-registrar" && !tieneResultadoReal(e)) {
    return "Registre la asistencia antes de registrar el resultado."
  }
  if (e.notaPorCuestionario) return MOTIVO_NOTA_POR_CUESTIONARIO
  return null
}

/** Un criterio de rúbrica, ítem de lista de cotejo, o el único "ítem
 *  sintético" de una escala de valoración / instrumento personalizado —
 *  todo lo que `porcentajeFinal` necesita para ponderar es `id`+`ponderacion`. */
export interface ItemPonderable {
  id: number
  ponderacion: number
  label: string
}

/** Porcentaje final del estudiante: suma ponderada de sus notas por ítem
 * ponderable (criterio de rúbrica, ítem de lista de cotejo, o el ítem
 * sintético de una escala/personalizado — ver `itemsPonderables`).
 * Devuelve `null` si todavía no se cargó ninguna nota. */
export function porcentajeFinal(
  notas: NotaCriterio[],
  items: Pick<ItemPonderable, "id" | "ponderacion">[],
): number | null {
  const totalPond = items.reduce((acc, c) => acc + c.ponderacion, 0)
  if (totalPond === 0) return null

  const filled = notas.filter((n) => typeof n.valor === "number")
  if (filled.length === 0) return null

  // Pondera solo los ítems con nota cargada (la ausencia de nota pesa 0).
  // Coincide con lo que muestra la tabla: si el docente no calificó un
  // ítem, ese ítem todavía no aporta al porcentaje.
  const suma = filled.reduce((acc, n) => {
    const c = items.find((c) => c.id === n.criterioId)
    if (!c) return acc
    return acc + ((n.valor ?? 0) * c.ponderacion) / 100
  }, 0)

  // Normaliza contra la suma de los pesos efectivamente calificados, no
  // contra el total — así, si solo se cargaron 2 de 3 ítems del 30%,
  // el 100% del estudiante refleja esos dos, no los tres.
  const sumaPond = filled.reduce((acc, n) => {
    const c = items.find((c) => c.id === n.criterioId)
    return c ? acc + c.ponderacion : acc
  }, 0)

  if (sumaPond === 0) return null
  return Math.round((suma * 100) / sumaPond)
}

/** Único ítem "sintético" para instrumentos sin múltiples criterios propios
 *  (escala de valoración, personalizado sin método delegado): pondera 100%
 *  contra un solo `NotaCriterio` con `criterioId: 0`. */
const ITEM_SINTETICO: ItemPonderable[] = [{ id: 0, ponderacion: 100, label: "" }]

/**
 * Qué lista de ítems pondera una actividad, según su instrumento — mismo
 * criterio que `InstrumentoEvaluacionSection` en `form-editar-actividad.tsx`:
 * `"Lista de cotejo"` → sus ítems, `"Escala de valoración"` → un ítem
 * sintético (la escala no tiene múltiples criterios propios), `"Otro"` →
 * delega al `metodoValoracion` declarado (un instrumento a medida se valora
 * siguiendo la lógica de uno de los tres estándar) o cae al ítem sintético
 * si no se declaró ninguno, y cualquier otro valor (incluida "Rúbrica")
 * pondera contra los criterios de la rúbrica.
 */
export function itemsPonderables(actividad: Actividad): ItemPonderable[] {
  if (actividad.instrumento === "Lista de cotejo") {
    return actividad.listaCotejo.items.map((item) => ({
      id: item.id,
      ponderacion: item.ponderacion ?? 0,
      label: item.descripcion,
    }))
  }
  if (actividad.instrumento === "Escala de valoración") {
    return ITEM_SINTETICO
  }
  if (actividad.instrumento === "Otro") {
    const metodo = actividad.instrumentoPersonalizado.metodoValoracion
    if (metodo === "Lista de cotejo") {
      return actividad.listaCotejo.items.map((item) => ({
        id: item.id,
        ponderacion: item.ponderacion ?? 0,
        label: item.descripcion,
      }))
    }
    if (metodo === "Escala de valoración") {
      return ITEM_SINTETICO
    }
    if (metodo !== "Rúbrica") {
      return ITEM_SINTETICO
    }
    // metodo === "Rúbrica": cae al branch de rúbrica de abajo.
  }
  return actividad.rubrica.criterios.map((criterio) => ({
    id: criterio.id,
    ponderacion: criterio.ponderacion,
    label: criterio.nombre,
  }))
}

/** Un nivel elegible para un criterio de rúbrica o de escala cualitativa,
 *  con el valor (0-100) que aporta si se elige — mismo campo que ya carga
 *  el form de autoría (`Nivel.ponderacion`/`Criterio.excelentePonderacion`,
 *  pensado justo para esto: "peso del nivel... cuando la actividad es
 *  sumativa"), reusado acá para resolver qué número guarda seleccionar un
 *  nivel al calificar. */
export interface NivelElegible {
  label: string
  valor: number
}

export function nivelesDe(criterio: {
  excelente?: string
  excelentePonderacion?: number
  niveles: Nivel[]
}): NivelElegible[] {
  const niveles: NivelElegible[] = []
  // `excelente` es `string` (nunca `undefined`) en el form de autoría — un
  // criterio recién creado, o uno donde el docente lo "eliminó" (ver
  // `CriterioItem` en `form-editar-actividad.tsx`), lo deja en `""`. Antes
  // `!== undefined` daba `true` siempre, así que un "Excelente" vacío
  // igual contaba como nivel elegible al calificar.
  if (criterio.excelente !== undefined && criterio.excelente !== "") {
    niveles.push({ label: "Excelente", valor: criterio.excelentePonderacion ?? 100 })
  }
  for (const nivel of criterio.niveles) {
    niveles.push({ label: nivel.nombre, valor: nivel.ponderacion ?? 100 })
  }
  return niveles
}

/**
 * Nota definitiva de un estudiante: promedio ponderado del porcentaje que
 * sacó en cada actividad sumativa (`esEvaluativa`), pesado por
 * `actividad.ponderacion` — mismo criterio de normalización que
 * `porcentajeFinal` (una actividad sin nota cargada no pesa 0, se ignora).
 * `null` si el estudiante no tiene notas en ninguna actividad sumativa.
 */
export function notaDefinitiva(
  entries: { actividad: Actividad; notas: NotaCriterio[] }[],
): number | null {
  let suma = 0
  let sumaPond = 0
  for (const { actividad, notas } of entries) {
    if (!actividad.esEvaluativa || actividad.ponderacion <= 0) continue
    const porcentaje = porcentajeFinal(notas, itemsPonderables(actividad))
    if (porcentaje === null) continue
    suma += (porcentaje * actividad.ponderacion) / 100
    sumaPond += actividad.ponderacion
  }
  if (sumaPond === 0) return null
  return Math.round((suma * 100) / sumaPond)
}

/** El sistema escolar colombiano califica de 1.0 a 5.0 (3.0 aprueba) — la
 *  Planilla muestra ahí en vez del "%" que usan las vistas por actividad. */
export function notaEnEscalaCinco(porcentaje: number): number {
  return 1 + (porcentaje / 100) * 4
}

export const NOTA_MINIMA_APROBATORIA = 3.0