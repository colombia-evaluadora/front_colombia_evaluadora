import { useRef, useState } from "react"
import { useStore } from "@tanstack/react-form"

import { useNotify } from "@/components/notice/notice-context"
import { getErrorMessage } from "@/lib/api-client"
import { useAppForm } from "@/lib/forms"

import { useGuardarDocumento } from "@/features/configuracion-reportes/api/mutations/guardar-documento"
import { toBorradorVistaPrevia } from "@/features/configuracion-reportes/api/rows"
import type {
  BorradorNumeracion,
  BorradorPresentacion,
  DocumentoDetalle,
  DocumentoRef,
  Encargado,
  Firmante,
  PestanaDocumento,
} from "@/features/configuracion-reportes/api/types"
import { borradorInicial, hayCambios, seccionesModificadas } from "@/features/configuracion-reportes/lib/borrador"
import { mensajeGuardado } from "@/features/configuracion-reportes/lib/mensajes"
import { conOpcion } from "@/features/configuracion-reportes/lib/opciones"
import { esErrorDeTexto, validarTexto } from "@/features/configuracion-reportes/lib/texto-campos"
import { campoDelError, erroresDePestanas, primerErrorDePestanas } from "@/features/configuracion-reportes/lib/validacion-pestanas"

/**
 * Formulario único del documento: un solo borrador con una sección por pestaña (texto, firmas y encargados, presentación,
 * numeración y opciones). Guardar envía solo las secciones que cambiaron y, si el back responde, el borrador pasa a ser lo
 * guardado. Cancelar vuelve a como se abrió.
 */
export function useDocumentoForm({
  detalle,
  documento,
  onError,
}: {
  detalle: DocumentoDetalle
  documento: DocumentoRef
  /** El guardado se rechazó por algo de esta pestaña: la pantalla la abre y lleva el foco al campo. */
  onError: (pestana: PestanaDocumento) => void
}) {
  const { notify, dismiss } = useNotify()
  const guardar = useGuardarDocumento()
  // `isPending` llega un render tarde para un doble clic.
  const enviando = useRef(false)
  const inicial = borradorInicial(detalle)
  // Cambia al cancelar: el editor del texto vive en el DOM y se vuelve a montar con lo guardado.
  const [version, setVersion] = useState(0)

  const form = useAppForm({
    defaultValues: inicial,
    onSubmit: ({ value }) => {
      const cambios = seccionesModificadas(inicial, value)
      if (!hayCambios(cambios) || enviando.current) return
      dismiss()
      const errorTexto = cambios.texto ? validarTexto(value.texto, detalle.texto.campos) : null
      if (errorTexto) {
        notify(errorTexto, { variant: "error" })
        onError("TEXTO")
        return
      }
      const errores = erroresDePestanas(detalle, value, cambios)
      const errorPestana = primerErrorDePestanas(errores)
      if (errorPestana) {
        notify(errorPestana, { variant: "error" })
        onError(Object.keys(errores.presentacion).length > 0 ? "PRESENTACION" : "NUMERACION")
        return
      }
      enviando.current = true
      guardar.mutate(
        { ref: documento, borrador: value, cambios },
        {
          onSuccess: (guardado) => {
            form.reset(borradorInicial(guardado))
            notify(mensajeGuardado(cambios), { variant: "success" })
          },
          onError: (error) => {
            const mensaje = getErrorMessage(error)
            const pestana = esErrorDeTexto(mensaje) ? "TEXTO" : campoDelError(mensaje)?.pestana
            if (pestana) onError(pestana)
          },
          onSettled: () => {
            enviando.current = false
          },
        },
      )
    },
  })

  const valores = useStore(form.store, (s) => s.values)
  const intentos = useStore(form.store, (s) => s.submissionAttempts)
  const cambios = seccionesModificadas(inicial, valores)

  const errorGuardar = guardar.error ? getErrorMessage(guardar.error) : null
  const errorLocal = intentos > 0 && cambios.texto ? validarTexto(valores.texto, detalle.texto.campos) : null
  const errorTexto = errorLocal ?? (esErrorDeTexto(errorGuardar) ? errorGuardar : null)

  // Lo que el back rechaza se pinta en el campo del que habla, junto a lo que ya se valida en el cliente.
  const erroresPestanas = erroresDePestanas(detalle, valores, intentos > 0 ? cambios : { ...cambios, presentacion: false, numeracion: false })
  const delBack = campoDelError(errorGuardar)
  if (delBack?.pestana === "PRESENTACION" && erroresPestanas.presentacion[delBack.campo] == null) {
    erroresPestanas.presentacion[delBack.campo] = errorGuardar ?? undefined
  }
  if (delBack?.pestana === "NUMERACION" && erroresPestanas.numeracion[delBack.campo] == null) {
    erroresPestanas.numeracion[delBack.campo] = errorGuardar ?? undefined
  }

  // Editar descarta el rechazo anterior y su aviso: ya no hablan de lo que hay en pantalla.
  const editar = (cambiar: () => void) => {
    guardar.reset()
    if (intentos > 0) dismiss()
    cambiar()
  }

  return {
    valores,
    cambios,
    hayCambios: hayCambios(cambios),
    guardando: guardar.isPending,
    errorGuardar: guardar.error,
    errorTexto,
    erroresPresentacion: erroresPestanas.presentacion,
    erroresNumeracion: erroresPestanas.numeracion,
    versionEditor: version,
    setTexto: (texto: string) => editar(() => form.setFieldValue("texto", texto)),
    setFirmantes: (firmantes: Firmante[]) => editar(() => form.setFieldValue("firmas", firmantes)),
    setEncargados: (encargados: Encargado[]) => editar(() => form.setFieldValue("encargados", encargados)),
    // Se leen del formulario al llamar: la subida de la marca de agua responde tarde y no debe pisar lo editado mientras tanto.
    setPresentacion: (cambio: Partial<BorradorPresentacion>) =>
      editar(() => form.setFieldValue("presentacion", { ...form.getFieldValue("presentacion"), ...cambio })),
    setNumeracion: (cambio: Partial<BorradorNumeracion>) =>
      editar(() => form.setFieldValue("numeracion", { ...form.getFieldValue("numeracion"), ...cambio })),
    setOpcion: (codigo: string, valor: boolean) =>
      editar(() => form.setFieldValue("opciones", conOpcion(form.getFieldValue("opciones"), codigo, valor))),
    guardar: () => void form.handleSubmit(),
    borradorSinGuardar: () => toBorradorVistaPrevia(documento, valores, cambios),
    cancelar: () => {
      guardar.reset()
      form.reset(inicial)
      setVersion((v) => v + 1)
    },
  }
}
