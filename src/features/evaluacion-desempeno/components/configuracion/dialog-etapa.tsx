import { useStore } from "@tanstack/react-form"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { CheckIcon, ControlPointIcon, XIcon } from "@/components/ui/icons"
import { useAppForm } from "@/lib/forms"

import { makeEtapaFormSchema, type EtapaFormValues } from "@/features/evaluacion-desempeno/api/schema"
import type { Etapa, TipoEtapa } from "@/features/evaluacion-desempeno/api/types"
import { useLista } from "@/features/evaluacion-desempeno/hooks/use-lista"
import { esValoracion, llevaNombre, NOMBRE_MAX } from "@/features/evaluacion-desempeno/lib/cronograma"

const VACIA: EtapaFormValues = { tipo: "", nombre: "", inicio: "", fin: "", peso: Number.NaN }

const aValores = (e: Etapa): EtapaFormValues => ({
  tipo: e.tipo,
  nombre: e.nombre ?? "",
  inicio: e.inicio,
  fin: e.fin,
  peso: e.peso ?? Number.NaN,
})

/**
 * Agregar o Modificar etapa (D.5.CRO.2 y 2a): un ítem del constructor Etapas del ciclo. El nombre solo se pide en
 * Seguimiento y Valoración intermedia; el peso, solo en las valoraciones. Las reglas que miran las demás etapas
 * (cuántas de cada tipo, cruces de fechas) salen de `validarEtapa`.
 */
export function DialogEtapa({
  etapa,
  otras,
  onGuardar,
  onClose,
}: {
  /** null = agregar. */
  etapa: Etapa | null
  otras: Etapa[]
  onGuardar: (e: Etapa) => void
  onClose: () => void
}) {
  const tipos = useLista("ED_TIPO_ETAPA")
  const etiquetas = Object.fromEntries(tipos.opciones.map((o) => [o.value, o.label])) as Partial<Record<TipoEtapa, string>>
  const inicial = etapa ? aValores(etapa) : VACIA
  const form = useAppForm({
    defaultValues: inicial,
    validators: { onSubmit: makeEtapaFormSchema(otras, etiquetas) },
    onSubmit: ({ value }) => {
      const tipo = value.tipo as TipoEtapa
      onGuardar({
        id: etapa?.id ?? null,
        tipo,
        nombre: llevaNombre(tipo) ? value.nombre.trim() : null,
        inicio: value.inicio,
        fin: value.fin,
        peso: esValoracion(tipo) ? value.peso : null,
      })
    },
  })
  const tipo = useStore(form.store, (s) => s.values.tipo) as TipoEtapa | ""
  const cambios = useStore(form.store, (s) => JSON.stringify(s.values) !== JSON.stringify(inicial))
  const conNombre = tipo !== "" && llevaNombre(tipo)
  const conPeso = tipo !== "" && esValoracion(tipo)

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent showCloseButton={false} className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{etapa ? "Modificar etapa" : "Agregar etapa"}</DialogTitle>
        </DialogHeader>
        <form
          id="desempeno-etapa"
          className="grid gap-x-4 gap-y-5 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault()
            void form.handleSubmit()
          }}
        >
          <form.AppField
            name="tipo"
            listeners={{
              // Al cambiar de etapa se limpia lo que la nueva no lleva.
              onChange: ({ value }) => {
                if (!value || !llevaNombre(value as TipoEtapa)) form.setFieldValue("nombre", "")
                if (!value || !esValoracion(value as TipoEtapa)) form.setFieldValue("peso", Number.NaN)
              },
            }}
          >
            {(f) => <f.SelectField label="Etapa" required options={tipos.opciones} />}
          </form.AppField>
          <form.AppField name="nombre">
            {(f) => (
              <f.TextField
                label="Nombre"
                required={conNombre}
                disabled={!conNombre}
                maxLength={NOMBRE_MAX}
                showCounter={conNombre}
                placeholder={conNombre ? "Agregar" : "No aplica a esta etapa"}
                description={conNombre ? "De 3 a 60 caracteres." : undefined}
              />
            )}
          </form.AppField>
          <form.AppField name="inicio">{(f) => <f.DateField label="Fecha de inicio" required />}</form.AppField>
          <form.AppField name="fin">{(f) => <f.DateField label="Fecha de fin" required />}</form.AppField>
          <form.AppField name="peso">
            {(f) => (
              <f.NumberField
                label="Peso en la calificación final"
                required={conPeso}
                disabled={!conPeso}
                valueAs="number"
                maxDigits={3}
                max={100}
                suffix="%"
                placeholder={conPeso ? "Agregar" : "No aplica a esta etapa"}
                description={conPeso ? "Los pesos de las valoraciones suman 100 al publicar." : undefined}
              />
            )}
          </form.AppField>
        </form>
        <DialogFooter className="items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">Los campos marcados con * son obligatorios</p>
          <div className="flex gap-2">
            <Button type="button" variant="outline" color="neutral" onClick={onClose}>
              <XIcon data-icon="inline-start" />
              {cambios ? "Cancelar" : "Cerrar"}
            </Button>
            <Button type="submit" form="desempeno-etapa" disabled={!cambios}>
              {etapa ? <CheckIcon data-icon="inline-start" /> : <ControlPointIcon data-icon="inline-start" />}
              {etapa ? "Guardar" : "Agregar"}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
