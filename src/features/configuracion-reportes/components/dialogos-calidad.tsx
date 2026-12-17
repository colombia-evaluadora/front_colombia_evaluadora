import { useNotify } from "@/components/notice/notice-context"
import { CheckIcon, CopyIcon, InfoIcon, TrashIcon, WarningIcon } from "@/components/ui/icons"

import { useActivarCalidad, useEliminarCalidad, useNuevaVersionCalidad } from "@/features/configuracion-reportes/api/mutations/parametros-calidad"
import type { VersionCalidad } from "@/features/configuracion-reportes/api/types-calidad"
import { textoActivarCalidad, textoNuevaVersionCalidad } from "@/features/configuracion-reportes/lib/calidad"
import { DialogoConfirmar } from "@/features/evaluacion-desempeno/components/dialogo-confirmar"

export type AccionCalidad = { tipo: "activar" | "eliminar"; version: VersionCalidad } | { tipo: "nueva-version" }

/** Confirmaciones de los parámetros de calidad: Activar (R.3.CAL.2), Nueva versión (R.3.CAL.3) y Eliminar el Borrador. */
export function DialogosCalidad({
  accion,
  versiones,
  onClose,
  onCreada,
  onEliminada,
}: {
  accion: AccionCalidad
  versiones: readonly VersionCalidad[]
  onClose: () => void
  onCreada: (id: number) => void
  onEliminada: (id: number) => void
}) {
  const { notify } = useNotify()
  const activar = useActivarCalidad()
  const nueva = useNuevaVersionCalidad()
  const eliminar = useEliminarCalidad()

  if (accion.tipo === "activar") {
    const { version } = accion
    return (
      <DialogoConfirmar
        titulo={`Activar parámetros de calidad · versión ${version.version}`}
        iconoTitulo={<WarningIcon aria-hidden className="size-5 shrink-0 text-yellow" />}
        accion="Activar"
        icono={<CheckIcon data-icon="inline-start" />}
        pendiente={activar.isPending}
        error={activar.error}
        onClose={onClose}
        onConfirmar={() =>
          activar.mutate(version.id, {
            onSuccess: () => {
              notify(`La versión ${version.version} quedó Activa.`, { variant: "success" })
              onClose()
            },
          })
        }
      >
        <p>{textoActivarCalidad(version)}</p>
      </DialogoConfirmar>
    )
  }

  if (accion.tipo === "nueva-version") {
    return (
      <DialogoConfirmar
        titulo="Nueva versión de los parámetros de calidad"
        iconoTitulo={<InfoIcon aria-hidden className="size-5 shrink-0 text-primary" />}
        accion="Crear versión"
        icono={<CopyIcon data-icon="inline-start" />}
        pendiente={nueva.isPending}
        error={nueva.error}
        onClose={onClose}
        onConfirmar={() =>
          nueva.mutate(undefined, {
            onSuccess: (creada) => {
              notify(`Se creó la versión ${creada.version} en Borrador.`, { variant: "success" })
              onCreada(creada.id)
              onClose()
            },
          })
        }
      >
        <p>{textoNuevaVersionCalidad(versiones)}</p>
      </DialogoConfirmar>
    )
  }

  const { version } = accion
  return (
    <DialogoConfirmar
      titulo={`Eliminar la versión ${version.version}`}
      accion="Eliminar"
      icono={<TrashIcon data-icon="inline-start" />}
      destructiva
      pendiente={eliminar.isPending}
      error={eliminar.error}
      onClose={onClose}
      onConfirmar={() =>
        eliminar.mutate(version.id, {
          onSuccess: () => {
            notify(`La versión ${version.version} se eliminó.`, { variant: "success" })
            onEliminada(version.id)
            onClose()
          },
        })
      }
    >
      <p>
        La versión <strong>{version.version}</strong> en Borrador se eliminará con sus cortes, límites y ciclos.
      </p>
    </DialogoConfirmar>
  )
}
