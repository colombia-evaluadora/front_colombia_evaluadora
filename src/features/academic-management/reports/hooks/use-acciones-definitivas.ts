import * as React from "react"

import { useNotify } from "@/components/notice/notice-context"

import type { GrupoPeriodo } from "@/features/academic-management/reports/api/types"
import type { DefinitivasDestino } from "@/features/academic-management/reports/components/dialogs/dialog-guardar-definitivas"
import type { DestinoPlanilla } from "@/features/academic-management/reports/components/pending-changes-banners"

interface Params {
  grupos: GrupoPeriodo[]
  periodos: number[]
  gruposAbiertosIds: number[]
  topeAlcanzado: boolean
  setPeriodos: (ids: number[]) => void
  setActiveTab: (id: number | undefined) => void
  setGruposAbiertos: (ids: number[], tab?: number) => void
  irAPlanilla: (destino: DestinoPlanilla) => void
}

/** Guardar definitivas (DEF.1/2) y los enlaces de las alertas de cierre (CIE.1-3): abrir el modal y moverse al grupo o a la planilla. */
export function useAccionesDefinitivas({
  grupos,
  periodos,
  gruposAbiertosIds,
  topeAlcanzado,
  setPeriodos,
  setActiveTab,
  setGruposAbiertos,
  irAPlanilla,
}: Params) {
  const { notify } = useNotify()
  const [destino, setDestino] = React.useState<DefinitivasDestino | null>(null)

  const handleGuardarDefinitivas = React.useCallback(
    (grupoId: number, periodoId: number, etiqueta: string) =>
      setDestino({
        grupoId,
        grupo: grupos.find((g) => g.grupoId === grupoId)?.grupoNombre ?? String(grupoId),
        periodoId,
        periodo: etiqueta,
      }),
    [grupos],
  )

  function handleIrAlGrupo(grupoId: number, periodoId: number) {
    if (!periodos.includes(periodoId)) setPeriodos([...periodos, periodoId])
    if (gruposAbiertosIds.includes(grupoId)) setActiveTab(grupoId)
    else if (!topeAlcanzado) setGruposAbiertos([...gruposAbiertosIds, grupoId], grupoId)
  }

  function handleIrAPlanillaDeCierre(grupoId: number, asignaturaId: number, periodoId: number) {
    irAPlanilla({ grupoId, asignaturaId, periodoId })
  }

  return {
    handleGuardarDefinitivas,
    handleIrAlGrupo,
    handleIrAPlanillaDeCierre,
    dialogoGuardar: {
      destino,
      onOpenChange: (open: boolean) => {
        if (!open) setDestino(null)
      },
      onGuardadas: notify,
    },
    onCerrada: notify,
  }
}
