import { useState } from "react"
import { format, startOfDay } from "date-fns"

import { DatePicker } from "@/components/date-picker"
import { NoticeBanner } from "@/components/notice/notice-banner"
import { Button } from "@/components/ui/button"
import { CharacterCounter } from "@/components/ui/character-counter"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { LockIcon, PaperPlaneTiltIcon, XIcon } from "@/components/ui/icons"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Textarea, TEXTAREA_OUTLINED } from "@/components/ui/textarea"
import { getErrorMessage } from "@/lib/api-client"
import { parseDateValue } from "@/lib/date-value"
import { useAccionProceso } from "@/features/comunicaciones/procesos/api/procesos"
import type { EleccionProceso, Postulacion, Proceso } from "@/features/comunicaciones/procesos/api/procesos"

const OBS_MAX = 500

export interface RequisitoRevisado {
  REQUISITO: string
  RESULTADO: "CUMPLE" | "NO_CUMPLE" | "SUBSANAR"
  OBSERVACION: string
}

/** Plazo de subsanación del cronograma del proceso (fecha `yyyy-MM-dd` o ISO); null si no se fijó. */
export function plazoSubsanacion(proceso: Proceso) {
  const v = proceso.cronograma?.subsanacion
  return v ? (parseDateValue(v.slice(0, 10)) ?? null) : null
}

/**
 * Pedir subsanación (M.4.POS.1): un «Qué debe corregir» por requisito pendiente, fecha límite entre hoy y el plazo
 * de subsanación del proceso, y observación. Desde la fila se eligen los requisitos pendientes; desde «Revisar»
 * llegan fijos (`resto` trae lo ya marcado como Cumple / No cumple para guardarlo en la misma revisión).
 * La postulación pasa a En subsanación y el servidor avisa al candidato.
 */
export function DialogoSubsanacion({
  proceso,
  e,
  p,
  pendientes,
  fijos = false,
  resto = [],
  observacion: obsInicial = "",
  onCerrar,
  onHecho,
}: {
  proceso: Proceso
  e: EleccionProceso
  p: Postulacion
  pendientes: string[]
  /** Los pendientes vienen de la revisión y no se pueden desmarcar. */
  fijos?: boolean
  resto?: RequisitoRevisado[]
  observacion?: string
  onCerrar: () => void
  onHecho: (m: string) => void
}) {
  const accion = useAccionProceso()
  const [error, setError] = useState<string | null>(null)
  const [intentado, setIntentado] = useState(false)
  const [marcados, setMarcados] = useState<string[]>(fijos ? pendientes : [])
  const [correccion, setCorreccion] = useState<Record<string, string>>({})
  const [limite, setLimite] = useState<Date | undefined>()
  const [observacion, setObservacion] = useState(obsInicial)
  const hoy = startOfDay(new Date())
  const plazo = plazoSubsanacion(proceso)

  const errLimite = !limite
    ? "La fecha límite es obligatoria."
    : limite < hoy
      ? "La fecha límite no puede ser anterior a hoy."
      : plazo && limite > plazo
        ? "La fecha límite no puede superar el plazo de subsanación del proceso."
        : null
  const errMarcados = marcados.length === 0 ? "Marque al menos un requisito pendiente de subsanar." : null
  const faltaCorreccion = (r: string) => !correccion[r]?.trim()

  const enviar = () => {
    setIntentado(true)
    if (errLimite || errMarcados || marcados.some(faltaCorreccion)) return
    setError(null)
    const fin = new Date(limite!)
    fin.setHours(23, 59, 0, 0)
    accion.mutate(
      {
        ruta: `/postulaciones/${p.id}/revisar`,
        cuerpo: {
          DECISION: "SUBSANAR",
          LIMITE: fin.toISOString(),
          MOTIVO: observacion.trim() || null,
          REQUISITOS: [
            ...resto.filter((r) => !marcados.includes(r.REQUISITO)),
            ...marcados.map((r) => ({ REQUISITO: r, RESULTADO: "SUBSANAR", OBSERVACION: correccion[r].trim() })),
          ],
        },
      },
      { onSuccess: () => onHecho(`Subsanación pedida a ${p.nombre}.`), onError: (x) => setError(getErrorMessage(x)) },
    )
  }
  const cerrar = () => !accion.isPending && onCerrar()

  return (
    <Dialog open onOpenChange={(o) => !o && cerrar()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Pedir subsanación: {p.nombre}</DialogTitle>
        </DialogHeader>
        {error && <NoticeBanner onClose={() => setError(null)} variant="error" notice={{ id: 0, message: error }} />}
        {e.requisitos.length === 0 ? (
          <p className="text-sm text-muted-foreground">La convocatoria de esta elección no tiene requisitos que subsanar.</p>
        ) : (
          <div className="flex flex-col gap-4">
            {/* M.4.POS.4: tabla Requisito · Qué debe corregir. Desde la fila (sin revisión previa) cada requisito lleva
                casilla para marcarlo pendiente; desde «Revisar» llegan fijos los marcados Pendiente de subsanar. */}
            <div className="flex flex-col gap-1.5">
              <p className="text-sm">
                <span className="text-red">* </span>Requisitos que se deben subsanar
              </p>
              <Table>
                <TableHeader>
                  <TableRow>
                    {!fijos && <TableHead className="w-10"><span className="sr-only">Pendiente</span></TableHead>}
                    <TableHead>Requisito</TableHead>
                    <TableHead>
                      <span className="text-red">* </span>Qué debe corregir
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(fijos ? marcados : pendientes).map((r, i) => {
                    const activo = marcados.includes(r)
                    const invalido = intentado && activo && faltaCorreccion(r)
                    return (
                      <TableRow key={r}>
                        {!fijos && (
                          <TableCell>
                            <Checkbox
                              aria-label={`Pedir subsanar ${r}`}
                              checked={activo}
                              onCheckedChange={(c) => setMarcados((v) => (c ? [...v, r] : v.filter((x) => x !== r)))}
                            />
                          </TableCell>
                        )}
                        <TableCell className="align-top whitespace-normal">{r}</TableCell>
                        <TableCell className="align-top">
                          <Input
                            variant="outlined"
                            id={`subsanar-${i}`}
                            aria-label={`Qué debe corregir: ${r}`}
                            maxLength={OBS_MAX}
                            placeholder="Agregar"
                            disabled={!activo}
                            value={correccion[r] ?? ""}
                            aria-invalid={invalido || undefined}
                            onChange={(x) => setCorreccion((v) => ({ ...v, [r]: x.target.value }))}
                          />
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
              {intentado && errMarcados && <p className="text-xs text-red">{errMarcados}</p>}
              {intentado && marcados.some(faltaCorreccion) && <p className="text-xs text-red">Indique qué debe corregir en cada requisito.</p>}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field variant="outlined" data-invalid={(intentado && !!errLimite) || undefined}>
                <FieldLabel htmlFor="subsanar-limite">
                  Fecha límite<span className="text-red">*</span>
                </FieldLabel>
                <DatePicker mode="date" id="subsanar-limite" value={limite} onChange={setLimite} minDate={hoy} maxDate={plazo ?? undefined} />
                {intentado && errLimite && <FieldError>{errLimite}</FieldError>}
              </Field>
              <Field variant="outlined">
                <FieldLabel htmlFor="subsanar-plazo">Plazo de subsanación del proceso</FieldLabel>
                <div className="relative">
                  <Input placeholder="Agregar" id="subsanar-plazo" readOnly disabled value={plazo ? `hasta ${format(plazo, "dd/MM/yyyy")}` : "Sin fijar"} />
                  <LockIcon className="absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
                </div>
              </Field>
            </div>
            <Field variant="outlined">
              <FieldLabel htmlFor="subsanar-observacion">Observación</FieldLabel>
              <Textarea
                id="subsanar-observacion"
                className={TEXTAREA_OUTLINED}
                maxLength={OBS_MAX}
                placeholder="Agregar"
                value={observacion}
                onChange={(x) => setObservacion(x.target.value)}
              />
              <CharacterCounter value={observacion} max={OBS_MAX} />
            </Field>
          </div>
        )}
        <DialogFooter className="items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">Los campos marcados con * son obligatorios</p>
          <div className="flex gap-2">
            <Button variant="outline" color="neutral" disabled={accion.isPending} onClick={cerrar}>
              <XIcon data-icon="inline-start" />Cancelar
            </Button>
            <Button disabled={accion.isPending || e.requisitos.length === 0} onClick={enviar}>
              <PaperPlaneTiltIcon data-icon="inline-start" />Pedir subsanación
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
