"use no memo"

import { useCallback, useMemo, useState } from "react"

import type { Opcion } from "@/features/gestion-estudiantil/commons/utils/opcion"
import { useOpcionesEstadosAcompQuery } from "@/features/gestion-estudiantil/prevencion/api/query/use-opciones-prevencion-query"
import { useAmbitoPrevencion } from "@/features/gestion-estudiantil/prevencion/hooks/use-ambito-prevencion"
import type { FiltrosListadoAcomp } from "@/features/gestion-estudiantil/prevencion/components/acompanamientos/search-acompanamientos"

/**
 * Búsqueda, filtros aplicados y borrador de Embarazo, Consumo y Reportes recibidos. Sede → Jornada salen de
 * `/opciones/sedes-jornadas`; Estado, de `/acompanamientos/opciones/estados` (la clave dice de qué pestaña); Responsable lo da quien llama.
 */
export function useAcompanamientosFiltros<F extends FiltrosListadoAcomp>(
  vacios: F,
  goToPage: (page: number) => void,
  extra: { estados: "acompanamiento" | "reporte_consumo"; responsables?: Opcion[] },
) {
  const [search, setSearch] = useState("")
  const [filtros, setFiltros] = useState<F>(vacios)
  const [borrador, setBorrador] = useState<F>(vacios)

  const aplicadas = useAmbitoPrevencion(filtros.sede)
  const delBorrador = useAmbitoPrevencion(borrador.sede)

  const onSearchChange = useCallback(
    (v: string) => {
      setSearch(v)
      goToPage(0)
    },
    [goToPage],
  )
  const applyFilters = useCallback(
    (next: F) => {
      setFiltros(next)
      setBorrador(next)
      goToPage(0)
    },
    [goToPage],
  )
  const onClearAll = useCallback(() => {
    setSearch("")
    setFiltros(vacios)
    setBorrador(vacios)
    goToPage(0)
  }, [goToPage, vacios])

  const { responsables } = extra
  const estadosQ = useOpcionesEstadosAcompQuery(aplicadas.establecimientoId)
  const estadosData = estadosQ.data?.[extra.estados]
  const estados = useMemo(() => (estadosData ?? []).map((e) => ({ value: e.valor, label: e.nombre })), [estadosData])
  const opciones = useMemo(
    () => ({ sedes: delBorrador.sedeOpciones, jornadas: delBorrador.jornadaOpciones, estados, responsables }),
    [delBorrador.sedeOpciones, delBorrador.jornadaOpciones, estados, responsables],
  )

  return {
    search,
    filtros,
    hayFiltros: Boolean(search) || Object.values(filtros).some(Boolean),
    establecimientoId: aplicadas.establecimientoId,
    sinEstablecimiento: aplicadas.sinSedes,
    /** Sedes en varios establecimientos y ninguna elegida: no se consulta, y no es que no haya filas. */
    faltaElegirSede: aplicadas.establecimientoId == null && aplicadas.sedeOpciones.length > 0,
    onSearchChange,
    applyFilters,
    onClearAll,
    onDraftChange: setBorrador,
    opciones,
  }
}
