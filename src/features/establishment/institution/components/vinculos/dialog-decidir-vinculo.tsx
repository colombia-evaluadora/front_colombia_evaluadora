import { useState } from "react"

import { NoticeBanner, type Notice } from "@/components/notice/notice-banner"
import { useNotify } from "@/components/notice/notice-context"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { CharacterCounter } from "@/components/ui/character-counter"
import { Field, FieldLabel } from "@/components/ui/field"
import { CheckCircleIcon, SpinnerIcon, XCircleIcon, XIcon } from "@/components/ui/icons"
import { Textarea, TEXTAREA_OUTLINED } from "@/components/ui/textarea"
import { getErrorMessage } from "@/lib/api-client"

import { useDecidirVinculo } from "@/features/establishment/institution/api/mutations/vinculos"
import type { VinculoParticipacion } from "@/features/establishment/institution/api/types/vinculo"
import { MOTIVO_MAX } from "@/features/establishment/institution/utils/vinculos"

export interface DecisionVinculo {
  vinculo: Pick<VinculoParticipacion, "id" | "persona" | "alcance">
  decision: "verificar" | "rechazar"
}

/**
 * Verificar o Rechazar un vínculo (E.1.VIN.1a; Regla 111). Guardan quién y cuándo; Rechazar admite un motivo
 * opcional. Quien verifica no puede hacerlo sobre su propio vínculo: lo rechaza el backend y se muestra aquí.
 */
export function DialogDecidirVinculo({
  decision,
  onClose,
}: {
  decision: DecisionVinculo | null
  onClose: () => void
}) {
  if (!decision) return null
  return (
    <DecidirContent
      key={`${decision.decision}-${decision.vinculo.id}`}
      decision={decision}
      onClose={onClose}
    />
  )
}

function DecidirContent({ decision, onClose }: { decision: DecisionVinculo; onClose: () => void }) {
  const { notify } = useNotify()
  const [motivo, setMotivo] = useState("")
  const [notice, setNotice] = useState<Notice | null>(null)
  const decidir = useDecidirVinculo()
  const busy = decidir.isPending
  const rechazar = decision.decision === "rechazar"
  const { vinculo } = decision

  function confirmar() {
    setNotice(null)
    decidir.mutate(
      { id: vinculo.id, decision: decision.decision, motivo },
      {
        onSuccess: () => {
          onClose()
          notify(rechazar ? "Se rechazó el vínculo." : "Se verificó el vínculo.", {
            variant: "success",
          })
        },
        onError: (error) => setNotice({ id: Date.now(), message: getErrorMessage(error) }),
      },
    )
  }

  return (
    <Dialog open onOpenChange={(next) => !next && !busy && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{rechazar ? "Rechazar vínculo" : "Verificar vínculo"}</DialogTitle>
          <DialogDescription>
            {rechazar ? "Se rechazará" : "Se verificará"} el vínculo de{" "}
            <strong>{vinculo.persona}</strong> para <strong>{vinculo.alcance}</strong>. Queda
            registrado quién lo {rechazar ? "rechazó" : "verificó"} y cuándo
            {rechazar
              ? "."
              : "; la verificación vale solo para ese alcance y no habilita otros procesos."}
          </DialogDescription>
        </DialogHeader>
        <NoticeBanner notice={notice} onClose={() => setNotice(null)} variant="error" />
        {rechazar ? (
          <Field variant="outlined" className="gap-1.5">
            <FieldLabel htmlFor="vinculo-motivo-rechazo">Motivo del rechazo</FieldLabel>
            <Textarea kind="texto-largo"
              id="vinculo-motivo-rechazo"
              rows={3}
              maxLength={MOTIVO_MAX}
              value={motivo}
              disabled={busy}
              placeholder="Opcional"
              onChange={(e) => setMotivo(e.target.value)}
              className={TEXTAREA_OUTLINED}
            />
            <CharacterCounter value={motivo} max={MOTIVO_MAX} className="self-end" />
          </Field>
        ) : null}
        <DialogFooter>
          <Button
            size="sm"
            type="button"
            variant="outline"
            color="neutral"
            disabled={busy}
            onClick={onClose}
          >
            <XIcon data-icon="inline-start" />
            Cancelar
          </Button>
          <Button
            size="sm"
            type="button"
            color={rechazar ? "destructive" : "primary"}
            disabled={busy}
            aria-busy={busy}
            onClick={confirmar}
          >
            {busy ? (
              <SpinnerIcon data-icon="inline-start" className="animate-spin" />
            ) : rechazar ? (
              <XCircleIcon data-icon="inline-start" />
            ) : (
              <CheckCircleIcon data-icon="inline-start" />
            )}
            {rechazar ? "Rechazar" : "Verificar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
