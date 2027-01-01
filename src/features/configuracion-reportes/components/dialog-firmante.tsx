import { useState } from "react"
import { useStore } from "@tanstack/react-form"

import { ConfirmDiscardDialog } from "@/components/confirm-discard-dialog"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { CheckIcon, ControlPointIcon } from "@/components/ui/icons"
import type { SelectOption } from "@/lib/catalog-options"
import { isFieldInvalid, toFieldErrors } from "@/lib/forms/field-state"
import { useAppForm } from "@/lib/forms"

import { firmanteFormSchema, type FirmanteFormValues } from "@/features/configuracion-reportes/api/schema"
import { useFuncionariosOpcionesQuery } from "@/features/configuracion-reportes/api/query/use-funcionarios-opciones-query"
import {
  ETIQUETA_CARGO_FIRMANTE,
  ETIQUETA_ORIGEN_FIRMANTE,
  type CargoFirmante,
  type DocumentoRef,
  type Firmante,
} from "@/features/configuracion-reportes/api/types"
import { CampoFuncionario, type FuncionarioElegido } from "@/features/configuracion-reportes/components/campo-funcionario"
import { PieDialogoFormulario } from "@/features/configuracion-reportes/components/pie-dialogo-formulario"
import {
  cargoMostradoPorDefecto,
  cargosDisponibles,
  cargosUsados,
  esCargoFirmante,
  etiquetaCargo,
  requiereFuncionario,
  siguienteOrden,
} from "@/features/configuracion-reportes/lib/firmas"
import { firmanteBase, origenDeCargo } from "@/features/configuracion-reportes/lib/plantilla-borrador"
import { unirEtiquetas } from "@/features/configuracion-reportes/lib/texto-campos"
import { CampoSoloLectura } from "@/features/evaluacion-desempeno/components/campos"

export interface FirmantesDeBase {
  cargos: readonly SelectOption<string>[]
  /** Los que firman sin cargo: Matrícula, Quien genera y Participantes del acta. */
  origenes: readonly SelectOption<string>[]
  todosLosOrigenes: readonly SelectOption<string>[]
}

const FORM_ID = "documento-firmante"
const CARGOS_DEL_ESTABLECIMIENTO: readonly string[] = ["RECTOR", "SECRETARIO"]
const ETIQUETAS_POR_DEFECTO = new Set<string>(Object.values(ETIQUETA_CARGO_FIRMANTE))

const mensaje = (errores: unknown[]) => toFieldErrors(errores)[0]?.message

/**
 * Agregar o modificar un firmante (R.1.FIR.2): Cargo, Funcionario (solo con Coordinador u Otro funcionario), Cargo que se
 * muestra y Orden. Rector(a) y Secretario(a) son los de Establecimiento y Responsable de grupo el del grupo del
 * estudiante: el campo Funcionario queda con candado (Regla 3).
 */
export function DialogFirmante({
  documento,
  firmante,
  firmantes,
  maximo,
  cargoFijo,
  onGuardar,
  onClose,
  base,
}: {
  /** Plantilla base (R.2): los cargos y los orígenes sin cargo que ofrece el back; el funcionario lo pone cada establecimiento. */
  base?: FirmantesDeBase
  documento: DocumentoRef
  /** null = agregar. */
  firmante: Firmante | null
  firmantes: readonly Firmante[]
  maximo: number
  /** El cargo tiene un firmante encargado: no se cambia por otro (el back rechazaría quitarlo). */
  cargoFijo: boolean
  onGuardar: (firmante: Firmante) => void
  onClose: () => void
}) {
  const otros = firmantes.filter((f) => f !== firmante)
  const etiquetasDeBase = new Map([...(base?.cargos ?? []), ...(base?.origenes ?? [])].map((o) => [o.value, o.label]))
  const etiqueta = (valor: string) => (base ? (etiquetasDeBase.get(valor) ?? valor) : etiquetaCargo(valor))
  const [elegido, setElegido] = useState<FuncionarioElegido | null>(
    firmante?.fkFuncionario != null ? { id: firmante.fkFuncionario, nombre: firmante.funcionario ?? "" } : null,
  )
  const [confirmarDescarte, setConfirmarDescarte] = useState(false)

  const inicial: FirmanteFormValues = firmante
    ? {
        cargo: firmante.cargo ?? (base ? (firmante.origen ?? "") : ""),
        fkFuncionario: firmante.fkFuncionario != null ? String(firmante.fkFuncionario) : "",
        cargoMostrado: firmante.cargoMostrado,
        orden: String(firmante.orden),
      }
    : { cargo: "", fkFuncionario: "", cargoMostrado: "", orden: String(siguienteOrden(otros)) }
  // Matrícula, Quien genera y Participantes del acta: firman sin cargo y el origen lo fija la base.
  const deOrigen = !base && firmante != null && !firmante.cargo && Boolean(firmante.origen)

  const form = useAppForm({
    defaultValues: inicial,
    validators: { onSubmit: firmanteFormSchema(otros, maximo, Boolean(base), deOrigen) },
    onSubmit: ({ value }) => {
      if (deOrigen && firmante) {
        onGuardar({ ...firmante, cargoMostrado: value.cargoMostrado.trim(), orden: Number(value.orden) })
        return
      }
      if (base) {
        const esCargo = base.cargos.some((c) => c.value === value.cargo)
        onGuardar(
          firmanteBase({
            cargo: esCargo ? value.cargo : null,
            nombre: etiqueta(value.cargo),
            origen: esCargo ? origenDeCargo(value.cargo) : value.cargo,
            orden: Number(value.orden),
            cargoMostrado: value.cargoMostrado.trim(),
          }),
        )
        return
      }
      const cargo = value.cargo as CargoFirmante
      const eligeFuncionario = requiereFuncionario(cargo)
      const fijo = CARGOS_DEL_ESTABLECIMIENTO.includes(cargo)
      onGuardar({
        orden: Number(value.orden),
        cargo,
        cargoNombre: etiquetaCargo(cargo),
        origen: null,
        protegido: fijo,
        fkFuncionario: eligeFuncionario ? Number(value.fkFuncionario) : null,
        funcionario: eligeFuncionario ? (elegido?.nombre ?? null) : fijo ? (delEstablecimiento?.nombre ?? null) : null,
        cargoMostrado: value.cargoMostrado.trim(),
        sinFuncionario: fijo && !delEstablecimiento,
      })
    },
  })
  const valores = useStore(form.store, (s) => s.values)
  const intentos = useStore(form.store, (s) => s.submissionAttempts)
  const cambios = JSON.stringify(valores) !== JSON.stringify(inicial)
  const cargo = esCargoFirmante(valores.cargo) ? valores.cargo : ""
  const eligeFuncionario = !base && requiereFuncionario(cargo)
  const fijo = !base && CARGOS_DEL_ESTABLECIMIENTO.includes(cargo)
  const delEstablecimiento = useFuncionariosOpcionesQuery({ ...documento, cargo: cargo || "", buscar: "" }, fijo).data?.[0]

  const usados = cargosUsados(firmantes, firmante)
  const opcionesCargo: SelectOption<string>[] = base
    ? [...base.cargos.filter((c) => !otros.some((f) => f.cargo === c.value)), ...base.origenes]
    : cargosDisponibles(firmantes, firmante)
        .filter((c) => !cargoFijo || c === firmante?.cargo)
        .map((c) => ({ value: c, label: ETIQUETA_CARGO_FIRMANTE[c] }))
  const origenElegido = base?.cargos.some((c) => c.value === valores.cargo) ? origenDeCargo(valores.cargo) : valores.cargo
  const aviso = usados.length > 0 ? `${unirEtiquetas(usados.map(etiqueta))} ya ${usados.length > 1 ? "están" : "está"} en el documento.` : undefined
  const cerrar = () => (cambios ? setConfirmarDescarte(true) : onClose())

  return (
    <>
      <Dialog open onOpenChange={(abierto) => !abierto && cerrar()}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{firmante ? "Modificar firmante" : "Agregar firmante"}</DialogTitle>
          </DialogHeader>
          <form
            id={FORM_ID}
            className="grid gap-x-4 gap-y-5 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault()
              void form.handleSubmit()
            }}
          >
            {deOrigen ? (
              <div className="sm:col-span-2">
                <CampoSoloLectura
                  id="firmante-origen"
                  label="Origen del firmante"
                  valor={ETIQUETA_ORIGEN_FIRMANTE[firmante?.origen ?? ""] ?? firmante?.origen ?? ""}
                  descripcion="De dónde sale su nombre al generar el documento; lo fija la plantilla base."
                />
              </div>
            ) : (
              <>
                <form.AppField
                  name="cargo"
                  listeners={{
                    onChange: ({ value }) => {
                      form.setFieldValue("fkFuncionario", "")
                      setElegido(null)
                      const mostrado = form.getFieldValue("cargoMostrado")
                      const porDefecto = ETIQUETAS_POR_DEFECTO.has(mostrado) || [...etiquetasDeBase.values()].includes(mostrado)
                      if (!mostrado || porDefecto) form.setFieldValue("cargoMostrado", base ? etiqueta(value) : cargoMostradoPorDefecto(value))
                    },
                  }}
                >
                  {(f) => <f.SelectField label={base ? "Cargo u origen" : "Cargo"} required options={opcionesCargo} description={aviso} />}
                </form.AppField>
                {base ? (
                  <CampoSoloLectura
                    id="firmante-origen"
                    label="Origen del firmante"
                    valor={valores.cargo ? (base.todosLosOrigenes.find((o) => o.value === origenElegido)?.label ?? origenElegido) : ""}
                    descripcion="De dónde sale su nombre al generar el documento."
                  />
                ) : (
                <form.Field name="fkFuncionario">
                  {(f) => (
                    <CampoFuncionario
                      id="firmante-funcionario"
                      label="Funcionario"
                      required={eligeFuncionario}
                      documento={documento}
                      cargo={cargo}
                      disabled={!eligeFuncionario}
                      value={eligeFuncionario ? f.state.value : delEstablecimiento ? String(delEstablecimiento.id) : ""}
                      actual={eligeFuncionario ? elegido : delEstablecimiento ? { id: delEstablecimiento.id, nombre: delEstablecimiento.nombre } : null}
                      placeholder={textoSinElegir(cargo)}
                      error={isFieldInvalid(f, intentos) ? mensaje(f.state.meta.errors) : undefined}
                      onChange={(valor, opcion) => {
                        setElegido(opcion ? { id: opcion.id, nombre: opcion.nombre } : null)
                        f.handleChange(valor)
                      }}
                    />
                  )}
                </form.Field>
                )}
              </>
            )}
            <form.AppField name="cargoMostrado">{(f) => <f.TextField label="Cargo que se muestra" required maxLength={60} showCounter />}</form.AppField>
            <form.AppField name="orden">{(f) => <f.NumberField label="Orden" required maxDigits={1} placeholder="1 a 3" />}</form.AppField>
          </form>
          <PieDialogoFormulario
            formId={FORM_ID}
            cambios={cambios}
            onCancelar={cerrar}
            icono={firmante ? <CheckIcon data-icon="inline-start" /> : <ControlPointIcon data-icon="inline-start" />}
            accion={firmante ? "Guardar" : "Agregar"}
          />
        </DialogContent>
      </Dialog>
      <ConfirmDiscardDialog open={confirmarDescarte} onOpenChange={setConfirmarDescarte} onConfirm={onClose} />
    </>
  )
}

function textoSinElegir(cargo: CargoFirmante | ""): string {
  if (!cargo) return "Elija primero el cargo"
  if (cargo === "RESPONSABLE_GRUPO") return "El del grupo del estudiante"
  if (requiereFuncionario(cargo)) return "Seleccione"
  return "El de Establecimiento"
}
