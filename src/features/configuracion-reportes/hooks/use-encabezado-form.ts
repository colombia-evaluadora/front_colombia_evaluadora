import { useRef } from "react"
import { useStore } from "@tanstack/react-form"

import { useNotify } from "@/components/notice/notice-context"
import { getErrorMessage } from "@/lib/api-client"
import { useAppForm } from "@/lib/forms"

import { useGuardarEncabezado } from "@/features/configuracion-reportes/api/mutations/guardar-encabezado"
import type { BorradorEncabezado, EncabezadoPie, EncabezadoRef } from "@/features/configuracion-reportes/api/types"
import {
  borradorEncabezadoInicial,
  campoDelErrorEncabezado,
  hayCambiosEncabezado,
  hayErroresEncabezado,
  validarEncabezado,
  type ErroresEncabezado,
} from "@/features/configuracion-reportes/lib/encabezado"
import { MENSAJE_ENCABEZADO_GUARDADO } from "@/features/configuracion-reportes/lib/mensajes"

/**
 * Formulario del encabezado y pie: un borrador con todo lo que se edita. Guardar lo envía completo y, si el back responde,
 * el borrador pasa a ser lo guardado. Cancelar vuelve a como se abrió.
 */
export function useEncabezadoForm({ encabezado, referencia }: { encabezado: EncabezadoPie; referencia: EncabezadoRef }) {
  const { notify } = useNotify()
  const guardar = useGuardarEncabezado()
  // `isPending` llega un render tarde para un doble clic.
  const enviando = useRef(false)
  const inicial = borradorEncabezadoInicial(encabezado)

  const form = useAppForm({
    defaultValues: inicial,
    onSubmit: ({ value }) => {
      if (!hayCambiosEncabezado(inicial, value) || enviando.current) return
      if (hayErroresEncabezado(validarEncabezado(value))) return
      enviando.current = true
      guardar.mutate(
        { ...referencia, borrador: value },
        {
          onSuccess: (guardado) => {
            form.reset(borradorEncabezadoInicial(guardado))
            notify(MENSAJE_ENCABEZADO_GUARDADO, { variant: "success" })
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

  const errorGuardar = guardar.error ? getErrorMessage(guardar.error) : null
  const errores: ErroresEncabezado = intentos > 0 ? validarEncabezado(valores) : {}
  // Lo que el back rechaza se pinta en el campo del que habla; el resto sale en el aviso de la pantalla.
  const delBack = campoDelErrorEncabezado(errorGuardar)
  if (delBack && errores[delBack] == null) errores[delBack] = errorGuardar ?? undefined

  // Editar descarta el rechazo anterior del back: ya no habla de lo que hay en pantalla.
  const editar = (cambio: Partial<BorradorEncabezado>) => {
    guardar.reset()
    for (const campo of Object.keys(cambio) as (keyof BorradorEncabezado)[]) form.setFieldValue(campo, cambio[campo] as never)
  }

  return {
    valores,
    errores,
    hayCambios: hayCambiosEncabezado(inicial, valores),
    guardando: guardar.isPending,
    errorGuardar: delBack ? null : guardar.error,
    // Se aplica sobre lo que hay al llamar: la subida del membrete responde tarde y no debe pisar lo editado mientras tanto.
    cambiar: editar,
    guardar: () => void form.handleSubmit(),
    cancelar: () => {
      guardar.reset()
      form.reset(inicial)
    },
  }
}
