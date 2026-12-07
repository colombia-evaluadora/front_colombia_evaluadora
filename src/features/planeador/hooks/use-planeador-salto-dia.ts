import * as React from "react"

/**
 * Si tras cambiar filtros el día activo llega vacío, salta una vez al día ocupado más cercano que informa la
 * respuesta (`diaSiguiente` primero, luego `diaAnterior`). `filtros` identifica la combinación de filtros.
 */
export function usePlaneadorSaltoDia({
  resultado,
  esPlaceholder,
  filtros,
  dia,
  setDia,
}: {
  resultado: { rows: unknown[]; diaAnterior?: string | null; diaSiguiente?: string | null } | undefined
  esPlaceholder: boolean
  filtros: unknown[]
  dia: string
  setDia: (dia: string) => void
}): void {
  const firmaFiltros = JSON.stringify(filtros)
  const [firmaResuelta, setFirmaResuelta] = React.useState<string | null>(null)
  React.useEffect(() => {
    if (!resultado || esPlaceholder || firmaResuelta === firmaFiltros) return
    setFirmaResuelta(firmaFiltros)
    const destino = resultado.rows.length === 0 ? (resultado.diaSiguiente ?? resultado.diaAnterior) : null
    if (destino && destino !== dia) setDia(destino)
  })
}
