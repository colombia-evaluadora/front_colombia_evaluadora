import type { FiltrosInforme } from "@/features/academic-management/reports/components/informe-filtros"

export interface GruposAbiertosState {
  grupos: number[]
  tab?: number
}

function gruposAbiertosStorageKey(filtros: FiltrosInforme): string | null {
  if (filtros.sedeId == null || filtros.anio == null || filtros.jornadaId == null) return null
  return `informes-grupos-abiertos:${filtros.sedeId}:${filtros.anio}:${filtros.jornadaId}`
}

export function leerGruposAbiertosGuardados(filtros: FiltrosInforme): GruposAbiertosState | null {
  const key = gruposAbiertosStorageKey(filtros)
  if (!key) return null
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed.grupos)) return null
    return parsed
  } catch {
    return null
  }
}

export function guardarGruposAbiertos(filtros: FiltrosInforme, estado: GruposAbiertosState): void {
  const key = gruposAbiertosStorageKey(filtros)
  if (!key) return
  try {
    localStorage.setItem(key, JSON.stringify(estado))
  } catch {
    // localStorage no disponible (modo privado, cuota, etc.): se ignora.
  }
}
