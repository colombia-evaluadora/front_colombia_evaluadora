import * as React from "react"

import { Button } from "@/components/ui/button"

import { usePendientesResumenQuery } from "@/features/academic-management/reports/api/query/use-pendientes-query"
import type { PendientesResumen } from "@/features/academic-management/reports/api/types"
import { Banner } from "@/features/academic-management/reports/components/pending-changes-banners"
import {
  PendientesSheet,
  type VistaPendientes,
} from "@/features/academic-management/reports/components/sheets/pendientes-sheet"
import { textoAvisoPendientes } from "@/features/academic-management/reports/utils/definitivas-textos"

interface Props {
  grupos: number[]
  /** Períodos reales a la vista; vacío = todos los No calificables sin definitivas. */
  periodos: number[]
}

/** A.5.PEN.1: un aviso por período finalizado con evaluaciones pendientes y el panel lateral con el detalle. */
export function AvisoPendientes({ grupos, periodos }: Props) {
  const resumen = usePendientesResumenQuery({ grupos, periodos })
  const [abierto, setAbierto] = React.useState<{ resumen: PendientesResumen; vista: VistaPendientes } | null>(null)
  const [visible, setVisible] = React.useState<PendientesResumen | null>(null)
  const avisos = resumen.data ?? []

  const abrir = (r: PendientesResumen, vista: VistaPendientes) => {
    setVisible(r)
    setAbierto({ resumen: r, vista })
  }

  if (avisos.length === 0 && visible == null) return null

  return (
    <>
      {avisos.length > 0 && (
        <div className="mb-4 flex flex-col gap-3">
          {avisos.map((r) => (
            <Banner
              key={r.periodoId}
              color="orange"
              titulo={`${r.periodo} finalizado: hay evaluaciones pendientes`}
              descripcion={textoAvisoPendientes(r)}
            >
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" color="neutral" size="sm" onClick={() => abrir(r, "responsables")}>
                  Ver por Responsable de enseñanza
                </Button>
                <Button type="button" variant="outline" color="neutral" size="sm" onClick={() => abrir(r, "estudiantes")}>
                  Ver por estudiante
                </Button>
              </div>
            </Banner>
          ))}
        </div>
      )}
      {visible && (
        <PendientesSheet
          open={abierto != null}
          onOpenChange={(open) => !open && setAbierto(null)}
          grupos={grupos}
          periodoId={visible.periodoId}
          periodo={visible.periodo}
          vista={abierto?.vista ?? "responsables"}
          onVistaChange={(vista) => setAbierto((actual) => (actual ? { ...actual, vista } : actual))}
        />
      )}
    </>
  )
}
