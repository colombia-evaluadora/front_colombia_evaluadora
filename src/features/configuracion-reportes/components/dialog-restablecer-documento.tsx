import { useNotify } from "@/components/notice/notice-context"
import { ArrowCounterClockwiseIcon, WarningIcon } from "@/components/ui/icons"

import { useRestablecerDocumento } from "@/features/configuracion-reportes/api/mutations/restablecer-documento"
import type { DocumentoRef } from "@/features/configuracion-reportes/api/types"
import { DialogoConfirmar } from "@/features/evaluacion-desempeno/components/dialogo-confirmar"

/** Confirmación de Restablecer a la base (R.1.ACC.2). Lo ya emitido no cambia. El primario va azul: no borra el documento. */
export function DialogRestablecerDocumento({ documento, onClose }: { documento: DocumentoRef & { nombre: string }; onClose: () => void }) {
  const { notify } = useNotify()
  const restablecer = useRestablecerDocumento()

  return (
    <DialogoConfirmar
      titulo="Restablecer a la base"
      iconoTitulo={<WarningIcon aria-hidden className="size-5 shrink-0 text-yellow" />}
      accion="Restablecer"
      icono={<ArrowCounterClockwiseIcon data-icon="inline-start" />}
      pendiente={restablecer.isPending}
      error={restablecer.error}
      onClose={() => {
        restablecer.reset()
        onClose()
      }}
      onConfirmar={() =>
        restablecer.mutate(documento, {
          onSuccess: () => {
            notify(`«${documento.nombre}» volvió a la plantilla base.`, { variant: "success" })
            onClose()
          },
        })
      }
    >
      <p>
        El documento <strong>{documento.nombre}</strong> volverá a la plantilla base y perderá sus ajustes de texto, firmas, presentación y opciones. La
        numeración (libro, folio, número, prefijo y reinicio) se conserva. Los documentos ya emitidos no cambian.
      </p>
    </DialogoConfirmar>
  )
}
