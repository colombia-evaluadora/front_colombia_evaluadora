import { useState } from "react"
import { useStore } from "@tanstack/react-form"

import { useNotify } from "@/components/notice/notice-context"
import { getErrorMessage } from "@/lib/api-client"
import { useAppForm } from "@/lib/forms"

import { useGuardarPlantilla } from "@/features/configuracion-reportes/api/mutations/plantillas"
import type { PestanaDocumento } from "@/features/configuracion-reportes/api/types"
import type { BorradorGeneral, BorradorPlantilla, OpcionesPlantillas, PlantillaDetalle } from "@/features/configuracion-reportes/api/types-plantillas"
import { conOpcion } from "@/features/configuracion-reportes/lib/opciones"
import {
  alCambiarFuente,
  borradorPlantilla,
  fuenteDe,
  hayCambiosPlantilla,
  nivelesPorDescartar,
  type PestanaPlantilla,
} from "@/features/configuracion-reportes/lib/plantilla-borrador"
import {
  avisoGuardada,
  campoDelErrorPlantilla,
  esErrorDeApagar,
  PESTANA_DE_CAMPO,
  validarPlantilla,
  type CampoConErrorPlantilla,
} from "@/features/configuracion-reportes/lib/plantilla-validacion"

/**
 * Formulario único de un documento de la base, nuevo o existente: un borrador con una sección por pestaña. Guardar envía solo
 * lo que cambió; apagar un nivel ya ajustado se confirma antes (`CONFIRMAR`). Con un error de un campo, abre la pestaña donde está
 * y el error queda solo bajo el campo; el aviso de la pantalla (`errorGuardar`) lleva únicamente lo que no es de un campo.
 */
export function usePlantillaForm({
  detalle,
  opciones,
  onPestana,
  onGuardada,
}: {
  detalle: PlantillaDetalle
  opciones: OpcionesPlantillas | undefined
  onPestana: (pestana: PestanaPlantilla) => void
  onGuardada?: (guardada: PlantillaDetalle) => void
}) {
  const { notify } = useNotify()
  const guardar = useGuardarPlantilla()
  const inicial = borradorPlantilla(detalle)
  // Cambia al cancelar o al cambiar la fuente: el editor del texto vive en el DOM y se vuelve a montar.
  const [version, setVersion] = useState(0)

  // El error se pinta solo bajo su campo (errores): aquí basta con abrir la pestaña donde está, sin repetirlo en un aviso.
  const mostrarCampo = (campo: CampoConErrorPlantilla) => onPestana(PESTANA_DE_CAMPO[campo])

  const enviar = (actual: BorradorPlantilla, confirmar: boolean) =>
    guardar.mutate(
      { id: detalle.id, creado: detalle.origen === "CREADO", inicial, actual, confirmar },
      {
        onSuccess: (guardada) => {
          form.reset(borradorPlantilla(guardada))
          if (detalle.id != null) notify(avisoGuardada(guardada), { variant: "success" })
          onGuardada?.(guardada)
        },
        onError: (error) => {
          const campo = campoDelErrorPlantilla(getErrorMessage(error))
          if (campo) mostrarCampo(campo)
        },
      },
    )

  const form = useAppForm({
    defaultValues: inicial,
    onSubmit: ({ value }) => {
      const errores = validarPlantilla(detalle, inicial, value, fuenteDe(opciones, value.general.fuente))
      const campo = (Object.keys(errores) as CampoConErrorPlantilla[]).find((c) => errores[c])
      if (campo) {
        mostrarCampo(campo)
        return
      }
      enviar(value, nivelesPorDescartar(detalle, value).length > 0)
    },
  })

  const valores = useStore(form.store, (s) => s.values)
  const intentos = useStore(form.store, (s) => s.submissionAttempts)
  const fuente = fuenteDe(opciones, valores.general.fuente)

  const errorGuardar = guardar.error ? getErrorMessage(guardar.error) : null
  const delBack = campoDelErrorPlantilla(errorGuardar)
  const errores = {
    ...(intentos > 0 ? validarPlantilla(detalle, inicial, valores, fuente) : {}),
    ...(delBack && errorGuardar ? { [delBack]: errorGuardar } : {}),
  }
  const porApagar = esErrorDeApagar(errorGuardar)

  // Editar descarta el rechazo anterior del back: ya no habla de lo que hay en pantalla.
  const editar = (cambiar: () => void) => {
    guardar.reset()
    cambiar()
  }
  // Se lee del formulario al llamar: una subida responde tarde y no debe pisar lo editado mientras tanto.
  const setGeneral = (cambio: Partial<BorradorGeneral>) =>
    editar(() => form.setFieldValue("general", { ...form.getFieldValue("general"), ...cambio }))

  return {
    valores,
    fuente,
    errores,
    hayCambios: hayCambiosPlantilla(inicial, valores),
    guardando: guardar.isPending,
    /** Lo que el back rechaza sin hablar de un campo. */
    errorGuardar: delBack || porApagar ? null : guardar.error,
    /** Alguien ajustó el nivel mientras se editaba: el mensaje del back, para confirmarlo y reenviar. */
    confirmarApagar: porApagar ? errorGuardar : null,
    versionEditor: version,
    setGeneral,
    setFuente: (valor: string) => {
      if (!opciones) return
      const cambio = alCambiarFuente(opciones, valor)
      setGeneral(cambio.general)
      form.setFieldValue("obligatorios", cambio.obligatorios)
      setVersion((v) => v + 1)
    },
    setTexto: (texto: string) => editar(() => form.setFieldValue("texto", texto)),
    setObligatorios: (obligatorios: string[]) => editar(() => form.setFieldValue("obligatorios", obligatorios)),
    setFirmas: (firmas: BorradorPlantilla["firmas"]) => editar(() => form.setFieldValue("firmas", firmas)),
    setMarcaAgua: (marca: BorradorPlantilla["marcaAgua"]) => editar(() => form.setFieldValue("marcaAgua", marca)),
    setOpcion: (codigo: string, valor: boolean) => editar(() => form.setFieldValue("opciones", conOpcion(form.getFieldValue("opciones"), codigo, valor))),
    setNivel: (nivel: PestanaDocumento, encendido: boolean) =>
      editar(() => form.setFieldValue("niveles", { ...form.getFieldValue("niveles"), [nivel]: encendido })),
    guardar: () => void form.handleSubmit(),
    guardarConfirmado: () => enviar(form.state.values, true),
    descartarError: () => guardar.reset(),
    cancelar: () => {
      guardar.reset()
      form.reset(inicial)
      setVersion((v) => v + 1)
    },
  }
}

export type PlantillaForm = ReturnType<typeof usePlantillaForm>
