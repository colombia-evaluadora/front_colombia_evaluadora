import { format, isValid, parseISO } from "date-fns"

import {
  ETAPAS_CRONOGRAMA,
  ETAPA_CRONOGRAMA_LABEL,
  FUNCION_LABEL,
  POBLACION_LABEL,
} from "@/features/comunicaciones/procesos/api/procesos"
import type { EleccionProceso, Etapa, Funcion, Proceso } from "@/features/comunicaciones/procesos/api/procesos"

/**
 * M.4.PRO.3: comparación de la convocatoria publicada (versión N) con lo editado (versión N+1). El backend no
 * tiene vista previa del cambio: se calcula aquí con los valores originales y los del formulario, ya
 * formateados para leer (fechas dd/MM/yyyy, catálogos con su etiqueta), y solo quedan las filas que cambian.
 */
export interface CambioVersion {
  dato: string
  antes: string
  despues: string
}

const VACIO = "—"

export const EMPATE_LABEL: Record<string, string> = {
  SEGUNDA_VUELTA: "Segunda vuelta",
  NUEVA_VOTACION: "Nueva votación",
  DECISION: "Decisión documentada",
}

/** Cuerpo completo de una elección guardada (PUT /elecciones/{id} reemplaza todos sus campos). */
export function cuerpoDesdeEleccion(e: EleccionProceso) {
  const votacion = e.metodo === "VOTACION"
  return {
    NOMBRE: e.nombre,
    TITULARES: e.titulares as number | null,
    SUPLENTES: e.suplentes,
    EJERCICIO_DESDE: e.ejercicioDesde,
    EJERCICIO_HASTA: e.ejercicioHasta,
    METODO: e.metodo,
    POBLACION_POSTULA: e.poblacionPostula,
    POBLACION_VOTA: votacion ? e.poblacionVota : [],
    CURSOS: e.cursos,
    REQUISITOS: e.requisitos,
    AUTOPOSTULACION: e.autopostulacion ? "S" : "N",
    POR_TERCEROS: e.porTerceros ? "S" : "N",
    UMBRAL_PCT: votacion ? e.umbralPct : null,
    PARTICIPACION_MINIMA_PCT: votacion ? e.participacionMinimaPct : null,
    MECANISMO_EMPATE: e.mecanismoEmpate,
    FK_JORNADA: votacion ? e.jornada : null,
    POSTULACION_DESDE: e.postulacionDesde,
    POSTULACION_HASTA: e.postulacionHasta,
    VOTACION_INICIO: votacion ? e.votacionInicio : null,
    VOTACION_CIERRE: votacion ? e.votacionCierre : null,
    RECLAMACION_DIAS: e.reclamacionDias,
  }
}

export type CuerpoEleccion = ReturnType<typeof cuerpoDesdeEleccion> & {
  CRITERIOS_VALORACION?: { NOMBRE: string; PESO: number; DESCRIPTOR?: string | null; PUNTAJE_MAXIMO?: number | null }[]
  /** M.4.COM.1: ids de los evaluadores autorizados (el resumen de cambios muestra cuántos). */
  EVALUADORES?: number[]
}

/** `yyyy-MM-dd` → dd/MM/yyyy. */
export function fechaDia(valor: string | null | undefined) {
  if (!valor) return VACIO
  const d = parseISO(valor.slice(0, 10))
  return isValid(d) ? format(d, "dd/MM/yyyy") : valor
}

/** Instante ISO → dd/MM/yyyy HH:mm en la hora del navegador (la misma con la que se editó). */
export function fechaHora(valor: string | null | undefined) {
  if (!valor) return VACIO
  const d = parseISO(valor)
  return isValid(d) ? format(d, "dd/MM/yyyy HH:mm") : valor
}

const texto = (v: string | number | null | undefined) => (v == null || v === "" ? VACIO : String(v))
const lista = (v: string[] | null | undefined, etiquetas?: Record<string, string>) =>
  v && v.length > 0 ? v.map((x) => etiquetas?.[x] ?? x).join(", ") : VACIO
const siNo = (v: string | null | undefined) => (v === "S" ? "Sí" : v === "N" ? "No" : VACIO)
const pct = (v: number | null | undefined) => (v == null ? VACIO : `${v} %`)

function agregar(cambios: CambioVersion[], dato: string, antes: string, despues: string) {
  if (antes !== despues) cambios.push({ dato, antes, despues })
}

export interface ProcesoEditado {
  nombre: string
  objeto: string
  fechas: Record<string, string>
  funciones: { USUARIO: number; FUNCION: Funcion }[]
  soportes: string[]
  /** Nombres de los funcionarios por id (las opciones del formulario). */
  nombres: Map<number, string>
}

/** Filas del proceso: nombre, objeto, cronograma, soportes y funciones. */
export function compararProceso(original: Proceso, editado: ProcesoEditado): CambioVersion[] {
  const cambios: CambioVersion[] = []
  agregar(cambios, "Nombre", texto(original.nombre.trim()), texto(editado.nombre.trim()))
  agregar(cambios, "Objeto", texto(original.objeto.trim()), texto(editado.objeto.trim()))
  for (const etapa of ETAPAS_CRONOGRAMA) {
    agregar(
      cambios,
      `Fecha de ${ETAPA_CRONOGRAMA_LABEL[etapa].toLowerCase()}`,
      fechaDia(original.cronograma?.[etapa]),
      fechaDia(editado.fechas[etapa]),
    )
  }
  const soportesAntes = (original.soportes ?? []).map((s) => s.nombre ?? `Archivo ${s.id}`)
  agregar(cambios, "Soportes de la convocatoria", lista(soportesAntes), lista(editado.soportes))
  for (const funcion of Object.keys(FUNCION_LABEL) as Funcion[]) {
    const antes = original.funciones
      .filter((f) => f.funcion === funcion)
      .map((f) => f.nombre)
      .sort()
    const despues = editado.funciones
      .filter((f) => f.FUNCION === funcion)
      .map((f) => editado.nombres.get(f.USUARIO) ?? original.funciones.find((x) => x.usuario === f.USUARIO)?.nombre ?? `Usuario ${f.USUARIO}`)
      .sort()
    agregar(cambios, FUNCION_LABEL[funcion], lista(antes), lista(despues))
  }
  return cambios
}

/** Filas de una elección, rotuladas «Dato · elección» (p. ej. «Empates · Representantes por grupo»). */
export function compararEleccion(
  eleccion: string,
  antes: CuerpoEleccion,
  despues: CuerpoEleccion,
  jornadas: Map<number, string> = new Map(),
): CambioVersion[] {
  const cambios: CambioVersion[] = []
  const fila = (dato: string, a: string, d: string) => agregar(cambios, `${dato} · ${eleccion}`, a, d)
  const jornada = (id: number | null | undefined) => (id == null ? VACIO : (jornadas.get(id) ?? `Jornada ${id}`))
  const criterios = (c: CuerpoEleccion["CRITERIOS_VALORACION"]) =>
    c && c.length > 0
      ? c.map((x) => `${x.NOMBRE} (${x.PESO} %${x.PUNTAJE_MAXIMO ? `, máx. ${x.PUNTAJE_MAXIMO}` : ""})`).join(", ")
      : VACIO

  fila("Cargo, representación o cupo", texto(antes.NOMBRE), texto(despues.NOMBRE))
  fila("Titulares", texto(antes.TITULARES), texto(despues.TITULARES))
  fila("Suplentes", texto(antes.SUPLENTES), texto(despues.SUPLENTES))
  fila("Ejercicio desde", fechaDia(antes.EJERCICIO_DESDE), fechaDia(despues.EJERCICIO_DESDE))
  fila("Ejercicio hasta", fechaDia(antes.EJERCICIO_HASTA), fechaDia(despues.EJERCICIO_HASTA))
  fila("Quiénes pueden postularse", lista(antes.POBLACION_POSTULA, POBLACION_LABEL), lista(despues.POBLACION_POSTULA, POBLACION_LABEL))
  fila("Quiénes votan", lista(antes.POBLACION_VOTA, POBLACION_LABEL), lista(despues.POBLACION_VOTA, POBLACION_LABEL))
  fila("Cursos", lista(antes.CURSOS), lista(despues.CURSOS))
  fila("Requisitos", lista(antes.REQUISITOS), lista(despues.REQUISITOS))
  fila("Autopostulación", siNo(antes.AUTOPOSTULACION), siNo(despues.AUTOPOSTULACION))
  fila("Postulación por terceros", siNo(antes.POR_TERCEROS), siNo(despues.POR_TERCEROS))
  fila("Umbral para elegir", pct(antes.UMBRAL_PCT), pct(despues.UMBRAL_PCT))
  fila("Participación mínima", pct(antes.PARTICIPACION_MINIMA_PCT), pct(despues.PARTICIPACION_MINIMA_PCT))
  fila("Empates", EMPATE_LABEL[antes.MECANISMO_EMPATE] ?? texto(antes.MECANISMO_EMPATE), EMPATE_LABEL[despues.MECANISMO_EMPATE] ?? texto(despues.MECANISMO_EMPATE))
  fila("Jornada", jornada(antes.FK_JORNADA), jornada(despues.FK_JORNADA))
  fila("Postulaciones desde", fechaHora(antes.POSTULACION_DESDE), fechaHora(despues.POSTULACION_DESDE))
  fila("Postulaciones hasta", fechaHora(antes.POSTULACION_HASTA), fechaHora(despues.POSTULACION_HASTA))
  fila("Votación desde", fechaHora(antes.VOTACION_INICIO), fechaHora(despues.VOTACION_INICIO))
  fila("Votación hasta", fechaHora(antes.VOTACION_CIERRE), fechaHora(despues.VOTACION_CIERRE))
  fila("Días para reclamar", texto(antes.RECLAMACION_DIAS), texto(despues.RECLAMACION_DIAS))
  if (despues.CRITERIOS_VALORACION) {
    fila("Criterios de valoración", criterios(antes.CRITERIOS_VALORACION), criterios(despues.CRITERIOS_VALORACION))
  }
  if (despues.EVALUADORES) {
    const ids = (v?: number[]) => (v && v.length > 0 ? [...v].sort((a, b) => a - b).join(",") : "")
    if (ids(antes.EVALUADORES) !== ids(despues.EVALUADORES)) {
      const n = (v?: number[]) => `${v?.length ?? 0} ${v?.length === 1 ? "evaluador" : "evaluadores"}`
      fila("Evaluadores autorizados", `${n(antes.EVALUADORES)} (anterior)`, `${n(despues.EVALUADORES)} (nueva)`)
    }
  }
  return cambios
}

/** Etapas en las que ya inició la decisión (votación o selección) o la superó. */
const ETAPAS_SIN_DECISION: Etapa[] = ["PREPARACION", "POSTULACIONES"]

/** M.4.PRO.3a: elecciones afectadas (no anuladas) que ya iniciaron la decisión. */
export function eleccionesEnDecision(elecciones: EleccionProceso[]) {
  return elecciones.filter((e) => e.condicion !== "ANULADA" && !ETAPAS_SIN_DECISION.includes(e.etapa))
}
