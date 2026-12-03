import { DialogRestablecerSegundoFactor as DialogBase } from "@/components/dialog-restablecer-segundo-factor"
import { useRestablecerSegundoFactor } from "@/features/cuenta/api/cuenta"
import type { Superadministrador } from "@/features/administration/superadministradores/api/types/superadministrador"

/** Administración del Sistema §7.1 (S.6.FAC.1): Restablecer segundo factor de otro Superadministrador, con motivo. */
export function DialogRestablecerSegundoFactor({
  superadministrador: s,
  onClose,
  onDone,
}: {
  superadministrador: Superadministrador | null
  onClose: () => void
  onDone: (s: Superadministrador) => void
}) {
  const restablecer = useRestablecerSegundoFactor()
  return (
    <DialogBase
      nombre={s?.nombre ?? null}
      pending={restablecer.isPending}
      error={restablecer.error}
      onClose={() => {
        restablecer.reset()
        onClose()
      }}
      onConfirmar={(motivo) =>
        s && restablecer.mutate({ correo: s.correo, motivo }, { onSuccess: () => onDone(s) })
      }
    />
  )
}
