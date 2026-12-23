import { useState } from "react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { InfoIcon } from "@/components/ui/icons"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Skeleton } from "@/components/ui/skeleton"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { useNotify } from "@/components/notice/notice-context"
import { cn } from "@/lib/utils"
import { useEleccionQuery } from "@/features/comunicaciones/chat/api/query/use-eleccion-query"
import { useVotarEleccion } from "@/features/comunicaciones/chat/api/mutations/use-crear-eleccion"
import { MiParticipacion } from "@/features/comunicaciones/procesos/components/mis-elecciones"
import { modalidadVotacion } from "@/features/comunicaciones/procesos/lib/mis-elecciones"
import type { MiProceso } from "@/features/comunicaciones/procesos/api/procesos"
import {
  iniciales,
  sinAnio,
  textoConfirmacionVoto,
} from "@/features/portal/comunicaciones/mis-procesos/utils/mis-procesos"
import { avisarExito } from "@/features/portal/utils/avisos"

const BLANCO = "blanco"

/** M.4.VOT.1 y M.4.VOT.1a: tarjetón con una candidatura o voto en blanco y confirmación antes de registrar el voto. */
export function DialogoVotar({ m, onCerrar }: { m: MiProceso; onCerrar: () => void }) {
  const { notify } = useNotify()
  const canal = m.canal as number
  const eleccion = useEleccionQuery(canal)
  const votar = useVotarEleccion(canal)
  const [elegido, setElegido] = useState<string | null>(null)
  const [confirmando, setConfirmando] = useState(false)
  const [propuesta, setPropuesta] = useState<number | null>(null)

  const candidatos = eleccion.data?.candidatos ?? []
  const candidato = candidatos.find((c) => String(c.id) === elegido)
  const nombreElegido = elegido === BLANCO ? null : (candidato?.nombre ?? null)

  const confirmar = () =>
    votar.mutate(candidato?.id ?? null, {
      onSuccess: () => {
        avisarExito(notify, "Su voto fue recibido. Es secreto y no se puede modificar.")
        onCerrar()
      },
    })

  return (
    <Dialog open onOpenChange={(abierto) => !abierto && !votar.isPending && onCerrar()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {sinAnio(m.nombre)} · {modalidadVotacion(m)}
          </DialogTitle>
          <DialogDescription>Seleccione 1 candidatura (mínimo 1, máximo 1)</DialogDescription>
        </DialogHeader>

        {eleccion.isPending ? (
          <Skeleton className="h-40 w-full" />
        ) : eleccion.isError ? (
          <ErrorNoticeBanner error={eleccion.error} />
        ) : eleccion.data?.yaVoto ? (
          <p role="status" className="text-sm">
            Su voto fue recibido. Es secreto y no se puede modificar.
          </p>
        ) : (
          <RadioGroup value={elegido ?? ""} onValueChange={setElegido} disabled={confirmando} className="gap-0">
            {candidatos.map((c) => (
              <div key={c.id} className="border-b py-3 last:border-b-0">
                <div className="flex items-center gap-3">
                  <RadioGroupItem value={String(c.id)} id={`candidato-${c.id}`} aria-label={c.nombre} />
                  <span
                    aria-hidden
                    className="grid size-11 shrink-0 place-items-center rounded-full border bg-muted text-sm font-medium"
                  >
                    {iniciales(c.nombre)}
                  </span>
                  <label htmlFor={`candidato-${c.id}`} className="min-w-0 flex-1 text-sm">
                    <strong>{c.nombre}</strong>
                    <span className="text-muted-foreground"> · Propuesta: {c.lema}</span>
                  </label>
                  <Button variant="link" size="sm" onClick={() => setPropuesta(propuesta === c.id ? null : c.id)}>
                    Ver propuesta
                  </Button>
                </div>
                {propuesta === c.id && <p className="mt-2 pl-[4.5rem] text-sm text-muted-foreground">{c.lema}</p>}
              </div>
            ))}
            <div className="flex items-center gap-3 border-t py-3">
              <RadioGroupItem value={BLANCO} id="voto-en-blanco" aria-label="Voto en blanco" />
              <label htmlFor="voto-en-blanco" className="text-sm font-semibold">
                Voto en blanco
              </label>
            </div>
          </RadioGroup>
        )}

        {confirmando && (
          <p
            role="status"
            className={cn("flex items-center gap-2 rounded-md border border-blue-stroke bg-blue-22 px-3 py-2 text-sm")}
          >
            <InfoIcon aria-hidden className="size-4 shrink-0 text-blue" />
            {textoConfirmacionVoto(nombreElegido)}
          </p>
        )}
        <ErrorNoticeBanner error={votar.isError ? votar.error : null} />
        <MiParticipacion canal={canal} />

        <DialogFooter>
          <Button
            variant="outline"
            color="neutral"
            disabled={votar.isPending}
            onClick={() => (confirmando ? setConfirmando(false) : onCerrar())}
          >
            Volver
          </Button>
          {confirmando ? (
            <Button disabled={votar.isPending} onClick={confirmar}>
              Confirmar voto
            </Button>
          ) : (
            <Button disabled={!elegido || Boolean(eleccion.data?.yaVoto)} onClick={() => setConfirmando(true)}>
              Continuar
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
