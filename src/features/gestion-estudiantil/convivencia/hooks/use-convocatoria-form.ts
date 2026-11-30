import { useState } from "react"

import { useNotify } from "@/components/notice/notice-context"

import { codigoDe, useCatalogo } from "@/features/gestion-estudiantil/commons/api/use-catalogo"
import type { ConvocatoriaInput, PeriodoComite, SesionDetalle } from "@/features/gestion-estudiantil/convivencia/api/comite-types"
import { useActualizarConvocatoriaMutation, useConvocarMutation } from "@/features/gestion-estudiantil/convivencia/api/mutations/comite"
import { dia, HOY, LIM } from "@/features/gestion-estudiantil/convivencia/utils/comite"

export interface CasoElegido {
  id: number
  label: string
}

export interface ValoresConvocatoria {
  tipo: string
  fecha: string
  /** `HH:mm`. */
  hora: string
  lugar: string
  objetivo: string
  ordenDia: string
  casos: CasoElegido[]
}

export interface ErroresConvocatoria {
  tipo?: string
  fecha?: string
  hora?: string
  lugar?: string
  objetivo?: string
  ordenDia?: string
}

export const CONVOCATORIA_VACIA: ValoresConvocatoria = { tipo: "", fecha: "", hora: "", lugar: "", objetivo: "", ordenDia: "", casos: [] }

/** Precarga de Modificar convocatoria. */
export const valoresDeConvocatoria = (s: SesionDetalle): ValoresConvocatoria => ({
  tipo: String(s.fk_tlv_tipo),
  fecha: dia(s.fecha),
  hora: s.hora ? s.hora.slice(0, 5) : "",
  lugar: s.lugar ?? "",
  objetivo: s.objetivo ?? "",
  ordenDia: s.orden_dia ?? "",
  casos: s.casos.map((c) => ({ id: c.fk_caso, label: `Caso ${c.numero}` })),
})

/** La fecha de la convocatoria no es anterior a hoy ni al inicio del período, ni posterior a su fin. */
export function limitesFecha(periodo: PeriodoComite) {
  const inicio = dia(periodo.fecha_inicio)
  const hoy = HOY()
  return { min: inicio > hoy ? inicio : hoy, max: dia(periodo.fecha_fin) }
}

export function validarConvocatoria(v: ValoresConvocatoria, limites: { min: string; max: string }): ErroresConvocatoria {
  const e: ErroresConvocatoria = {}
  if (!v.tipo) e.tipo = "Elija el tipo de sesión."
  if (!v.fecha) e.fecha = "Indique la fecha de la sesión."
  else if (v.fecha < limites.min) e.fecha = "No puede ser anterior a hoy ni al inicio del período."
  else if (limites.max && v.fecha > limites.max) e.fecha = "No puede ser posterior al fin del período."
  if (!v.hora) e.hora = "Indique la hora."
  if (!v.lugar.trim()) e.lugar = "Indique el lugar."
  else if (v.lugar.trim().length > LIM.lugar) e.lugar = `Máximo ${LIM.lugar} caracteres.`
  if (v.objetivo.length > LIM.objetivo) e.objetivo = `Máximo ${LIM.objetivo} caracteres.`
  if (v.ordenDia.length > LIM.ordenDia) e.ordenDia = `Máximo ${LIM.ordenDia} caracteres.`
  return e
}

interface Params {
  comite: number
  periodo: PeriodoComite
  /** Convocatoria que se modifica, con sus datos cargados; ausente al convocar. */
  convocatoria?: SesionDetalle
  onClose: () => void
}

/** Estado y envío de Convocar sesión (G.2.COM.SES.6) y Modificar convocatoria (G.2.COM.SES.6a). */
export function useConvocatoriaForm({ comite, periodo, convocatoria, onClose }: Params) {
  const editar = convocatoria != null
  const { notify } = useNotify()
  const tipos = useCatalogo("TIPO_SESION_COMITE")
  const [inicial] = useState<ValoresConvocatoria>(() => (convocatoria ? valoresDeConvocatoria(convocatoria) : CONVOCATORIA_VACIA))
  const [v, setV] = useState<ValoresConvocatoria>(inicial)
  const [intento, setIntento] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const convocar = useConvocarMutation()
  const actualizar = useActualizarConvocatoriaMutation()

  const limites = limitesFecha(periodo)
  const errores = intento ? validarConvocatoria(v, limites) : {}
  // Una sesión de Conformación no lleva casos a tratar: se elige a los integrantes al registrarla.
  const conformacion = codigoDe(tipos, v.tipo) === "CONFORMACION"
  const cambio = JSON.stringify(v) !== JSON.stringify(inicial)
  const pending = convocar.isPending || actualizar.isPending

  const set = (patch: Partial<ValoresConvocatoria>) => setV((prev) => ({ ...prev, ...patch }))

  async function guardar() {
    setIntento(true)
    setError(null)
    if (Object.keys(validarConvocatoria(v, limites)).length > 0) return
    const body: ConvocatoriaInput = {
      FK_TLV_TIPO: Number(v.tipo),
      FECHA: v.fecha,
      HORA: v.hora,
      LUGAR: v.lugar.trim(),
      OBJETIVO: v.objetivo.trim() || null,
      ORDEN_DIA: v.ordenDia.trim() || null,
      CASOS: conformacion ? [] : v.casos.map((c) => c.id),
    }
    try {
      if (editar) await actualizar.mutateAsync({ sesionId: convocatoria.id, ...body })
      else await convocar.mutateAsync({ comiteId: comite, ...body })
      notify(editar ? "Convocatoria modificada." : "Sesión convocada.", { variant: "success" })
      onClose()
    } catch (e) {
      setError(e)
    }
  }

  return {
    editar,
    v,
    set,
    // Al pasar a Conformación se descartan los casos elegidos.
    elegirTipo: (tipo: string) => set({ tipo, ...(codigoDe(tipos, tipo) === "CONFORMACION" && { casos: [] }) }),
    errores: errores as ErroresConvocatoria,
    error,
    pending,
    cambio,
    conformacion,
    limites,
    guardar,
  }
}
