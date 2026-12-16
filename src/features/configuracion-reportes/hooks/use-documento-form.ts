import { useState } from "react"
import { useStore } from "@tanstack/react-form"

import { useNotify } from "@/components/notice/notice-context"
import { getErrorMessage } from "@/lib/api-client"
import { useAppForm } from "@/lib/forms"

import { useGuardarDocumento } from "@/features/configuracion-reportes/api/mutations/guardar-documento"
import type { DocumentoDetalle, DocumentoRef, Encargado, Firmante } from "@/features/configuracion-reportes/api/types"
import { borradorInicial, hayCambios, seccionesModificadas } from "@/features/configuracion-reportes/lib/borrador"
import { esErrorDeTexto, validarTexto } from "@/features/configuracion-reportes/lib/texto-campos"

/**
 * Formulario único del documento: un solo borrador con una sección por pestaña (texto, firmas y encargados; la fase 3
 * suma Presentación, Numeración y Opciones). Guardar envía solo las secciones que cambiaron y, si el back responde, el
 * borrador pasa a ser lo guardado. Cancelar vuelve a como se abrió.
 */
export function useDocumentoForm({ detalle, documento }: { detalle: DocumentoDetalle; documento: DocumentoRef }) {
  const { notify } = useNotify()
  const guardar = useGuardarDocumento()
  const inicial = borradorInicial(detalle)
  // Cambia al cancelar: el editor del texto vive en el DOM y se vuelve a montar con lo guardado.
  const [version, setVersion] = useState(0)

  const form = useAppForm({
    defaultValues: inicial,
    onSubmit: ({ value }) => {
      const cambios = seccionesModificadas(inicial, value)
      if (!hayCambios(cambios)) return
      const errorTexto = cambios.texto ? validarTexto(value.texto, detalle.texto.campos) : null
      if (errorTexto) {
        notify(errorTexto, { variant: "error" })
        return
      }
      guardar.mutate(
        { ref: documento, borrador: value, cambios },
        {
          onSuccess: (guardado) => {
            form.reset(borradorInicial(guardado))
            notify(`«${guardado.nombre}» se guardó.`, { variant: "success" })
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

  // Editar descarta el rechazo anterior del back: ya no habla de lo que hay en pantalla.
  const editar = (cambiar: () => void) => {
    guardar.reset()
    cambiar()
  }

  return {
    valores,
    cambios,
    hayCambios: hayCambios(cambios),
    guardando: guardar.isPending,
    errorGuardar: guardar.error,
    errorTexto,
    versionEditor: version,
    setTexto: (texto: string) => editar(() => form.setFieldValue("texto", texto)),
    setFirmantes: (firmantes: Firmante[]) => editar(() => form.setFieldValue("firmas", firmantes)),
    setEncargados: (encargados: Encargado[]) => editar(() => form.setFieldValue("encargados", encargados)),
    guardar: () => void form.handleSubmit(),
    cancelar: () => {
      guardar.reset()
      form.reset(inicial)
      setVersion((v) => v + 1)
    },
  }
}
