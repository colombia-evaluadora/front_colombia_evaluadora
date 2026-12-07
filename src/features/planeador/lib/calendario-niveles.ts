import type { ActividadTab, ActividadTabPair } from "@/features/planeador/api/query/use-actividades-tabs-query"

export function primeraMayuscula(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

export interface NivelCalendario {
  /** `referenteId` del referente curricular que agrupa las pestañas del nivel. */
  id: number
  nombre: string
}

/** Un nivel por referente distinto de las pestañas; el nombre sale del nivel de enseñanza de sus grados. */
export function nivelesDeTabs(tabs: ActividadTab[], nivelPorGrado: Map<number, string>): NivelCalendario[] {
  const niveles = new Map<number, NivelCalendario>()
  for (const tab of tabs) {
    if (tab.referenteId == null || niveles.has(tab.referenteId)) continue
    const nombre = tab.gradoIds.map((g) => nivelPorGrado.get(g)).find(Boolean) ?? tab.rotulo
    niveles.set(tab.referenteId, { id: tab.referenteId, nombre })
  }
  return [...niveles.values()]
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
