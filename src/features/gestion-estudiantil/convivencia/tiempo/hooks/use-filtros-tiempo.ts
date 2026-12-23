import { useMemo, useRef, useState } from "react"
import { useQuery } from "@tanstack/react-query"

import {
  fetchPeriodosGe,
  opcionesGeKeys,
  useAniosGeQuery,
  useJornadasGeQuery,
} from "@/features/gestion-estudiantil/commons/api/use-opciones-ge"
import { fetchOpcionesGrupos } from "@/features/gestion-estudiantil/commons/api/use-opciones-grupos"
import { tiempoKeys } from "@/features/gestion-estudiantil/convivencia/tiempo/api/query-keys"
import {
  FILTROS_TIEMPO_VACIOS,
  type AccesoTiempo,
  type FiltrosTiempo,
  type TipoSituacion,
} from "@/features/gestion-estudiantil/convivencia/tiempo/api/types"

export interface OpcionId {
  id: number
  label: string
}

const unicas = (pares: Array<[number, string]>): OpcionId[] =>
  [...new Map(pares).entries()].map(([id, label]) => ({ id, label }))

/**
 * Filtros de «En el tiempo» y sus opciones. Sede, Jornada y Grupo se encadenan sobre los grupos del período
 * vigente; Año, Período académico y Período de evaluación salen de la cascada de GE de la primera sede y
 * el primer año elegidos (esos endpoints piden sede). Lo que la versión del usuario fija (`tipos_fijos`,
 * `grupos_fijos`) se manda siempre y no se edita.
 */
export function useFiltrosTiempo(acceso: AccesoTiempo | undefined) {
  const [elegidos, setElegidos] = useState<FiltrosTiempo>(FILTROS_TIEMPO_VACIOS)
  // Lo que se edita en el panel de filtros; pasa a `elegidos` con «Aplicar filtros».
  const [borrador, setBorrador] = useState<FiltrosTiempo>(FILTROS_TIEMPO_VACIOS)
  const aplicados = useRef(elegidos)

  const grupos = useQuery({
    queryKey: tiempoKeys.opcionesGrupos(),
    queryFn: fetchOpcionesGrupos,
    staleTime: 5 * 60_000,
  })

  const primeraSede = borrador.sedes[0] ?? null
  const anio = borrador.anos[0] ?? null
  const jornadaId = borrador.jornadas[0] ?? null
  const anios = useAniosGeQuery(primeraSede)
  // Los períodos académicos viven en las jornadas del año (`periodoAcademicoId`).
  const jornadasAnio = useJornadasGeQuery(primeraSede, anio)
  const periodos = useQuery({
    queryKey: [...opcionesGeKeys.periodos({ sedeId: primeraSede, anio, jornadaId })],
    queryFn: () => fetchPeriodosGe({ sedeId: primeraSede, anio, jornadaId }),
    enabled: primeraSede != null && anio != null,
    staleTime: 60_000,
  })

  const opciones = useMemo(() => {
    const filas = grupos.data ?? []
    const enSede = borrador.sedes.length ? filas.filter((g) => borrador.sedes.includes(g.fk_tsede)) : filas
    const enJornada = borrador.jornadas.length ? enSede.filter((g) => borrador.jornadas.includes(g.fk_tlv_jornada)) : enSede
    return {
      sedes: unicas(filas.map((g) => [g.fk_tsede, g.sede_nombre])),
      jornadas: unicas(enSede.map((g) => [g.fk_tlv_jornada, g.jornada_nombre])),
      grupos: enJornada.map((g) => ({ id: g.fk_tgrupo, label: g.grupo_etiqueta })),
      anos: (anios.data ?? []).map((a) => ({ id: a.anio, label: String(a.anio) })),
      periodosAcademicos: unicas(
        (jornadasAnio.data ?? [])
          .filter((j) => j.periodoAcademicoId != null)
          .map((j) => [j.periodoAcademicoId, j.periodoAcademicoNombre ?? `Período ${j.periodoAcademicoId}`]),
      ),
      periodosEvaluacion: (periodos.data ?? []).map((p) => ({ id: p.id, label: p.nombre })),
    }
  }, [grupos.data, borrador.sedes, borrador.jornadas, anios.data, jornadasAnio.data, periodos.data])

  const tiposFijos = (acceso?.tipos_fijos ?? []) as TipoSituacion[]
  const gruposFijos = acceso?.grupos_fijos ?? []

  // Al cambiar un nivel se descartan los hijos que ya no pertenecen a lo elegido.
  const cambiar = (parcial: Partial<FiltrosTiempo>) => setBorrador((prev) => ({ ...prev, ...parcial }))

  /** Filtros que van al servidor: lo elegido más lo que la versión fija. */
  const efectivos: FiltrosTiempo = {
    ...elegidos,
    grupos: gruposFijos.length ? gruposFijos : elegidos.grupos,
    tipos: tiposFijos.length ? tiposFijos : elegidos.tipos,
  }

  return {
    elegidos,
    borrador,
    efectivos,
    opciones,
    tiposFijos,
    gruposFijos,
    cambiarSedes: (v: number[]) =>
      cambiar({ sedes: v, jornadas: [], grupos: [], anos: [], periodosAcademicos: [], periodosEvaluacion: [] }),
    cambiarJornadas: (v: number[]) => cambiar({ jornadas: v, grupos: [], periodosEvaluacion: [] }),
    cambiarGrupos: (v: number[]) => cambiar({ grupos: v }),
    cambiarAnos: (v: number[]) => cambiar({ anos: v, periodosAcademicos: [], periodosEvaluacion: [] }),
    cambiarPeriodosAcademicos: (v: number[]) => cambiar({ periodosAcademicos: v }),
    cambiarPeriodosEvaluacion: (v: number[]) => cambiar({ periodosEvaluacion: v }),
    cambiarTipos: (v: TipoSituacion[]) => cambiar({ tipos: v }),
    cantidadFiltros: Object.values(elegidos).filter((v) => v.length > 0).length,
    /** Descarta lo editado sin aplicar: el panel se abre y se cierra con lo aplicado. */
    reiniciarBorrador: () => setBorrador(aplicados.current),
    aplicar: (filtros: FiltrosTiempo) => {
      setBorrador(filtros)
      aplicados.current = filtros
      setElegidos(filtros)
    },
  }
}

export type FiltrosTiempoEstado = ReturnType<typeof useFiltrosTiempo>
