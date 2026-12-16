import { useStore } from "@tanstack/react-form"

import { useNotify } from "@/components/notice/notice-context"
import { getErrorMessage } from "@/lib/api-client"
import { useAppForm } from "@/lib/forms"

import { useGuardarAviso } from "@/features/configuracion-reportes/api/mutations/avisos"
import type { AvisoCorreo, ContenidoAviso } from "@/features/configuracion-reportes/api/types-plantillas"
import { campoDelErrorAviso, hayErroresAviso, validarAviso, type ErroresAviso } from "@/features/configuracion-reportes/lib/avisos"

/** Formulario de un aviso por correo: asunto y texto, con los rechazos del back en el campo del que hablan. */
export function useAvisoForm(aviso: AvisoCorreo) {
  const { notify } = useNotify()
  const guardar = useGuardarAviso()
  const inicial: ContenidoAviso = { asunto: aviso.asunto, texto: aviso.texto }

  const form = useAppForm({
    defaultValues: inicial,
    onSubmit: ({ value }) => {
      if (hayErroresAviso(validarAviso(value, aviso.campos))) return
      guardar.mutate({ id: aviso.id, ...value }, { onSuccess: () => notify(`El aviso «${aviso.nombre}» se guardó.`, { variant: "success" }) })
    },
  })
  const valores = useStore(form.store, (s) => s.values)
  const intentos = useStore(form.store, (s) => s.submissionAttempts)

  const errorGuardar = guardar.error ? getErrorMessage(guardar.error) : null
  const delBack = campoDelErrorAviso(errorGuardar)
  const errores: ErroresAviso = {
    ...(intentos > 0 ? validarAviso(valores, aviso.campos) : {}),
    ...(delBack && errorGuardar ? { [delBack]: errorGuardar } : {}),
  }

  return {
    valores,
    errores,
    hayCambios: valores.asunto !== inicial.asunto || valores.texto !== inicial.texto,
    guardando: guardar.isPending,
    errorGuardar: delBack ? null : guardar.error,
    cambiar: (campo: keyof ContenidoAviso, valor: string) => {
      guardar.reset()
      form.setFieldValue(campo, valor)
    },
    guardar: () => void form.handleSubmit(),
    cancelar: () => {
      guardar.reset()
      form.reset(inicial)
    },
  }
}
