import { rotuloCompuesto } from "@/features/planeador/lib/rotulos-compuestos"
import { useAuth } from "@/features/auth/hooks/use-auth"
import { leerNivel } from "@/features/planeador/lib/nivel-recordado"
import { pluralizarRotulo } from "@/features/academic-management/commons/utils/rotulos"
import { useActividadesTabsQuery } from "@/features/planeador/api/query/use-actividades-tabs-query"
import { useDocenteGruposQuery } from "@/features/planeador/api/query/use-docente-grupos-query"
import { rotuloEnMinuscula } from "@/features/planeador/api/query/use-rotulo-actividad-query"
import { useUnidadesTabsQuery } from "@/features/planeador/api/query/use-unidades-tabs-query"
import { nivelesDeTabs, paresDeTabs, primeraMayuscula, tabsDeNivel } from "@/features/planeador/lib/calendario-niveles"
import type { ReferentePestanas } from "@/features/planeador/lib/planeador-pestana"
import { resolverRotuloUnidad } from "@/features/planeador/lib/unidad-instrumento-label"

interface Params {
  /** `?nivelEnsenanza=` (`referenteId`); `undefined` = todos los niveles. */
  nivel: number | undefined
  /** `?rotulo=` de una URL vieja: resuelve al nivel de esa pestaña. */
  rotulo?: string
  /** `?referente=`: con «Todos los niveles», acota los pares a ese referente. */
  referente?: number
}

/** Niveles de enseñanza (un referente cada uno), el elegido y los rótulos plurales que rotulan las tres pestañas. */
export function usePlaneadorNiveles({ nivel, rotulo, referente }: Params) {
  const { data: tabs = [], error: errorTabs } = useActividadesTabsQuery()
  const { data: unidadTabs } = useUnidadesTabsQuery()
  const { data: grupos = [] } = useDocenteGruposQuery()
  const { user } = useAuth()

  const nivelPorGrado = new Map(grupos.map((g) => [g.gradoId, g.nivelEnsenanzaNombre]))
  const niveles = nivelesDeTabs(tabs, nivelPorGrado)
  const hayVariosNiveles = niveles.length > 1
  const tabPorRotulo = tabs.find((t) => t.rotulo === rotulo)
  // Sin `?nivelEnsenanza=`, el último elegido (§5), si sigue entre los de la carga.
  const recordado = niveles.find((n) => n.id === leerNivel(user?.id))?.id
  const nivelId = hayVariosNiveles ? (tabPorRotulo?.referenteId ?? nivel ?? recordado) : undefined
  // Un solo nivel: el de la asignación (las pestañas pueden traer grados del alcance territorial).
  const tabsVisibles = hayVariosNiveles
    ? tabsDeNivel(tabs, nivelId)
    : tabPorRotulo
      ? [tabPorRotulo]
      : niveles[0]
        ? tabsDeNivel(tabs, niveles[0].id)
        : tabs.slice(0, 1)
  const rotulos = [...new Set(tabsVisibles.map((t) => rotuloEnMinuscula(pluralizarRotulo(t.rotulo))))]
  const rotulosUnidadSingular = [
    ...new Set(tabsVisibles.map((t) => resolverRotuloUnidad(t.referenteId, t.gradoIds[0], unidadTabs))),
  ]
  const rotulosUnidad = [...new Set(rotulosUnidadSingular.map((r) => rotuloEnMinuscula(pluralizarRotulo(r))))]

  const referentes: ReferentePestanas[] = niveles.map((n) => {
    const tab = tabsDeNivel(tabs, n.id)[0]
    return {
      id: n.id,
      nivel: n.nombre,
      ejecuciones: primeraMayuscula(pluralizarRotulo(tab.rotulo)),
      secuencias: primeraMayuscula(pluralizarRotulo(resolverRotuloUnidad(n.id, tab.gradoIds[0], unidadTabs))),
    }
  })
  const tabsDeReferente = nivelId == null && referente != null ? tabsDeNivel(tabs, referente) : []
  const tabsPares = tabsDeReferente.length ? tabsDeReferente : tabsVisibles

  const rotuloArea =
    rotuloCompuesto(tabsVisibles.map((t) => unidadTabs?.find((u) => u.referenteId === t.referenteId)?.rotuloArea)) ??
    "Asignatura"

  return {
    referentes,
    rotuloArea,
    tabs,
    unidadTabs,
    grupos,
    errorTabs,
    niveles,
    hayVariosNiveles,
    nivelId,
    tabsVisibles,
    tabActiva: tabsVisibles[0],
    pares: tabsPares.length ? paresDeTabs(tabsPares) : undefined,
    /** En minúscula: «actividades y experiencias». */
    rotulosPlural: rotulos.join(" y "),
    rotulosUnidadPlural: rotulosUnidad.join(" y "),
    /** Singular, para encabezados: «Proyecto pedagógico» o «Unidad temática / Proyecto pedagógico». */
    rotuloUnidad: rotulosUnidadSingular.join(" / ") || resolverRotuloUnidad(undefined, undefined, unidadTabs),
  }
}
