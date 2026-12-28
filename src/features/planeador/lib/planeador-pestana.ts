import type { PlaneadorAlcanceSearch } from "@/features/planeador/hooks/use-planeador-docente-scope"
import type { UnidadTab } from "@/features/planeador/api/query/use-unidades-tabs-query"

/** Las dos vistas de `/planeador/actividades`; «secuencias» es la página de Unidades. */
export type PestanaPlaneador = "calendario" | "ejecuciones"
export type PestanaActiva = PestanaPlaneador | "secuencias"

/** Alcance (sede, año, jornada, docente) y nivel que viajan entre las tres pestañas. */
export type AlcanceSearch = PlaneadorAlcanceSearch
export type SecuenciasSearch = Record<string, string | number | undefined>

/** Un referente con los rótulos plurales de sus dos pestañas ya en mayúscula inicial. */
export interface ReferentePestanas {
  id: number
  nivel: string
  ejecuciones: string
  secuencias: string
}

export interface PestanaItem {
  valor: string
  etiqueta: string
  tipo: "calendario" | PestanaActiva
  /** Solo en «Todos los niveles»: el referente al que pertenece la pestaña. */
  referenteId?: number
}

interface ArmarPestanasParams {
  referentes: ReferentePestanas[]
  nivelId: number | undefined
  /** Rótulos de las dos pestañas cuando hay un nivel elegido o un solo referente. */
  etiquetas: { ejecuciones: string; secuencias: string }
  /** «Calendario» es la agenda de quien planea: el Supervisor, el Administrador y el Gestor no la tienen (§13). */
  conCalendario?: boolean
}

export function valorDePestana(tipo: PestanaItem["tipo"], referenteId?: number): string {
  return referenteId == null ? tipo : `${tipo}:${referenteId}`
}

/** «Calendario» y, por nivel elegido, [Ejecuciones] y [Secuencias]; en «Todos los niveles», las dos de cada referente (Regla 95). */
export function armarPestanas({ referentes, nivelId, etiquetas, conCalendario = true }: ArmarPestanasParams): PestanaItem[] {
  const calendario: PestanaItem[] = conCalendario ? [{ valor: "calendario", etiqueta: "Calendario", tipo: "calendario" }] : []
  if (nivelId != null || referentes.length <= 1) {
    return [
      ...calendario,
      { valor: "ejecuciones", etiqueta: etiquetas.ejecuciones, tipo: "ejecuciones" },
      { valor: "secuencias", etiqueta: etiquetas.secuencias, tipo: "secuencias" },
    ]
  }
  const repeticiones = new Map<string, number>()
  for (const r of referentes) {
    for (const rotulo of [r.ejecuciones, r.secuencias]) repeticiones.set(rotulo, (repeticiones.get(rotulo) ?? 0) + 1)
  }
  const rotular = (rotulo: string, nivel: string) => ((repeticiones.get(rotulo) ?? 0) > 1 ? `${rotulo} (${nivel})` : rotulo)
  return [
    ...calendario,
    ...referentes.flatMap((r): PestanaItem[] => [
      {
        valor: valorDePestana("ejecuciones", r.id),
        etiqueta: rotular(r.ejecuciones, r.nivel),
        tipo: "ejecuciones",
        referenteId: r.id,
      },
      {
        valor: valorDePestana("secuencias", r.id),
        etiqueta: rotular(r.secuencias, r.nivel),
        tipo: "secuencias",
        referenteId: r.id,
      },
    ]),
  ]
}

/** Search de Unidades: el alcance y el `?instrumento=` del nivel elegido; con `referenteId` (Todos los niveles) no fija el nivel. */
export function searchDeSecuencias(
  alcance: AlcanceSearch,
  nivelId: number | undefined,
  unidadTabs: UnidadTab[] | undefined,
  referenteId?: number,
): SecuenciasSearch {
  const objetivo = referenteId ?? nivelId
  return {
    ...alcance,
    nivelEnsenanza: referenteId == null ? nivelId : undefined,
    referente: referenteId,
    instrumento: unidadTabs?.find((t) => objetivo != null && t.referenteId === objetivo)?.instrumento,
  }
}

/** Search de Actividades para abrir una de sus pestañas con el alcance y el nivel vigentes. */
export function searchDeActividades(
  alcance: AlcanceSearch,
  nivelId: number | undefined,
  pestana: PestanaPlaneador,
  referenteId?: number,
): SecuenciasSearch {
  return {
    ...alcance,
    nivelEnsenanza: nivelId,
    pestana: pestana === "calendario" ? undefined : pestana,
    referente: pestana === "ejecuciones" && nivelId == null ? referenteId : undefined,
  }
}
