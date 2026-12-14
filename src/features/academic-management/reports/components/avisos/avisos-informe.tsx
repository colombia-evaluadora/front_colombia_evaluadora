import * as React from "react"

import type { GrupoPeriodo } from "@/features/academic-management/reports/api/types"
import { AvisosCierre } from "@/features/academic-management/reports/components/avisos/aviso-cierre"
import { AvisoPendientes } from "@/features/academic-management/reports/components/avisos/aviso-pendientes"
import type { FiltrosInforme } from "@/features/academic-management/reports/components/informe-filtros"

interface Props {
  filtros: FiltrosInforme
  /** Los grupos de la cascada (sede, año y jornada). */
  grupos: GrupoPeriodo[]
  /** Períodos reales a la vista. */
  periodos: number[]
  onIrAlGrupo: (grupoId: number, periodoId: number) => void
  onIrAPlanilla: (grupoId: number, asignaturaId: number, periodoId: number) => void
  onCerrada: (mensaje: string) => void
}

/** Avisos sobre el listado: evaluaciones pendientes por período (PEN.1) y lo que frena el cierre académico (CIE.1-3). */
export function AvisosInforme({ filtros, grupos, periodos, onIrAlGrupo, onIrAPlanilla, onCerrada }: Props) {
  const gruposIds = React.useMemo(() => grupos.map((g) => g.grupoId), [grupos])
  const alcanceCierre = React.useMemo(
    () => ({ sedeId: filtros.sedeId, anio: filtros.anio, jornadaId: filtros.jornadaId }),
    [filtros.sedeId, filtros.anio, filtros.jornadaId],
  )

  return (
    <>
      <AvisoPendientes grupos={gruposIds} periodos={periodos} />
      <AvisosCierre
        alcance={alcanceCierre}
        onIrAlGrupo={onIrAlGrupo}
        onIrAPlanilla={onIrAPlanilla}
        onCerrada={onCerrada}
      />
    </>
  )
}
