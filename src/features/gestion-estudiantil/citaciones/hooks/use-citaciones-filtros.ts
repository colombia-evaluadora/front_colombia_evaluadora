"use no memo"

import { useState } from "react"

import { useCatalogo } from "@/features/gestion-estudiantil/commons/api/use-catalogo"
import { useOpcionesGrupos } from "@/features/gestion-estudiantil/commons/api/use-opciones-grupos"
import { type Opcion } from "@/features/gestion-estudiantil/commons/utils/opcion"
import { abreviarPersona } from "@/features/gestion-estudiantil/commons/utils/formatos"
import {
  CITACIONES_FILTROS_VACIOS,
  COMPROMISOS_FILTROS_VACIOS,
  type CitacionesFiltros,
  type CompromisosFiltros,
} from "@/features/gestion-estudiantil/citaciones/api/types"
import { citacionesKeys } from "@/features/gestion-estudiantil/citaciones/api/query-keys"
import { useAtiendenFiltroQuery } from "@/features/gestion-estudiantil/citaciones/api/query/use-atienden-query"

/** Opciones de un catálogo cuyo filtro viaja por código (`ESTADO`), no por pk. */
function porCodigo(opciones: ReturnType<typeof useCatalogo>): Opcion[] {
  return opciones.map((o) => ({ value: o.codigo, label: o.label }))
}

const porPk = (opciones: ReturnType<typeof useCatalogo>): Opcion[] =>
  opciones.map((o) => ({ value: o.value, label: o.label }))

/** Búsqueda, filtros aplicados y borrador del panel de Citaciones; la jornada depende de la sede (cascada). */
export function useCitacionesFiltros(goToPage: (page: number) => void) {
  const [search, setSearch] = useState("")
  const [filtros, setFiltros] = useState<CitacionesFiltros>(CITACIONES_FILTROS_VACIOS)
  const [borrador, setBorrador] = useState<CitacionesFiltros>(CITACIONES_FILTROS_VACIOS)

  const cascada = useOpcionesGrupos(citacionesKeys.all, borrador.sede, "")
  const estados = useCatalogo("ESTADO_CITACION")
  const motivos = useCatalogo("MOTIVO_CITACION")
  const atienden = useAtiendenFiltroQuery().data ?? []

  return {
    search,
    filtros,
    hayFiltros: Boolean(search) || Object.values(filtros).some(Boolean),
    onSearchChange: (v: string) => {
      setSearch(v)
      goToPage(0)
    },
    applyFilters: (next: CitacionesFiltros) => {
      setFiltros(next)
      setBorrador(next)
      goToPage(0)
    },
    onClearAll: () => {
      setSearch("")
      setFiltros(CITACIONES_FILTROS_VACIOS)
      setBorrador(CITACIONES_FILTROS_VACIOS)
      goToPage(0)
    },
    onDraftChange: setBorrador,
    opciones: {
      sedes: cascada.sedeOpciones,
      jornadas: cascada.jornadaOpciones,
      estados: porCodigo(estados),
      motivos: porPk(motivos),
      atienden: atienden.map((f) => ({ value: String(f.fk_tfuncionario), label: abreviarPersona(f.nombre) })),
    },
  }
}

/** Ídem para Compromisos. */
export function useCompromisosFiltros(goToPage: (page: number) => void) {
  const [search, setSearch] = useState("")
  const [filtros, setFiltros] = useState<CompromisosFiltros>(COMPROMISOS_FILTROS_VACIOS)
  const [borrador, setBorrador] = useState<CompromisosFiltros>(COMPROMISOS_FILTROS_VACIOS)

  const cascada = useOpcionesGrupos(citacionesKeys.all, borrador.sede, "")
  const tipos = useCatalogo("TIPO_COMPROMISO")
  const estados = useCatalogo("ESTADO_COMPROMISO")

  return {
    search,
    filtros,
    hayFiltros: Boolean(search) || Object.values(filtros).some(Boolean),
    onSearchChange: (v: string) => {
      setSearch(v)
      goToPage(0)
    },
    applyFilters: (next: CompromisosFiltros) => {
      setFiltros(next)
      setBorrador(next)
      goToPage(0)
    },
    onClearAll: () => {
      setSearch("")
      setFiltros(COMPROMISOS_FILTROS_VACIOS)
      setBorrador(COMPROMISOS_FILTROS_VACIOS)
      goToPage(0)
    },
    onDraftChange: setBorrador,
    opciones: {
      sedes: cascada.sedeOpciones,
      jornadas: cascada.jornadaOpciones,
      tipos: porPk(tipos),
      estados: porCodigo(estados),
    },
  }
}
