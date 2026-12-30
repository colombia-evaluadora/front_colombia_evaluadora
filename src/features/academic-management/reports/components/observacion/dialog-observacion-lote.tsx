import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { CheckIcon, SpinnerIcon, WarningIcon, XIcon } from "@/components/ui/icons"

import {
  AvisoIaObservacion,
  CampoObservacion,
} from "@/features/academic-management/reports/components/observacion/campo-observacion"
import {
  claveObjetivo,
  MAX_OBSERVACION_PERIODO,
  type ItemLote,
  type OmitidaLote,
} from "@/features/academic-management/reports/hooks/use-observacion-periodo"

interface DialogObservacionLoteProps {
  items: ItemLote[]
  omitidas: OmitidaLote[]
  total: number
  /** «N estudiantes · Grupo» del título. */
  resumen: string
  periodoNombre: string
  textos: Record<string, string>
  onTextoChange: (clave: string, texto: string) => void
  guardando: boolean
  onConfirmar: () => void
  onCerrar: () => void
}

/** OBS.3: propuestas del lote; las áreas sin observaciones se listan como aviso y no se confirman. */
export function DialogObservacionLote({
  items,
  omitidas,
  total,
  resumen,
  periodoNombre,
  textos,
  onTextoChange,
  guardando,
  onConfirmar,
  onCerrar,
}: DialogObservacionLoteProps) {
  const incompletas = items.some((i) => {
    const texto = (textos[claveObjetivo(i.objetivo)] ?? "").trim()
    return texto === "" || texto.length > MAX_OBSERVACION_PERIODO
  })
  const primera = items[0] ? claveObjetivo(items[0].objetivo) : null

  return (
    <Dialog open onOpenChange={(open) => !open && !guardando && onCerrar()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            Observación del período — {resumen} · {periodoNombre}
          </DialogTitle>
        </DialogHeader>

        {omitidas.length > 0 && (
          <Alert variant="warning">
            <WarningIcon />
            <AlertTitle>
              Se generaron {items.length} de {total} propuestas.
            </AlertTitle>
            <AlertDescription>
              {omitidas.map((o) => (
                <p key={claveObjetivo(o.objetivo)}>{o.mensaje}</p>
              ))}
            </AlertDescription>
          </Alert>
        )}

        {items.length > 0 && (
          <Accordion className="max-h-[50vh] overflow-y-auto rounded-md border" defaultValue={primera ? [primera] : []}>
            {items.map(({ objetivo }) => {
              const clave = claveObjetivo(objetivo)
              return (
                <AccordionItem key={clave} value={clave}>
                  <AccordionTrigger>
                    <span>
                      {objetivo.estudiante}
                      <span className="font-normal text-muted-foreground">
                        {" "}
                        · {objetivo.area} · {periodoNombre}
                      </span>
                    </span>
                  </AccordionTrigger>
                  <AccordionContent className="pt-3">
                    <CampoObservacion
                      id={`observacion-${clave}`}
                      ariaLabel={`Observación de ${objetivo.estudiante} en ${objetivo.area}`}
                      value={textos[clave] ?? ""}
                      onChange={(texto) => onTextoChange(clave, texto)}
                      disabled={guardando}
                    />
                  </AccordionContent>
                </AccordionItem>
              )
            })}
          </Accordion>
        )}

        <AvisoIaObservacion deIa={items.every((i) => i.propuesta.deIa)} />

        <DialogFooter>
          <Button type="button" variant="outline" color="neutral" disabled={guardando} onClick={onCerrar}>
            <XIcon data-icon="inline-start" />
            Cancelar
          </Button>
          <Button type="button" color="primary" disabled={guardando || items.length === 0 || incompletas} onClick={onConfirmar}>
            {guardando ? (
              <SpinnerIcon className="animate-spin" data-icon="inline-start" />
            ) : (
              <CheckIcon data-icon="inline-start" />
            )}
            Confirmar todas ({items.length})
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
