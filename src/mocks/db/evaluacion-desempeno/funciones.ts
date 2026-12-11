/**
 * Funciones de prueba para el selector «Ver como» (solo con mocks): cada una es una persona con su nivel y sus
 * designaciones del proceso (Regla 10). El mock responde según la elegida; con el back real no existe.
 */
import type { ContextoRow } from "@/features/evaluacion-desempeno/api/rows"
import { CLAVE_FUNCION_MOCK } from "@/features/evaluacion-desempeno/lib/funcion-mock"

export interface FuncionMock {
  clave: string
  etiqueta: string
  /** Persona de los datos de prueba (evaluaciones.ts) que hace de esta función: firma el historial. */
  persona: string
  contexto: ContextoRow
}

const IE_CENTRAL = { id: 12, nombre: "IE Central", oficial: "S" as const }
const base: ContextoRow = {
  nivel: "ESTABLECIMIENTO",
  es_evaluador: "N",
  es_apoyo: "N",
  es_evaluador_rectores: "N",
  es_superior_jerarquico: "N",
  tiene_evaluacion_propia: "N",
  puede_configurar: "N",
  puede_gestionar_ciclos: "N",
  puede_ver_consolidado: "N",
  establecimiento: IE_CENTRAL,
}

export const FUNCIONES_MOCK: FuncionMock[] = [
  {
    clave: "ATE",
    etiqueta: "Administrador territorial",
    persona: "Elena Aguirre",
    contexto: { ...base, nivel: "TERRITORIAL", puede_configurar: "S", puede_gestionar_ciclos: "S", puede_ver_consolidado: "S", establecimiento: null },
  },
  {
    clave: "STE",
    etiqueta: "Supervisor territorial (consulta)",
    persona: "Pilar Quintero",
    contexto: { ...base, nivel: "TERRITORIAL", puede_ver_consolidado: "S", establecimiento: null },
  },
  {
    clave: "ADM",
    etiqueta: "Administrador del establecimiento · rector evaluador",
    persona: "Martha López",
    contexto: { ...base, es_evaluador: "S", tiene_evaluacion_propia: "S", puede_gestionar_ciclos: "S", puede_ver_consolidado: "S" },
  },
  {
    clave: "APOYO",
    etiqueta: "Coordinador · apoyo del evaluador",
    persona: "Carmen Medina",
    contexto: { ...base, es_apoyo: "S", tiene_evaluacion_propia: "S" },
  },
  {
    clave: "EVALUADO",
    etiqueta: "Docente evaluado",
    persona: "Juan Ramírez",
    contexto: { ...base, tiene_evaluacion_propia: "S" },
  },
  // Mi evaluación (D.6) en otros estados: notificada con plan de desarrollo en concertación (D.6.MIE.2, 10 y 13) y
  // en recurso (la reposición de Luisa Duarte, D.3.REC.1). Juan Ramírez («Docente evaluado») cubre En seguimiento y la
  // solicitud de la evaluación vencida (D.6.MIE.5); Administrador territorial y Supervisor, el estado vacío (D.6.MIE.6).
  {
    clave: "EVALUADO_NOTIFICADO",
    etiqueta: "Docente evaluado · notificada",
    persona: "Samuel Bernal",
    contexto: { ...base, tiene_evaluacion_propia: "S" },
  },
  {
    clave: "EVALUADO_RECURSO",
    etiqueta: "Docente evaluada · en recurso",
    persona: "Luisa Duarte",
    contexto: { ...base, tiene_evaluacion_propia: "S" },
  },
  {
    clave: "EVR",
    etiqueta: "Evaluador de rectores",
    persona: "Jorge Salazar",
    contexto: { ...base, nivel: "TERRITORIAL", es_evaluador_rectores: "S", establecimiento: null },
  },
  {
    clave: "SUP",
    etiqueta: "Superior jerárquico",
    persona: "Raúl Méndez",
    contexto: { ...base, nivel: "TERRITORIAL", es_superior_jerarquico: "S", establecimiento: null },
  },
]

/** Función elegida para las pruebas (en node no hay `localStorage`). */
let funcionForzada: string | null = null
export function forzarFuncionMock(clave: string | null) {
  funcionForzada = clave
}

export function funcionActiva(): FuncionMock {
  let clave = funcionForzada
  if (clave == null) {
    try {
      clave = globalThis.localStorage?.getItem(CLAVE_FUNCION_MOCK) ?? null
    } catch {
      clave = null
    }
  }
  return FUNCIONES_MOCK.find((f) => f.clave === clave) ?? FUNCIONES_MOCK[0]
}
