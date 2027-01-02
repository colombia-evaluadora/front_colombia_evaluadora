import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { EyeIcon, InfoIcon, XIcon } from "@/components/ui/icons"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Textarea, TEXTAREA_OUTLINED } from "@/components/ui/textarea"
import type { CuestionarioBorrador, CuestionarioBorradorPregunta } from "@/features/planeador/api/types/cuestionario"
import { formatoPuntaje } from "@/features/planeador/lib/instrumento-faltantes"
import { formatoFechaHora, TIPO_PREGUNTA, totalPuntaje } from "@/features/planeador/lib/cuestionario-validaciones"

function RespuestaPregunta({ pregunta }: { pregunta: CuestionarioBorradorPregunta }) {
  if (pregunta.tipo === TIPO_PREGUNTA.multiple) {
    return (
      <div className="flex flex-col gap-2">
        {pregunta.opciones.map((opcion) => (
          <label key={opcion.id} className="flex items-center gap-2 text-sm">
            <Checkbox disabled />
            {opcion.texto}
          </label>
        ))}
      </div>
    )
  }
  if (pregunta.tipo === TIPO_PREGUNTA.unica || pregunta.tipo === TIPO_PREGUNTA.verdaderoFalso) {
    return (
      <RadioGroup disabled className="flex flex-col gap-2">
        {pregunta.opciones.map((opcion) => (
          <label key={opcion.id} className="flex items-center gap-2 text-sm">
            <RadioGroupItem value={String(opcion.id)} />
            {opcion.texto}
          </label>
        ))}
      </RadioGroup>
    )
  }
  if (pregunta.tipo === TIPO_PREGUNTA.archivo) {
    return <p className="text-muted-foreground text-sm">El estudiante adjunta hasta 3 archivos de 10 MB.</p>
  }
  return <Textarea className={TEXTAREA_OUTLINED} disabled rows={3} aria-label="Respuesta" placeholder="Respuesta del estudiante" />
}

interface DialogVistaPreviaCuestionarioProps {
  borrador: CuestionarioBorrador
  onCerrar: () => void
}

/** A.2.CUE.2 (vista previa): el cuestionario como lo ve el estudiante, sin crear un intento ni mostrar las correctas. */
export function DialogVistaPreviaCuestionario({ borrador, onCerrar }: DialogVistaPreviaCuestionarioProps) {
  return (
    <Dialog open onOpenChange={(abierto) => !abierto && onCerrar()}>
      <DialogContent showCloseButton={false} className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <EyeIcon className="size-5" />
            {borrador.titulo || "Cuestionario"}
          </DialogTitle>
          <DialogDescription render={<div className="flex flex-col gap-1" />}>
            <p>
              {borrador.apertura && borrador.cierre
                ? `Disponible del ${formatoFechaHora(borrador.apertura)} al ${formatoFechaHora(borrador.cierre)}.`
                : "Sin fechas de disponibilidad."}
            </p>
            <p>
              {[
                borrador.duracionMin ? `${borrador.duracionMin} min por intento` : null,
                borrador.intentosPermitidos ? `${borrador.intentosPermitidos} ${borrador.intentosPermitidos === 1 ? "intento permitido" : "intentos permitidos"}` : null,
                `Total posible ${formatoPuntaje(totalPuntaje(borrador.preguntas))}`,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </DialogDescription>
        </DialogHeader>
        <Alert variant="info">
          <InfoIcon />
          <AlertDescription>Así lo verá el estudiante. La vista previa no crea un intento.</AlertDescription>
        </Alert>
        {borrador.instrucciones && <p className="text-sm whitespace-pre-wrap">{borrador.instrucciones}</p>}
        <ol className="flex flex-col gap-5">
          {borrador.preguntas.map((pregunta, indice) => (
            <li key={pregunta.id} className="flex flex-col gap-2 rounded-sm border border-input p-3">
              <p className="text-sm font-medium whitespace-pre-wrap">
                {indice + 1}. {pregunta.enunciado}
                <span className="text-muted-foreground ml-2 font-normal">
                  ({formatoPuntaje(pregunta.puntajeMax ?? 0)} pts)
                </span>
              </p>
              <RespuestaPregunta pregunta={pregunta} />
            </li>
          ))}
        </ol>
        <DialogFooter>
          <Button variant="outline" color="neutral" type="button" onClick={onCerrar}>
            <XIcon data-icon="inline-start" />
            Cerrar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
