import type { ReactNode } from "react"

import {
  BotonGenerarDocumento,
  type PeriodoDocumento,
} from "@/features/academic-management/reports/components/dialogs/boton-generar-documento"

interface AccionesGenerarInformeProps {
  grupoId: number | null
  /** Formativo: informes narrativos; Evaluativo: boletín de período e informe final. */
  esFormativo: boolean
  /** Períodos reales marcados en el filtro. */
  periodos: PeriodoDocumento[]
  finalMarcado: boolean
  matriculaIds: number[]
  /** El botón del boletín de período (Evaluativo), con su propio flujo de avisos. */
  boletin: ReactNode
}

/** Los botones de generación de la cabecera según el enfoque del grupo y lo marcado en «Período e informe». */
export function AccionesGenerarInforme({
  grupoId,
  esFormativo,
  periodos,
  finalMarcado,
  matriculaIds,
  boletin,
}: AccionesGenerarInformeProps) {
  const hayPeriodos = periodos.length > 0
  const hayVarios = hayPeriodos && finalMarcado

  return (
    <>
      {finalMarcado && (
        <BotonGenerarDocumento
          documento={esFormativo ? "narrativo-final" : "final"}
          etiqueta={esFormativo ? "Generar informe narrativo final" : "Generar informe final"}
          grupoId={grupoId}
          matriculaIds={matriculaIds}
          primario={!hayVarios}
        />
      )}
      {hayPeriodos &&
        (esFormativo ? (
          <BotonGenerarDocumento
            documento="narrativo-periodo"
            etiqueta="Generar informe narrativo de período"
            grupoId={grupoId}
            matriculaIds={matriculaIds}
            periodos={periodos}
          />
        ) : (
          boletin
        ))}
      {!hayPeriodos && !finalMarcado && !esFormativo && boletin}
    </>
  )
}
