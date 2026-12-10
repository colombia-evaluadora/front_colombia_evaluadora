import { useState } from "react"

import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { InfoIcon, XIcon } from "@/components/ui/icons"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import type { Tarjeton } from "@/features/comunicaciones/procesos/api/equipo-votacion"

const BLANCO = "blanco"

/** «Sara Gil» → «SG». */
function iniciales(nombre: string) {
  return nombre
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toLocaleUpperCase("es") ?? "")
    .join("")
}

/**
 * M.4.PUE.5 Tarjetón del equipo del puesto: una sola opción con radios (candidaturas en el orden publicado
 * y el voto en blanco al final), «Continuar» y la confirmación «Confirme su voto». Diseño propio del equipo:
 * el voto en línea del chat conserva su tarjetón de tarjetas.
 */
export function TarjetonPuesto({
  tarjeton: t,
  pendiente,
  error,
  onConfirmar,
}: {
  tarjeton: Tarjeton
  pendiente: boolean
  error: unknown
  /** `null` = voto en blanco. */
  onConfirmar: (candidato: number | null) => void
}) {
  const [eleccion, setEleccion] = useState("")
  const [confirmar, setConfirmar] = useState(false)
  const elegido = t.candidatos.find((c) => String(c.id) === eleccion)
  const seleccion = eleccion === BLANCO ? "Voto en blanco" : (elegido?.nombre ?? "")

  return (
    <section aria-labelledby="tarjeton-titulo" className="mx-auto w-full max-w-3xl rounded-xl border bg-card p-6">
      {/* M.4.PUE.5a: confirmación en un modal sobre el tarjetón. */}
      <Dialog open={confirmar} onOpenChange={(o) => !o && !pendiente && setConfirmar(false)}>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <InfoIcon aria-hidden className="size-6 text-primary" />
              Confirme su voto
            </DialogTitle>
            <DialogDescription>
              Su selección: <strong>{seleccion}</strong>. No podrá modificarlo.
            </DialogDescription>
          </DialogHeader>
          <ErrorNoticeBanner error={error} />
          <DialogFooter>
            <Button variant="outline" color="neutral" disabled={pendiente} onClick={() => setConfirmar(false)}>
              <XIcon data-icon="inline-start" />Volver
            </Button>
            <Button disabled={pendiente} aria-busy={pendiente} onClick={() => onConfirmar(eleccion === BLANCO ? null : Number(eleccion))}>
              Confirmar voto
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
        <div className="flex flex-col gap-4">
          <div>
            <h1 id="tarjeton-titulo" className="text-2xl font-bold">{t.eleccion} · Votación secreta</h1>
            <p className="text-sm text-muted-foreground">
              Seleccione {t.maximo} candidatura (mínimo {t.minimo}, máximo {t.maximo})
            </p>
          </div>
          <RadioGroup aria-labelledby="tarjeton-titulo" value={eleccion} onValueChange={(v) => setEleccion(String(v))} className="gap-0 divide-y">
            {t.candidatos.map((c) => (
              <label key={c.id} className="flex cursor-pointer items-center gap-4 py-3">
                <RadioGroupItem value={String(c.id)} />
                {c.fotoUrl ? (
                  <img src={c.fotoUrl} alt="" className="size-12 shrink-0 rounded-full object-cover" />
                ) : (
                  <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-full bg-primary/10 font-semibold text-primary">
                    {iniciales(c.nombre)}
                  </span>
                )}
                <span className="min-w-0">
                  <span className="block font-semibold">{c.nombre}</span>
                  {c.lema && <span className="block text-sm text-muted-foreground">Propuesta: {c.lema}</span>}
                </span>
              </label>
            ))}
            {t.votoEnBlanco && (
              <label className="flex cursor-pointer items-center gap-4 py-3">
                <RadioGroupItem value={BLANCO} />
                <span className="font-semibold">Voto en blanco</span>
              </label>
            )}
          </RadioGroup>
          <div className="flex justify-end">
            <Button disabled={!eleccion} onClick={() => setConfirmar(true)}>Continuar</Button>
          </div>
        </div>
    </section>
  )
}
