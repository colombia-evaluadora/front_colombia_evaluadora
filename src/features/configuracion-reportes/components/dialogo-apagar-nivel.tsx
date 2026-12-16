import { PowerIcon, WarningIcon } from "@/components/ui/icons"

import { DialogoConfirmar } from "@/features/evaluacion-desempeno/components/dialogo-confirmar"

/** Confirmación de apagar una pestaña que algún establecimiento ajustó (R.2.DOC.5): sus ajustes se descartan al guardar. */
export function DialogoApagarNivel({
  nivel,
  mensaje,
  pendiente = false,
  onConfirmar,
  onClose,
}: {
  nivel: string
  /** El texto del diálogo, con la cantidad en negrita, o el mensaje del back tal cual. */
  mensaje: { cantidad: string; resto: string } | string
  pendiente?: boolean
  onConfirmar: () => void
  onClose: () => void
}) {
  return (
    <DialogoConfirmar
      titulo={`Apagar ${nivel}`}
      iconoTitulo={<WarningIcon aria-hidden className="size-5 shrink-0 text-yellow" />}
      accion="Apagar"
      icono={<PowerIcon data-icon="inline-start" />}
      destructiva
      pendiente={pendiente}
      onConfirmar={onConfirmar}
      onClose={onClose}
    >
      {typeof mensaje === "string" ? (
        <p>{mensaje}</p>
      ) : (
        <p>
          <strong>{mensaje.cantidad}</strong> {mensaje.resto}
        </p>
      )}
    </DialogoConfirmar>
  )
}
