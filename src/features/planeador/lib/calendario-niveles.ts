import type { ActividadTab, ActividadTabPair } from "@/features/planeador/api/query/use-actividades-tabs-query"

export function primeraMayuscula(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

export interface NivelCalendario {
  /** `referenteId` del referente curricular que agrupa las pestañas del nivel. */
  id: number
  nombre: string
}

/**
 * Un nivel por referente de las pestañas, nombrado con los niveles de enseñanza de la asignación
 * académica (`nivelPorGrado`, de los grupos del docente) que caen en él: un referente que cubre
 * Primaria y Secundaria se lee «Básica Primaria y Básica Secundaria», no solo el primero.
 * Con asignación, se descartan los referentes sin ningún grado asignado (las pestañas también traen
 * los grados del alcance territorial); sin ella (rector, coordinador) quedan todos.
 */
export function nivelesDeTabs(tabs: ActividadTab[], nivelPorGrado: Map<number, string>): NivelCalendario[] {
  const porReferente = new Map<number, { nombres: string[]; rotulo: string }>()
  for (const tab of tabs) {
    if (tab.referenteId == null) continue
    const entrada = porReferente.get(tab.referenteId) ?? { nombres: [], rotulo: tab.rotulo }
    for (const grado of tab.gradoIds) {
      const nombre = nivelPorGrado.get(grado)
      if (nombre && !entrada.nombres.includes(nombre)) entrada.nombres.push(nombre)
    }
    porReferente.set(tab.referenteId, entrada)
  }
  const todos = [...porReferente].map(([id, e]) => ({ id, nombres: e.nombres, rotulo: e.rotulo }))
  const asignados = todos.filter((n) => n.nombres.length > 0)
  return (asignados.length > 0 ? asignados : todos).map((n) => ({
    id: n.id,
    nombre: n.nombres.length > 0 ? n.nombres.join(" y ") : n.rotulo,
  }))
}

export function tabsDeNivel(tabs: ActividadTab[], nivelId: number | undefined): ActividadTab[] {
  return nivelId == null ? tabs : tabs.filter((t) => t.referenteId === nivelId)
}

export function paresDeTabs(tabs: ActividadTab[]): ActividadTabPair[] {
  return tabs.flatMap((t) => t.pares)
}

/** Rótulo por `referenteId`, para rotular cada barra en «Todos los niveles». */
export function rotuloPorReferente(tabs: ActividadTab[]): Map<number, string> {
  const rotulos = new Map<number, string>()
  for (const tab of tabs) {
    if (tab.referenteId != null && !rotulos.has(tab.referenteId)) rotulos.set(tab.referenteId, tab.rotulo)
  }
  return rotulos
}
