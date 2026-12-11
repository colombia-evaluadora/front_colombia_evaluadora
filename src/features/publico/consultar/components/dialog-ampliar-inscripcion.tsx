import { useState } from "react"

import { SelectOpciones } from "@/components/select-opciones"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldLabel } from "@/components/ui/field"
import { InfoIcon, PlusIcon, XIcon } from "@/components/ui/icons"
import { Spinner } from "@/components/ui/spinner"

import { useContextoInscripcionQuery } from "@/features/publico/inscribir/api/inscripcion-publica"
import type { InscripcionConsulta } from "@/features/publico/consultar/datos-demo"
import { opcionesParaAmpliar } from "@/features/publico/consultar/utils"

/**
 * Ampliar inscripción (U.3.EST.1a): agrega una opción de cupo del mismo grado, de la cascada pública. La nueva queda
 * de última en el orden de preferencia; se puede reordenar con Editar.
 */
export function DialogAmpliarInscripcion({
  insc,
  open,
  trabajando,
  onClose,
  onAgregar,
}: {
  insc: InscripcionConsulta
  open: boolean
  trabajando: boolean
  onClose: () => void
  onAgregar: (periodoId: number, gradoId: number) => void
}) {
  const [elegida, setElegida] = useState("")
  const contexto = useContextoInscripcionQuery()
  const opciones = opcionesParaAmpliar(contexto.data?.opciones ?? [], insc)
  const opcion = opciones.find((o) => String(o.periodoId) === elegida)

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next && !trabajando) {
          setElegida("")
          onClose()
        }
      }}
    >
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>Ampliar inscripción {insc.numero}</DialogTitle>
          <DialogDescription>
            Agregue otra opción de cupo para {insc.grado}. Queda de última en su orden de preferencia.
          </DialogDescription>
        </DialogHeader>

        {!contexto.isPending && opciones.length === 0 ? (
          <Alert variant="info">
            <InfoIcon />
            <AlertDescription>No hay otras opciones con inscripciones abiertas para este grado.</AlertDescription>
          </Alert>
        ) : (
          <Field variant="outlined">
            <FieldLabel htmlFor="ampliar-opcion">
              <span>
                Opción de cupo<span data-required-mark="">*</span>
              </span>
            </FieldLabel>
            <SelectOpciones
              id="ampliar-opcion"
              opciones={opciones.map((o) => ({ value: String(o.periodoId), label: o.etiqueta }))}
              value={elegida}
              onValueChange={setElegida}
              disabled={contexto.isPending || trabajando}
              placeholder={contexto.isPending ? "Cargando opciones…" : "Seleccione"}
            />
          </Field>
        )}

        <DialogFooter className="items-center sm:justify-between">
          <p className="text-muted-foreground text-xs">Los campos marcados con * son obligatorios</p>
          <div className="flex gap-2">
            <Button variant="outline" color="neutral" disabled={trabajando} onClick={elegida ? () => setElegida("") : onClose}>
              <XIcon data-icon="inline-start" />
              {elegida ? "Cancelar" : "Cerrar"}
            </Button>
            <Button disabled={!opcion || trabajando} onClick={() => opcion && onAgregar(opcion.periodoId, opcion.gradoId)}>
              {trabajando ? <Spinner data-icon="inline-start" /> : <PlusIcon data-icon="inline-start" />}
              Agregar opción
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
