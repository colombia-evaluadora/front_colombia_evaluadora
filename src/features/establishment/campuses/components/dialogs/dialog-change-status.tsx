import { useState } from "react"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  CheckIcon,
  PauseCircleIcon,
  PlayCircleIcon,
  ProhibitIcon,
  SpinnerIcon,
  WarningIcon,
  XIcon,
} from "@/components/ui/icons"
import { useNotify } from "@/components/notice/notice-context"
import { getErrorMessage, isConflictError } from "@/lib/api-client"
import { SUCCESS_MESSAGES } from "@/lib/success-messages"

import { useChangeCampusStatus } from "@/features/establishment/campuses/api/mutations/change-status"
import type { CampusStatus } from "@/features/establishment/campuses/api/types/campus"
import { parseStatusBlock } from "@/features/establishment/campuses/lib/blocks"

interface ChangeCampusStatusDialogProps {
  campus: { id: number; name: string; status: CampusStatus }
  open: boolean
  onOpenChange: (open: boolean) => void
}

/**
 * Inactivar / Activar (Regla 100). Inactivar pide confirmación; si la sede
 * tiene períodos en Inscripciones o Abiertos el backend responde 409 y el
 * mismo diálogo pasa a ser el bloqueo, con la lista y "Entendido" (E.2.INA.1).
 */
export function ChangeCampusStatusDialog({ campus, open, onOpenChange }: ChangeCampusStatusDialogProps) {
  const { notify } = useNotify()
  const [blockedMessage, setBlockedMessage] = useState<string | null>(null)
  const inactivar = campus.status === "A"

  const mutation = useChangeCampusStatus({
    mutationConfig: {
      onSuccess: () => {
        notify(inactivar ? SUCCESS_MESSAGES.campus.deactivated! : SUCCESS_MESSAGES.campus.activated!)
        onOpenChange(false)
      },
      onError: (error) => {
        if (inactivar && isConflictError(error)) {
          setBlockedMessage(getErrorMessage(error))
          return
        }
        onOpenChange(false)
        notify(getErrorMessage(error), { variant: "error" })
      },
    },
  })

  function handleOpenChange(next: boolean) {
    if (mutation.isPending) return
    onOpenChange(next)
    if (!next) setBlockedMessage(null)
  }

  const label = inactivar ? "Inactivar" : "Activar"
  const block = blockedMessage ? parseStatusBlock(blockedMessage) : null

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent className="data-[size=default]:sm:max-w-xl">
        {blockedMessage ? (
          <>
            <AlertDialogHeader>
              <AlertDialogTitle className="flex items-start gap-2">
                <ProhibitIcon className="mt-0.5 size-6 shrink-0 text-red" aria-hidden />
                No se puede inactivar la sede {campus.name}
              </AlertDialogTitle>
              {block ? (
                <AlertDialogDescription render={<div />} className="flex flex-col gap-2">
                  <p>
                    La sede <strong className="font-semibold text-foreground">{block.campus}</strong> tiene períodos
                    académicos en Inscripciones o Abiertos:
                  </p>
                  <ul className="list-disc space-y-1 pl-5">
                    {block.periods.map((period) => (
                      <li key={period}>{period}</li>
                    ))}
                  </ul>
                </AlertDialogDescription>
              ) : (
                <AlertDialogDescription>{blockedMessage}</AlertDialogDescription>
              )}
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel variant="fill" color="primary">
                <CheckIcon data-icon="inline-start" />
                Entendido
              </AlertDialogCancel>
            </AlertDialogFooter>
          </>
        ) : (
          <>
            <AlertDialogHeader>
              <AlertDialogTitle className={inactivar ? "flex items-start gap-2" : undefined}>
                {inactivar ? <WarningIcon className="mt-0.5 size-6 shrink-0 text-orange" aria-hidden /> : null}
                {label} la sede {campus.name}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {inactivar
                  ? "La sede dejará de aparecer al crear períodos académicos, asignar roles y en los demás registros nuevos. Su información se conserva."
                  : "La sede volverá a aparecer al crear períodos académicos, asignar roles y en los demás registros nuevos."}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel variant="outline" color="neutral" disabled={mutation.isPending}>
                <XIcon data-icon="inline-start" />
                Cancelar
              </AlertDialogCancel>
              <AlertDialogAction
                color="primary"
                disabled={mutation.isPending}
                aria-busy={mutation.isPending}
                onClick={(event) => {
                  // El diálogo se cierra al terminar, no al hacer clic: puede quedar como bloqueo.
                  event.preventDefault()
                  mutation.mutate({ campusId: campus.id, status: inactivar ? "I" : "A" })
                }}
              >
                {mutation.isPending ? (
                  <SpinnerIcon data-icon="inline-start" className="animate-spin" />
                ) : inactivar ? (
                  <PauseCircleIcon data-icon="inline-start" />
                ) : (
                  <PlayCircleIcon data-icon="inline-start" />
                )}
                {label}
              </AlertDialogAction>
            </AlertDialogFooter>
          </>
        )}
      </AlertDialogContent>
    </AlertDialog>
  )
}
