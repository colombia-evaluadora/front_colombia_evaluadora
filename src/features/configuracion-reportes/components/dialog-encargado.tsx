import { useState } from "react"
import { useStore } from "@tanstack/react-form"

import { ConfirmDiscardDialog } from "@/components/confirm-discard-dialog"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { CheckIcon } from "@/components/ui/icons"
import { parseDateValue } from "@/lib/date-value"
import { useAppForm } from "@/lib/forms"
import { isFieldInvalid, toFieldErrors } from "@/lib/forms/field-state"

import { encargadoFormSchema, type EncargadoFormValues } from "@/features/configuracion-reportes/api/schema"
import type { CargoFirmante, DocumentoRef, Encargado, Firmante } from "@/features/configuracion-reportes/api/types"
import { CampoFuncionario, type FuncionarioElegido } from "@/features/configuracion-reportes/components/campo-funcionario"
import { PieDialogoFormulario } from "@/features/configuracion-reportes/components/pie-dialogo-formulario"
import { etiquetaCargo } from "@/features/configuracion-reportes/lib/firmas"

const FORM_ID = "documento-encargado"

/**
 * Firmante encargado (R.1.FIR.3): quién firma mientras el titular de un cargo está ausente. Mientras está vigente, los
 * documentos que se generan llevan su firma; al vencer vuelve la del titular. Ser encargado no da el rol ni los
 * permisos del titular (Regla 3).
 */
export function DialogEncargado({
  documento,
  encargado,
  encargados,
  firmantes,
  onGuardar,
  onClose,
}: {
  documento: DocumentoRef
  /** null = registrar uno nuevo. */
  encargado: Encargado | null
  encargados: readonly Encargado[]
  /** Los firmantes con cargo del documento: a quién se puede reemplazar. */
  firmantes: readonly Firmante[]
  onGuardar: (encargado: Encargado) => void
  onClose: () => void
}) {
  const [elegido, setElegido] = useState<FuncionarioElegido | null>(encargado ? { id: encargado.fkFuncionario, nombre: encargado.funcionario } : null)
  const [confirmarDescarte, setConfirmarDescarte] = useState(false)

  const inicial: EncargadoFormValues = {
    cargo: encargado?.cargo ?? "",
    fkFuncionario: encargado ? String(encargado.fkFuncionario) : "",
    cargoMostrado: encargado?.cargoMostrado ?? "",
    desde: encargado?.desde ?? "",
    hasta: encargado?.hasta ?? "",
  }
  const form = useAppForm({
    defaultValues: inicial,
    validators: {
      onSubmit: encargadoFormSchema(
        encargados.filter((e) => e !== encargado),
        firmantes,
      ),
    },
    onSubmit: ({ value }) =>
      onGuardar({
        cargo: value.cargo as CargoFirmante,
        cargoNombre: etiquetaCargo(value.cargo),
        fkFuncionario: Number(value.fkFuncionario),
        funcionario: elegido?.nombre ?? "",
        cargoMostrado: value.cargoMostrado.trim(),
        desde: value.desde,
        hasta: value.hasta,
      }),
  })
  const valores = useStore(form.store, (s) => s.values)
  const intentos = useStore(form.store, (s) => s.submissionAttempts)
  const cambios = JSON.stringify(valores) !== JSON.stringify(inicial)
  const cerrar = () => (cambios ? setConfirmarDescarte(true) : onClose())

  const reemplazables = firmantes
    .filter((f) => f.cargo && f.cargo !== "RESPONSABLE_GRUPO")
    .map((f) => ({
      value: f.cargo as string,
      label: f.funcionario ? `${etiquetaCargo(f.cargo)} · ${f.funcionario}` : etiquetaCargo(f.cargo),
    }))

  return (
    <>
      <Dialog open onOpenChange={(abierto) => !abierto && cerrar()}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Firmante encargado</DialogTitle>
          </DialogHeader>
          <form
            id={FORM_ID}
            className="grid gap-x-4 gap-y-5 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault()
              void form.handleSubmit()
            }}
          >
            <div className="sm:col-span-2">
              <form.AppField name="cargo">{(f) => <f.SelectField label="Reemplaza a" required options={reemplazables} />}</form.AppField>
            </div>
            <form.Field name="fkFuncionario">
              {(f) => (
                <CampoFuncionario
                  id="encargado-funcionario"
                  label="Funcionario encargado"
                  required
                  documento={documento}
                  cargo=""
                  value={f.state.value}
                  actual={elegido}
                  error={isFieldInvalid(f, intentos) ? toFieldErrors(f.state.meta.errors)[0]?.message : undefined}
                  onChange={(valor, opcion) => {
                    setElegido(opcion ? { id: opcion.id, nombre: opcion.nombre } : null)
                    f.handleChange(valor)
                  }}
                />
              )}
            </form.Field>
            <form.AppField name="cargoMostrado">
              {(f) => <f.TextField label="Cargo que se muestra" required maxLength={60} showCounter placeholder="Rector encargado" />}
            </form.AppField>
            <form.AppField name="desde">{(f) => <f.DateField label="Vigente desde" required />}</form.AppField>
            <form.AppField name="hasta">
              {(f) => (
                <f.DateField
                  label="Vigente hasta"
                  required
                  minDate={parseDateValue(valores.desde)}
                  description="Firmar no le da el rol ni los permisos del titular."
                />
              )}
            </form.AppField>
          </form>
          <PieDialogoFormulario formId={FORM_ID} cambios={cambios} onCancelar={cerrar} icono={<CheckIcon data-icon="inline-start" />} accion="Guardar" />
        </DialogContent>
      </Dialog>
      <ConfirmDiscardDialog open={confirmarDescarte} onOpenChange={setConfirmarDescarte} onConfirm={onClose} />
    </>
  )
}
