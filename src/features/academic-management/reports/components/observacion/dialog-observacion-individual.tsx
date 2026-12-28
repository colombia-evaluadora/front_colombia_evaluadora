
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { ArrowCounterClockwiseIcon, CheckIcon, SpinnerIcon, XIcon } from "@/components/ui/icons"

import { useObservacionFuentesQuery } from "@/features/academic-management/reports/api/query/use-observacion-fuentes-query"
import type { ObjetivoObservacion } from "@/features/academic-management/reports/api/types/formativo"
import type {
  FuenteObservacion,
  ObservacionPropuesta,
} from "@/features/academic-management/reports/api/types/observacion-periodo"
import {
  AvisoIaObservacion,
  CampoObservacion,
} from "@/features/academic-management/reports/components/observacion/campo-observacion"
import {
  claveObjetivo,
  MAX_OBSERVACION_PERIODO,
} from "@/features/academic-management/reports/hooks/use-observacion-periodo"
import { diaCorto } from "@/features/academic-management/reports/utils/fecha-corta"

const EXTRACTO_MAX = 80

function extracto(texto: string): string {
  return texto.length > EXTRACTO_MAX ? `${texto.slice(0, EXTRACTO_MAX).trimEnd()}…` : texto
}

function LineaFuente({ fuente, nivel }: { fuente: FuenteObservacion; nivel: string | null }) {
  const detalle = [nivel, diaCorto(fuente.fecha)].filter(Boolean).join(" · ")
  return (
    <li>
      <strong>{fuente.actividad}</strong>
      {detalle && ` · ${detalle}`} — {extracto(fuente.observacion ?? "")}
    </li>
  )
}

interface DialogObservacionIndividualProps {
  objetivo: ObjetivoObservacion
  propuesta: ObservacionPropuesta
  periodoId: number
  periodoNombre: string
  texto: string
  onTextoChange: (texto: string) => void
  ocupado: boolean
  guardando: boolean
  onRegenerar: () => void
  onConfirmar: () => void
  onCerrar: () => void
}

/** OBS.2: propuesta para un estudiante × área, editable, que se confirma como Definida. */
export function DialogObservacionIndividual({
  objetivo,
  propuesta,
  periodoId,
  periodoNombre,
  texto,
  onTextoChange,
  ocupado,
  guardando,
  onRegenerar,
  onConfirmar,
  onCerrar,
}: DialogObservacionIndividualProps) {
  const fuentes = useObservacionFuentesQuery({ matriculaId: objetivo.matriculaId, periodoId })
  const delArea = (fuentes.data ?? []).filter(
    (f) => f.observacion && (objetivo.asignaturaId == null || f.asignatura === objetivo.area),
  )
  const nivelDe = (actividad: string) =>
    objetivo.registros.find((r) => r.actividad === actividad)?.momentoNombre ?? null
  const evidencias = propuesta.payload?.evidencias?.length ?? 0
  const limpio = texto.trim()

  return (
    <Dialog open onOpenChange={(open) => !open && !guardando && onCerrar()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            Observación del período — {objetivo.estudiante} · {objetivo.area} · {periodoNombre}
          </DialogTitle>
          <DialogDescription className="font-semibold text-foreground">
            Se generó con {propuesta.origen} {propuesta.origen === 1 ? "observación" : "observaciones"} y {evidencias}{" "}
            {evidencias === 1 ? "evidencia" : "evidencias"} del período
          </DialogDescription>
        </DialogHeader>

        {delArea.length > 0 && (
          <ul className="flex flex-col gap-1 rounded-md border border-input bg-muted/30 px-3 py-2 text-xs">
            {delArea.map((fuente) => (
              <LineaFuente key={`${fuente.fecha}|${fuente.actividad}|${fuente.asignatura}|${fuente.observacion}`} fuente={fuente} nivel={nivelDe(fuente.actividad)} />
            ))}
          </ul>
        )}

        <CampoObservacion
          id={`observacion-${claveObjetivo(objetivo)}`}
          etiqueta={`Observación del período (${propuesta.deIa ? "propuesta de la IA" : "borrador"}, editable)`}
          value={texto}
          onChange={onTextoChange}
          disabled={ocupado || guardando}
        />

        <AvisoIaObservacion deIa={propuesta.deIa} />

        <DialogFooter>
          <Button type="button" variant="outline" color="neutral" disabled={guardando} onClick={onCerrar}>
            <XIcon data-icon="inline-start" />
            Cancelar
          </Button>
          <Button type="button" variant="outline" color="neutral" disabled={ocupado || guardando} onClick={onRegenerar}>
            {ocupado ? (
              <SpinnerIcon className="animate-spin" data-icon="inline-start" />
            ) : (
              <ArrowCounterClockwiseIcon data-icon="inline-start" />
            )}
            Volver a generar
          </Button>
          <Button
            type="button"
            color="primary"
            disabled={ocupado || guardando || limpio === "" || texto.length > MAX_OBSERVACION_PERIODO}
            onClick={onConfirmar}
          >
            {guardando ? (
              <SpinnerIcon className="animate-spin" data-icon="inline-start" />
            ) : (
              <CheckIcon data-icon="inline-start" />
            )}
            Confirmar observación
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
