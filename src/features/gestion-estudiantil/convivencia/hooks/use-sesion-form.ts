import { useMemo, useState } from "react"

import { queueNotice, useNotify } from "@/components/notice/notice-context"
import { getErrorMessage } from "@/lib/api-client"

import type { ComiteDetalle, SesionDetalle } from "@/features/gestion-estudiantil/convivencia/api/comite-types"
import {
  useActualizarSesionMutation,
  useCrearSesionMutation,
  useRegistrarDesdeConvocatoriaMutation,
} from "@/features/gestion-estudiantil/convivencia/api/mutations/comite"
import { codigoDe, useCatalogo } from "@/features/gestion-estudiantil/commons/api/use-catalogo"
import { useQuorumQuery } from "@/features/gestion-estudiantil/convivencia/api/query/use-comite-query"
import { enfocarPrimerError } from "@/features/gestion-estudiantil/commons/utils/validaciones"
import { useComiteNavegacion } from "@/features/gestion-estudiantil/convivencia/hooks/use-comite-navegacion"
import {
  asistentesVigentes,
  casoVacio,
  desdeConvocatoria,
  desdeSesion,
  eleccionVacia,
  integrantesVigentesEn,
  invitadoVacio,
  sesionConErrores,
  sesionInput,
  validarSesion,
  valoresSesionVacios,
  type CasoFila,
  type EleccionFila,
  type InvitadoFila,
  type ValoresSesion,
} from "@/features/gestion-estudiantil/convivencia/utils/comite"

interface Params {
  periodo: number
  comite: ComiteDetalle
  /** Sesión que se modifica; ausente al crear. */
  sesion?: SesionDetalle
  /** Convocatoria que se registra como sesión (G.2.COM.SES.3c): precarga sus datos y la pasa a Realizada. */
  convocatoria?: SesionDetalle
}

/** Estado, cálculo de asistentes vigentes y quórum, validación y envío de Nueva sesión / Modificar (G.2.COM.SES.3). */
export function useSesionForm({ periodo, comite, sesion, convocatoria }: Params) {
  const editar = sesion != null
  const { notify } = useNotify()
  const nav = useComiteNavegacion()
  const [v, setV] = useState<ValoresSesion>(() =>
    sesion ? desdeSesion(sesion) : convocatoria ? desdeConvocatoria(convocatoria) : valoresSesionVacios(),
  )
  const [intento, setIntento] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const crear = useCrearSesionMutation()
  const registrarConvocatoria = useRegistrarDesdeConvocatoriaMutation()
  const actualizar = useActualizarSesionMutation()

  const set = (patch: Partial<ValoresSesion>) => setV((prev) => ({ ...prev, ...patch }))

  /** Integrantes vigentes en la fecha elegida; se recalculan al cambiarla. */
  const vigentes = useMemo(() => integrantesVigentesEn(comite.integrantes, v.fecha), [comite.integrantes, v.fecha])
  const asistentes = asistentesVigentes(v.asistentes, vigentes)
  const total = vigentes.length
  // El quórum lo calcula el servidor según el criterio del Comité (Regla 23); aquí solo se muestra.
  const quorum = useQuorumQuery(comite.fk_comite, v.fecha, asistentes, total > 0)

  const tipos = useCatalogo("TIPO_SESION_COMITE")
  const conformacion = codigoDe(tipos, v.tipo) === "CONFORMACION"

  const errores = useMemo(
    () => (intento ? validarSesion({ ...v, asistentes }, conformacion) : { invitados: {}, casos: {}, eleccion: {} }),
    [intento, v, asistentes, conformacion],
  )

  const cambiarFecha = (fecha: string) =>
    setV((prev) => {
      const vigentesNuevos = integrantesVigentesEn(comite.integrantes, fecha)
      const ids = new Set(vigentesNuevos.map((i) => String(i.id)))
      // Quien ya no es vigente en la nueva fecha deja de figurar como asistente, quien elabora o elegido.
      const nuevos = asistentesVigentes(prev.asistentes, vigentesNuevos)
      return {
        ...prev,
        fecha,
        asistentes: nuevos,
        elabora: prev.elabora && nuevos.includes(Number(prev.elabora)) ? prev.elabora : "",
        eleccion: prev.eleccion.map((e) => (e.integrante && !ids.has(e.integrante) ? { ...e, integrante: "" } : e)),
      }
    })

  const marcarAsistente = (id: number, asistio: boolean) =>
    set({
      asistentes: asistio ? [...new Set([...v.asistentes, id])] : v.asistentes.filter((a) => a !== id),
      ...(!asistio && v.elabora === String(id) ? { elabora: "" } : {}),
    })

  const cambiarEleccion = (key: string, patch: Partial<EleccionFila>) =>
    set({ eleccion: v.eleccion.map((e) => (e.key === key ? { ...e, ...patch } : e)) })

  const cambiarInvitado = (key: string, patch: Partial<InvitadoFila>) =>
    set({ invitados: v.invitados.map((i) => (i.key === key ? { ...i, ...patch } : i)) })
  const cambiarCaso = (key: string, patch: Partial<CasoFila>) =>
    set({ casos: v.casos.map((c) => (c.key === key ? { ...c, ...patch } : c)) })

  async function guardar() {
    setIntento(true)
    const e = validarSesion({ ...v, asistentes }, conformacion)
    if (sesionConErrores(e)) {
      notify("Revise los campos marcados.", { variant: "error" })
      enfocarPrimerError()
      return
    }
    if (total === 0) {
      notify("No hay integrantes vigentes del comité en esa fecha.", { variant: "error" })
      return
    }
    setGuardando(true)
    try {
      const input = sesionInput({ ...v, asistentes }, conformacion)
      if (editar) await actualizar.mutateAsync({ sesionId: sesion.id, ...input })
      else if (convocatoria) await registrarConvocatoria.mutateAsync({ sesionId: convocatoria.id, ...input })
      else await crear.mutateAsync({ comiteId: comite.fk_comite as number, ...input })
      queueNotice(editar ? "Sesión modificada." : "Sesión registrada.", { variant: "success" })
      if (editar) nav.aSesion(sesion.id)
      else nav.aPestana(periodo)
    } catch (error) {
      notify(getErrorMessage(error), { variant: "error" })
    } finally {
      setGuardando(false)
    }
  }

  return {
    editar,
    desdeConvocatoria: convocatoria != null,
    v,
    set,
    errores,
    intento,
    guardando,
    vigentes,
    asistentes,
    total,
    quorum,
    conformacion,
    agregarEleccion: () => set({ eleccion: [...v.eleccion, eleccionVacia()] }),
    cambiarEleccion,
    quitarEleccion: (key: string) => set({ eleccion: v.eleccion.filter((e) => e.key !== key) }),
    cambiarFecha,
    marcarAsistente,
    agregarInvitado: () => set({ invitados: [...v.invitados, invitadoVacio()] }),
    cambiarInvitado,
    quitarInvitado: (key: string) => set({ invitados: v.invitados.filter((i) => i.key !== key) }),
    agregarCaso: () => set({ casos: [...v.casos, casoVacio()] }),
    cambiarCaso,
    quitarCaso: (key: string) => set({ casos: v.casos.filter((c) => c.key !== key) }),
    guardar,
    volver: () => (editar ? nav.aSesion(sesion.id) : nav.aPestana(periodo)),
  }
}

export type SesionFormState = ReturnType<typeof useSesionForm>
