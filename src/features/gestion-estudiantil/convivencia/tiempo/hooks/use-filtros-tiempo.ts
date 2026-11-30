import { useMemo, useState } from "react"
import { useQuery } from "@tanstack/react-query"

import {
  fetchPeriodosGe,
  opcionesGeKeys,
  useAniosGeQuery,
} from "@/features/gestion-estudiantil/commons/api/use-opciones-ge"
import { fetchOpcionesGrupos } from "@/features/gestion-estudiantil/commons/api/use-opciones-grupos"
import type { Opcion } from "@/features/gestion-estudiantil/commons/utils/opcion"
import { tiempoKeys } from "@/features/gestion-estudiantil/convivencia/tiempo/api/query-keys"
import {
  FILTROS_TIEMPO_VACIOS,
  type AccesoTiempo,
  type FiltrosTiempo,
  type TipoSituacion,
} from "@/features/gestion-estudiantil/convivencia/tiempo/api/types"

const unicas = (pares: Array<[number, string]>): Opcion[] =>
  [...new Map(pares).entries()].map(([id, label]) => ({ value: String(id), label }))

const aNumeros = (v: string[]) => v.map(Number)

/**
 * Filtros de «En el tiempo» y sus opciones. Sede, Jornada y Grupo se encadenan sobre los grupos del período
 * vigente; Año y Período salen de la cascada de GE de la primera sede elegida (esos endpoints piden sede).
 * Lo que la versión del usuario fija (`tipos_fijos`, `grupos_fijos`) se manda siempre y no se edita.
 */
export function useFiltrosTiempo(acceso: AccesoTiempo | undefined) {
  const [elegidos, setElegidos] = useState<FiltrosTiempo>(FILTROS_TIEMPO_VACIOS)

  const grupos = useQuery({
    queryKey: tiempoKeys.opcionesGrupos(),
    queryFn: fetchOpcionesGrupos,
    staleTime: 5 * 60_000,
  })

  const primeraSede = elegidos.sedes[0] ?? null
  const anios = useAniosGeQuery(primeraSede)
  const anio = elegidos.anos[0] ?? null
  const periodos = useQuery({
    queryKey: [...opcionesGeKeys.periodos({ sedeId: primeraSede, anio, jornadaId: elegidos.jornadas[0] ?? null })],
    queryFn: () => fetchPeriodosGe({ sedeId: primeraSede, anio, jornadaId: elegidos.jornadas[0] ?? null }),
    enabled: primeraSede != null && anio != null,
    staleTime: 60_000,
  })

  const opciones = useMemo(() => {
    const filas = grupos.data ?? []
    const enSede = elegidos.sedes.length ? filas.filter((g) => elegidos.sedes.includes(g.fk_tsede)) : filas
    const enJornada = elegidos.jornadas.length ? enSede.filter((g) => elegidos.jornadas.includes(g.fk_tlv_jornada)) : enSede
    return {
      sedes: unicas(filas.map((g) => [g.fk_tsede, g.sede_nombre])),
      jornadas: unicas(enSede.map((g) => [g.fk_tlv_jornada, g.jornada_nombre])),
      grupos: enJornada.map((g) => ({ value: String(g.fk_tgrupo), label: g.grupo_etiqueta })),
      anos: (anios.data ?? []).map((a) => ({ value: String(a.anio), label: String(a.anio) })),
      periodos: (periodos.data ?? []).map((p) => ({ value: String(p.id), label: p.nombre })),
    }
  }, [grupos.data, elegidos.sedes, elegidos.jornadas, anios.data, periodos.data])

  const tiposFijos = (acceso?.tipos_fijos ?? []) as TipoSituacion[]
  const gruposFijos = acceso?.grupos_fijos ?? []

  // Al cambiar un nivel se descartan los hijos que ya no pertenecen a lo elegido.
  const cambiar = (parcial: Partial<FiltrosTiempo>) => setElegidos((prev) => ({ ...prev, ...parcial }))
  const cambiarSedes = (v: string[]) => cambiar({ sedes: aNumeros(v), jornadas: [], grupos: [], anos: [], periodosEvaluacion: [] })
  const cambiarJornadas = (v: string[]) => cambiar({ jornadas: aNumeros(v), grupos: [], periodosEvaluacion: [] })
  const cambiarAnos = (v: string[]) => cambiar({ anos: aNumeros(v), periodosEvaluacion: [] })

  /** Filtros que van al servidor: lo elegido más lo que la versión fija. */
  const efectivos: FiltrosTiempo = {
    ...elegidos,
    grupos: gruposFijos.length ? gruposFijos : elegidos.grupos,
    tipos: tiposFijos.length ? tiposFijos : elegidos.tipos,
  }

  return {
    elegidos,
    efectivos,
    opciones,
    tiposFijos,
    gruposFijos,
    cambiarSedes,
    cambiarJornadas,
    cambiarGrupos: (v: string[]) => cambiar({ grupos: aNumeros(v) }),
    cambiarAnos,
    cambiarPeriodos: (v: string[]) => cambiar({ periodosEvaluacion: aNumeros(v) }),
    alternarTipo: (t: TipoSituacion) =>
      cambiar({ tipos: elegidos.tipos.includes(t) ? elegidos.tipos.filter((x) => x !== t) : [...elegidos.tipos, t] }),
    hayFiltros: Object.values(elegidos).some((v) => v.length > 0),
    limpiar: () => setElegidos(FILTROS_TIEMPO_VACIOS),
  }
}

export type FiltrosTiempoEstado = ReturnType<typeof useFiltrosTiempo>
