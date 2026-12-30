"use no memo"

import { useState } from "react"

import { useNotify } from "@/components/notice/notice-context"
import { getErrorMessage } from "@/lib/api-client"
import { enfocarPrimerError } from "@/features/gestion-estudiantil/commons/utils/validaciones"
import {
  CODIGO,
  codigoDeOpcion,
  formDesdeDetalle,
  integranteVacio,
  seccionDeError,
  type FormCaracterizacion,
  type IntegranteForm,
  type ListasCaracterizacion,
} from "@/features/gestion-estudiantil/prevencion/utils/formularios-caracterizacion"
import { useGuardarFamilia } from "@/features/portal/seguimiento/familia/api/mutations/use-guardar-familia"
import type { DatosFamilia } from "@/features/portal/seguimiento/familia/api/types"
import {
  contextoDe,
  datosParaGuardar,
  errorServidorFamilia,
  hayCambios,
  validarFamilia,
  type ErrorServidorFamilia,
} from "@/features/portal/seguimiento/familia/utils/familia"
import { avisarExito } from "@/features/portal/utils/avisos"

/** Sección plegable de cada prefijo de error. */
const SECCION: Record<string, string> = {
  hogar: "nucleo",
  integrante: "nucleo",
  vivienda: "vivienda",
  internet: "internet",
  socio: "socio",
  situacion: "situacion",
  trayectoria: "trayectoria",
}

/** Estado, validación y guardado de W.15. Guardar es confirmar; el 400 del back se muestra tal cual. */
export function useFamiliaForm(matriculaId: number, datos: DatosFamilia, listas: ListasCaracterizacion) {
  const { notify } = useNotify()
  const guardarMutation = useGuardarFamilia()
  const lectura = !datos.puede_modificar
  const [base, setBase] = useState<FormCaracterizacion>(() => formDesdeDetalle(datos))
  const [v, setV] = useState<FormCaracterizacion>(base)
  const [intento, setIntento] = useState(false)
  const [editando, setEditando] = useState<string | null>(null)
  const [errorServidor, setErrorServidor] = useState<ErrorServidorFamilia | null>(null)
  const set = (parche: Partial<FormCaracterizacion>) => {
    setV((actual) => ({ ...actual, ...parche }))
    setErrorServidor(null)
  }

  const contexto = contextoDe(datos, listas)
  const errores = validarFamilia(v, contexto)
  const error = (clave: string) =>
    (intento ? errores[clave] : undefined) ?? (errorServidor?.clave === clave ? errorServidor.mensaje : undefined)
  const seccionConError = (seccion: string) =>
    (intento && Object.keys(errores).some((k) => SECCION[seccionDeError(k)] === seccion)) ||
    (errorServidor?.clave != null && SECCION[seccionDeError(errorServidor.clave)] === seccion)

  const agregarIntegrante = () => {
    const nuevo = integranteVacio()
    set({ integrantes: [...v.integrantes, nuevo] })
    setEditando(nuevo.clave)
  }
  const quitarIntegrante = (clave: string) => set({ integrantes: v.integrantes.filter((i) => i.clave !== clave) })
  const cambiarIntegrante = (clave: string, parche: Partial<IntegranteForm>) =>
    set({ integrantes: v.integrantes.map((i) => (i.clave === clave ? { ...i, ...parche } : i)) })

  // Cambiar la respuesta principal avisa antes de limpiar las selecciones previas.
  const [pendiente, setPendiente] = useState<{ campo: "servicios" | "programas"; valor: string } | null>(null)
  // Al cancelar, el combo ya mostró la opción nueva: se vuelve a montar para que muestre la vigente.
  const [reinicios, setReinicios] = useState(0)
  const cambiarInfoServicios = (valor: string) => {
    const deja = codigoDeOpcion(listas.INFO_SERVICIOS_VIVIENDA, valor) !== CODIGO.serviciosIdentificados
    if (deja && v.servicios.length > 0) setPendiente({ campo: "servicios", valor })
    else set({ infoServicios: valor })
  }
  const cambiarInfoProgramas = (valor: string) => {
    const deja = codigoDeOpcion(listas.INFO_PROGRAMAS_SOCIALES, valor) !== CODIGO.recibeProgramas
    if (deja && v.programas.length > 0) setPendiente({ campo: "programas", valor })
    else set({ infoProgramas: valor })
  }
  const confirmarLimpieza = () => {
    if (pendiente?.campo === "servicios") set({ infoServicios: pendiente.valor, servicios: [] })
    if (pendiente?.campo === "programas") set({ infoProgramas: pendiente.valor, programas: [] })
    setPendiente(null)
  }

  const cambios = hayCambios(v, base)
  const puedeGuardar = !lectura && (cambios || datos.estado !== "CONFIRMADA")

  const guardar = () => {
    setIntento(true)
    if (Object.keys(errores).length > 0) {
      notify("Revise los campos marcados.", { variant: "error" })
      enfocarPrimerError()
      return
    }
    const confirmado = v
    setErrorServidor(null)
    guardarMutation.mutate(
      { matriculaId, datos: datosParaGuardar(v, contexto) },
      {
        onSuccess: () => {
          setBase(confirmado)
          avisarExito(notify, "Datos de familia y vivienda guardados y confirmados.")
        },
        onError: (e) => {
          const mensaje = getErrorMessage(e)
          setErrorServidor(errorServidorFamilia(mensaje))
          notify(mensaje, { variant: "error" })
        },
      },
    )
  }

  return {
    lectura,
    detalle: datos,
    v,
    set,
    listas,
    error,
    errorServidor,
    seccionConError,
    reinicios,
    cambiarInfoServicios,
    cambiarInfoProgramas,
    pendienteLimpieza: pendiente,
    confirmarLimpieza,
    cancelarLimpieza: () => {
      setPendiente(null)
      setReinicios((n) => n + 1)
    },
    integrantes: {
      agregar: agregarIntegrante,
      quitar: quitarIntegrante,
      cambiar: cambiarIntegrante,
      editando,
      editar: setEditando,
    },
    cambios,
    puedeGuardar,
    pending: guardarMutation.isPending,
    guardar,
    cancelar: () => {
      setV(base)
      setIntento(false)
      setEditando(null)
    },
  }
}

export type FormularioFamilia = ReturnType<typeof useFamiliaForm>
