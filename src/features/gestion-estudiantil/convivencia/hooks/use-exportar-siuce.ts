import { useState } from "react"

import { useNotify } from "@/components/notice/notice-context"
import type { Notice } from "@/components/notice/notice-banner"
import { formatDateValue } from "@/lib/date-value"
import { getErrorMessage } from "@/lib/api-client"

import type { SiuceFiltros } from "@/features/gestion-estudiantil/convivencia/api/comite-types"
import { contarSinFechaSiuce, descargarSiuce } from "@/features/gestion-estudiantil/convivencia/api/descargar-reportes"
import { SIUCE_COLUMNAS } from "@/features/gestion-estudiantil/convivencia/api/siuce-columnas"
import { erroresExportarSiuce, textoSinCasos, textoSinFecha } from "@/features/gestion-estudiantil/convivencia/utils/siuce"

/** G.2.CAS.SIU.1 no ofrece elegir columnas: el archivo lleva todas, en el orden del reporte. */
const TODAS = SIUCE_COLUMNAS.map((c) => c.clave)

/** Estado y descarga de «Exportar para el SIUCE»: rango de la Fecha de los hechos y pendientes de reporte. */
export function useExportarSiuce(onClose: () => void) {
  const { notify } = useNotify()
  const [desde, setDesde] = useState("")
  const [hasta, setHasta] = useState("")
  const [soloPendientes, setSoloPendientes] = useState(false)
  const [intento, setIntento] = useState(false)
  const [pending, setPending] = useState(false)
  const [notice, setNotice] = useState<Notice | null>(null)

  const errores = erroresExportarSiuce(desde, hasta, TODAS)
  const ver = intento ? errores : { rango: undefined, columnas: undefined }

  function cerrar() {
    setDesde("")
    setHasta("")
    setSoloPendientes(false)
    setIntento(false)
    setNotice(null)
    onClose()
  }

  async function exportar() {
    setIntento(true)
    if (Object.values(errores).some(Boolean)) return
    setPending(true)
    setNotice(null)
    try {
      const filtros: SiuceFiltros = { BASE_FECHA: "HECHOS", DESDE: desde, HASTA: hasta, SOLO_PENDIENTES: soloPendientes }
      const [r, sinFecha] = await Promise.all([descargarSiuce(filtros, TODAS), contarSinFechaSiuce(filtros)])
      if (r.status === "error") setNotice({ id: Date.now(), message: r.message })
      // Sin filas no hay archivo: el diálogo sigue abierto para corregir el rango.
      else if (r.filas === 0) setNotice({ id: Date.now(), message: textoSinCasos(soloPendientes, sinFecha) })
      else {
        const fuera = textoSinFecha(sinFecha)
        notify(`${r.message} ${fuera}`.trim(), { variant: fuera ? "warning" : "success" })
        cerrar()
      }
    } catch (error) {
      setNotice({ id: Date.now(), message: getErrorMessage(error) })
    } finally {
      setPending(false)
    }
  }

  return {
    desde,
    hasta,
    setDesde: (d: Date | undefined) => setDesde(d ? formatDateValue(d) : ""),
    setHasta: (d: Date | undefined) => setHasta(d ? formatDateValue(d) : ""),
    soloPendientes,
    setSoloPendientes,
    ver,
    notice,
    cerrarNotice: () => setNotice(null),
    pending,
    cerrar,
    exportar,
  }
}
