import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { MarcoOpciones } from "@/components/marco-opciones"
import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { ArrowCounterClockwiseIcon, CheckIcon, PlusCircleIcon, SpinnerIcon, XIcon } from "@/components/ui/icons"
import { useRotulos } from "@/features/planeador/components/forms/form-editar-actividad/comun/hooks/use-rotulos-referente"
import { conDemostrativo } from "@/features/planeador/components/forms/form-editar-actividad/comun/lib/rotulos-texto"
import { useEscalaValoracion } from "@/features/planeador/components/forms/form-editar-actividad/bloque-5-evaluacion/hooks/use-escala-valoracion"
import { nuevoCriterio } from "@/features/planeador/components/forms/form-editar-actividad/bloque-5-evaluacion/lib/escala-criterios"
import type {
  EscalaCriterio,
  EscalaValoracion,
  EscalaValoracionTipo,
  InstrumentoPermitidoVariante,
} from "@/features/planeador/api/types/actividad"
import type { FormActividad } from "@/features/planeador/components/forms/form-editar-actividad/comun/types"
import { nombresRepetidos } from "@/features/planeador/lib/instrumento-faltantes"
import { SoloEdicion } from "@/features/planeador/components/forms/form-editar-actividad/comun/components/solo-edicion"
import { SinEscalaAviso } from "@/features/planeador/components/sin-escala-aviso"
import { CriterioEscalaCard } from "@/features/planeador/components/forms/form-editar-actividad/bloque-5-evaluacion/components/criterio-escala-card"

/**
 * Editor de la escala de valoración (Reglas 40-42). El modo (Numérica/Cualitativa) es
 * de toda la escala; cada criterio es un bloque independiente ("+ Agregar más") con su
 * nombre y:
 * - Numérica: "Valor asignado (escala)" — valor mínimo/máximo (precargados desde la
 *   escala de la institución y editables por criterio) e interpretación (texto libre).
 * - Cualitativa: "Escala de niveles" ("+ Agregar nivel") con Etiqueta, Descriptor y
 *   Puntaje; el valor máximo del criterio es el puntaje más alto (solo lectura).
 * La nota del instrumento la calcula el backend: suma obtenida / suma de máximos.
 * "Otro (personalizado)" con método Escala monta este mismo componente (Regla 41) con las
 * `variantes` de `campos.metodoValoracion.catalogo[ESCALA_VALORACION]`.
 *
 * Regla 40: los modos ofrecidos y los valores iniciales salen de `variantes[]` (con su
 * `precarga`) de la configuración de la actividad; elegir modo no hace petición. Sin
 * `precarga` en la configuración (respuesta anterior) se cae a `GET escala-precarga`.
 */
export function EscalaValoracionSection({
  form,
  tipoEvaluacion,
  variantes,
  configuracionLista = true,
  disabled,
}: {
  form: FormActividad
  /** `TIPO_EVALUACION` del referente; `null` no restringe. Solo se usa si no llegan `variantes`. */
  tipoEvaluacion: string | null
  /** `variantes` de `ESCALA_VALORACION` en la configuración (filtradas por `tipoEvaluacion` en el backend). */
  variantes?: InstrumentoPermitidoVariante[]
  /** `false` sin configuración (o mientras carga): no se pide el respaldo antes de saber si hace falta. */
  configuracionLista?: boolean
  disabled: boolean
}) {
  const rotulos = useRotulos()
  const {
    intentoGuardar,
    cargandoPrecarga,
    precargaDe,
    permiteNumerica,
    permiteCualitativa,
    nombreTipoEscala,
    restaurando,
    confirmarRestaurar,
    setConfirmarRestaurar,
    restaurar,
    sinContexto,
    nombreEscala,
    sinEscala,
  } = useEscalaValoracion({ form, tipoEvaluacion, variantes, configuracionLista, disabled })

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <SoloEdicion>
          <AlertDialog
            open={confirmarRestaurar}
            onOpenChange={(open) => {
              if (!restaurando) setConfirmarRestaurar(open)
            }}
          >
            <AlertDialogTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  color="primary"
                  size="sm"
                  disabled={disabled || cargandoPrecarga || sinContexto || sinEscala}
                />
              }
            >
              <ArrowCounterClockwiseIcon data-icon="inline-start" />
              Restaurar valores de la institución
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Restaurar valores de la institución</AlertDialogTitle>
                <AlertDialogDescription>
                  Los niveles y valores de cada criterio se reemplazan por los de la escala de valoración de la
                  institución. Se conservan los nombres de los criterios. ¿Desea continuar?
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel variant="outline" color="neutral" disabled={restaurando}>
                  <XIcon data-icon="inline-start" />
                  Cancelar
                </AlertDialogCancel>
                <AlertDialogAction onClick={restaurar} disabled={restaurando} aria-busy={restaurando}>
                  {restaurando ? (
                    <SpinnerIcon data-icon="inline-start" className="animate-spin" />
                  ) : (
                    <CheckIcon data-icon="inline-start" />
                  )}
                  Restaurar
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </SoloEdicion>
      </div>

      <form.Field name="escalaValoracion">
        {(field) => {
          const escala = field.state.value as EscalaValoracion

          function setCriterios(criterios: EscalaCriterio[]) {
            field.handleChange({ ...escala, criterios })
          }

          function updateCriterio(index: number, patch: Partial<EscalaCriterio>) {
            const next = escala.criterios.slice()
            next[index] = { ...next[index]!, ...patch }
            setCriterios(next)
          }

          const sinCriterios = intentoGuardar && escala.criterios.length === 0
          const precargaActual = precargaDe(escala.tipo)

          return (
            <>
              {permiteNumerica !== permiteCualitativa ? (
                <Field variant="outlined" className="sm:max-w-xs">
                  <FieldLabel htmlFor="escala-tipo">Tipo de escala</FieldLabel>
                  <Input placeholder="Agregar" id="escala-tipo" value={nombreTipoEscala ?? escala.tipo} readOnly disabled />
                  <FieldDescription>Por el Tipo de evaluación del Referente.</FieldDescription>
                </Field>
              ) : (
              <MarcoOpciones id="escala-tipo-opciones" label="Tipo de escala" className="sm:max-w-md">
                <RadioGroup
                  aria-labelledby="escala-tipo-opciones-label"
                  value={escala.tipo}
                  disabled={disabled || cargandoPrecarga}
                  onValueChange={(value) => {
                    const tipo = value as EscalaValoracionTipo
                    if (tipo === escala.tipo) return
                    // Cambiar de modo rehace cada criterio (conserva el nombre) con la precarga de esa variante.
                    field.handleChange({
                      ...escala,
                      tipo,
                      criterios: escala.criterios.map((c) => ({
                        ...nuevoCriterio(tipo, precargaDe(tipo)),
                        id: c.id,
                        nombre: c.nombre,
                      })),
                    })
                  }}
                >
                  {/* La opción que el referente no admite ni se muestra. */}
                  {permiteNumerica && (
                    <label className="flex items-center gap-2">
                      <RadioGroupItem value="Numérica" className="data-checked:bg-primary" />
                      Numérica
                    </label>
                  )}
                  {permiteCualitativa && (
                    <label className="flex items-center gap-2">
                      <RadioGroupItem value="Cualitativa" className="data-checked:bg-primary" />
                      Cualitativa
                    </label>
                  )}
                </RadioGroup>
              </MarcoOpciones>
              )}

              {sinEscala ? (
                <SinEscalaAviso />
              ) : (
                precargaActual && (
                  <p className="text-muted-foreground text-xs" data-testid="escala-precarga-origen">
                    {escala.tipo === "Cualitativa"
                      ? `Los niveles de cada criterio nuevo se precargan desde ${nombreEscala ? `"${nombreEscala}"` : "la escala de valoración de la institución"}. Los cambios solo aplican a ese criterio de ${conDemostrativo(rotulos.actividad)}.`
                      : `Los valores mínimo y máximo se precargan desde la escala de valoración de la institución${precargaActual.formato ? ` ("${precargaActual.formato}")` : ""}; puede ajustarlos en cada criterio.`}
                  </p>
                )
              )}

              {escala.criterios.length === 0 && !sinEscala && (
                // `tabIndex=-1`: sin controles adentro, "ir al error" enfoca el propio aviso.
                <div data-invalid={sinCriterios} tabIndex={-1}>
                  {sinCriterios ? (
                    <FieldError errors={[{ message: "Agrega al menos un criterio." }]} />
                  ) : (
                    <p className="text-muted-foreground text-sm">Esta escala todavía no tiene criterios.</p>
                  )}
                </div>
              )}

              <ul className="flex flex-col gap-4">
                {escala.criterios.map((criterio, index) => (
                  <li key={criterio.id}>
                    <CriterioEscalaCard
                      criterio={criterio}
                      index={index}
                      tipo={escala.tipo}
                      precarga={precargaActual}
                      intentoGuardar={intentoGuardar}
                      nombreRepetido={nombresRepetidos(escala.criterios.map((c) => c.nombre)).has(index)}
                      disabled={disabled}
                      onChange={(patch) => updateCriterio(index, patch)}
                      onRemove={() => setCriterios(escala.criterios.filter((_, i) => i !== index))}
                    />
                  </li>
                ))}
              </ul>

              {escala.tipo === "Numérica" && escala.criterios.length > 0 && (
                <p className="text-muted-foreground text-sm">
                  {`Nota del instrumento = suma de los valores ÷ suma de los Valores Máximos (${escala.criterios
                    .reduce((suma, c) => suma + (c.valorMaximo ?? 0), 0)
                    .toLocaleString("es-CO", { maximumFractionDigits: 1 })}).`}
                </p>
              )}

              <SoloEdicion>
                <div>
                  <Button
                    variant="outline"
                    color="primary"
                    type="button"
                    disabled={disabled || cargandoPrecarga || sinEscala}
                    onClick={() => setCriterios([...escala.criterios, nuevoCriterio(escala.tipo, precargaActual)])}
                  >
                    <PlusCircleIcon data-icon="inline-start" />
                    Agregar más
                  </Button>
                </div>
              </SoloEdicion>
            </>
          )
        }}
      </form.Field>
    </div>
  )
}
