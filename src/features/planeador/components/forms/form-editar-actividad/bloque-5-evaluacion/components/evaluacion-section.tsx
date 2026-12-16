import { useEffect, useRef } from "react"
import { useSelector } from "@tanstack/react-form"
import { useRotulos } from "@/features/planeador/components/forms/form-editar-actividad/comun/hooks/use-rotulos-referente"
import { deConArticulo } from "@/features/planeador/components/forms/form-editar-actividad/comun/lib/rotulos-texto"
import {
  mensajePesoDisponible,
  mensajePesoExcedido,
  mensajePesoMayorQueCero,
  mensajePromediar,
  mensajeSumaPuntajes,
} from "@/features/planeador/components/forms/form-editar-actividad/bloque-5-evaluacion/lib/mensajes-peso"
import { MarcoOpciones } from "@/components/marco-opciones"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { cn } from "@/lib/utils"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  useInstrumentoEvaluacionCatalogQuery,
  INSTRUMENTO_EVALUACION_POR_CODIGO,
  instrumentoPermitidoLabel,
} from "@/features/planeador/api/query/use-instrumento-evaluacion-catalog"
import type { UnidadTematica } from "@/features/planeador/api/types/unidad-tematica"
import type { FormActividad } from "@/features/planeador/components/forms/form-editar-actividad/comun/types"
import { useCamposEvaluacionEfectivos } from "@/features/planeador/components/forms/form-editar-actividad/comun/hooks/use-formulario-actividad"
import { precargarPredeterminado } from "@/features/planeador/components/forms/form-editar-actividad/comun/lib/helpers"
import { AvisoCerrable } from "@/features/planeador/components/forms/form-editar-actividad/comun/components/aviso-cerrable"
import { usePredeterminadoQuery } from "@/features/establishment/academic-period/api/query/fetch-select-category"
import { CuestionarioSection } from "@/features/planeador/components/forms/form-editar-actividad/bloque-5-evaluacion/components/cuestionario-section"
import { NOMBRE_INSTRUMENTO_CUESTIONARIO } from "@/features/planeador/lib/cuestionario-validaciones"
import { ListaCotejoSection } from "@/features/planeador/components/forms/form-editar-actividad/bloque-5-evaluacion/components/lista-cotejo-section"
import {
  EscalaValoracionSection,
} from "@/features/planeador/components/forms/form-editar-actividad/bloque-5-evaluacion/components/escala-valoracion-section"
import {
  InstrumentoPersonalizadoSection,
} from "@/features/planeador/components/forms/form-editar-actividad/bloque-5-evaluacion/components/instrumento-personalizado-section"
import { RubricasSection } from "@/features/planeador/components/forms/form-editar-actividad/bloque-5-evaluacion/components/rubricas-section"

const MENSAJE_PUNTAJE_POSITIVO = "Número positivo."

/**
 * Bloque 5 · Estrategias de evaluación (BL5.1 a BL5.9). Una recuperación solo lleva el instrumento
 * (Regla 98): ni «¿Es evaluación sumativa?», ni peso, ni puntaje. Con Promediar no se asigna peso ni
 * puntaje. Los instrumentos que se ofrecen son los que sirve el back según el tipo de evaluación del
 * referente (matriz instrumento × tipo de evaluación); el puntaje es obligatorio en todos (Regla 99).
 */
export function EvaluacionSection({
  form,
  unidades,
  camposEfectivos,
  esFormativa,
  esRecuperacion,
  precargar = false,
  tipoEvaluacion,
  disabled,
  actividadId,
  instrumentoErrorServidor = false,
  onInstrumentoChange,
}: {
  /** `undefined` en el alta (el cuestionario se habilita tras guardar la actividad). */
  actividadId?: number
  /** El backend rechazó el instrumento al guardar: se marca el select hasta que se cambie. */
  instrumentoErrorServidor?: boolean
  onInstrumentoChange?: () => void
  form: FormActividad
  unidades: UnidadTematica[]
  camposEfectivos: ReturnType<typeof useCamposEvaluacionEfectivos>["camposEfectivos"]
  esFormativa: boolean
  /** Una recuperación no pregunta si es sumativa ni lleva peso o puntaje (Regla 98). */
  esRecuperacion: boolean
  /** Alta sin borrador: precarga el instrumento predeterminado de Listas valor. */
  precargar?: boolean
  tipoEvaluacion: ReturnType<typeof useCamposEvaluacionEfectivos>["tipoEvaluacion"]
  disabled: boolean
}) {
  // `disabled` no corrige el valor: se fuerza `esEvaluativa: false` con referente formativo.
  useEffect(() => {
    if (esFormativa) form.setFieldValue("esEvaluativa", false)
  }, [esFormativa, form])

  // El back guarda la recuperación como sumativa aunque no lo pregunte: el valor se fija, no se pide.
  useEffect(() => {
    if (esRecuperacion) form.setFieldValue("esEvaluativa", true)
  }, [esRecuperacion, form])

  // Los instrumentos son los que sirve la configuración; mientras no llega se ofrece el catálogo.
  const { data: instrumentos = [] } = useInstrumentoEvaluacionCatalogQuery()
  // Regla del form: un campo se pinta inválido si se tocó o si ya se intentó guardar.
  const submissionAttempts = useSelector(form.store, (state) => state.submissionAttempts)
  const instrumentosPermitidos = camposEfectivos?.evaluacion.instrumentosPermitidos
  const instrumentosPermitidosLabels = instrumentosPermitidos?.map(instrumentoPermitidoLabel)
  const instrumentosDisponibles =
    camposEfectivos == null
      ? instrumentos
      : instrumentos.filter((instrumento) => instrumentosPermitidosLabels?.includes(instrumento))

  // `instrumento` arranca en "Rúbrica" (sin "Seleccione"): se cambia una sola vez por el predeterminado
  const { data: instrumentoPredeterminado } = usePredeterminadoQuery("INSTRUMENTO_EVALUACION")
  const instrumentoPrecargado = useRef(false)
  const instrumentoDefault = instrumentoPredeterminado
    ? (INSTRUMENTO_EVALUACION_POR_CODIGO[instrumentoPredeterminado.valor] ?? instrumentoPredeterminado.nombre)
    : null
  const instrumentoDefaultPermitido = instrumentoDefault != null && instrumentosDisponibles.includes(instrumentoDefault)
  useEffect(() => {
    if (!precargar || esFormativa || instrumentoPrecargado.current || !instrumentoDefaultPermitido) return
    instrumentoPrecargado.current = true
    if (form.getFieldMeta("instrumento")?.isTouched) return
    if (form.state.values.instrumento !== instrumentoDefault) precargarPredeterminado(form, "instrumento", instrumentoDefault)
  }, [precargar, esFormativa, instrumentoDefault, instrumentoDefaultPermitido, form])

  const rotulos = useRotulos()
  // Peso disponible: lo calcula el back (`null` sin unidad).
  const unidadId = useSelector(form.store, (state) => state.values.unidad.id) || undefined
  const pesoDisponible = camposEfectivos?.ponderacion.pesoDisponible ?? null
  const promedia = unidades.find((u) => u.id === unidadId)?.metodoCalculo === "Promedio simple"

  // Con referente formativo no hay nada que mostrar aquí (lo pinta el registro narrativo).
  // El `return null` va después de los hooks.
  if (esFormativa) return null

  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
        {!esRecuperacion && (
          <form.Field name="esEvaluativa">
            {(field) => (
              <MarcoOpciones id={`${field.name}-marco`} label="¿Es evaluación sumativa?" required>
                <label
                  className={cn(
                    "flex w-fit items-center gap-2",
                    disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer",
                  )}
                >
                  <Switch
                    id={field.name}
                    round
                    size="sm"
                    aria-labelledby={`${field.name}-marco-label`}
                    checked={field.state.value}
                    disabled={disabled}
                    onCheckedChange={(value) => field.handleChange(value)}
                  />
                  <span className={field.state.value ? undefined : "text-muted-foreground"}>
                    {field.state.value ? "Sí" : "No"}
                  </span>
                </label>
              </MarcoOpciones>
            )}
          </form.Field>
        )}

        {/* Peso o puntaje: solo sumativa, no recuperación y según el criterio de cálculo de la unidad. */}
        {!esRecuperacion && (
          <form.Subscribe selector={(state) => state.values.esEvaluativa}>
            {(esEvaluativa) => {
              if (!esEvaluativa) return null
              const ponderacionInfo = camposEfectivos?.ponderacion
              if (promedia) {
                return (
                  <div className="sm:col-span-2 lg:col-span-1">
                    <AvisoCerrable variante="info">{mensajePromediar(rotulos)}</AvisoCerrable>
                  </div>
                )
              }
              if (!ponderacionInfo?.visible) return null
              if (ponderacionInfo.modo === "PUNTAJE") {
                return (
                  <form.Field
                    name="notaMaxima"
                    validators={{
                      onChange: ({ value }) => {
                        if (value == null || Number.isNaN(value)) {
                          return ponderacionInfo.requerido ? { message: "Ingrese el puntaje." } : undefined
                        }
                        return value > 0 ? undefined : { message: MENSAJE_PUNTAJE_POSITIVO }
                      },
                    }}
                  >
                    {(notaMaximaField) => {
                      const isInvalid =
                        (notaMaximaField.state.meta.isTouched || submissionAttempts > 0) &&
                        !notaMaximaField.state.meta.isValid
                      return (
                        <Field variant="outlined" data-invalid={isInvalid}>
                          <FieldLabel htmlFor={notaMaximaField.name}>
                            {`Puntaje ${deConArticulo(rotulos.actividad)}`}{ponderacionInfo.requerido ? " *" : ""}
                          </FieldLabel>
                          <Input placeholder="Agregar"
                            id={notaMaximaField.name}
                            type="number"
                            min={0}
                            value={notaMaximaField.state.value ?? ""}
                            onChange={(e) => {
                              const raw = e.target.value
                              notaMaximaField.handleChange(raw === "" ? undefined : Number(raw))
                            }}
                            onBlur={notaMaximaField.handleBlur}
                            disabled={disabled}
                            aria-invalid={isInvalid}
                          />
                          {isInvalid ? (
                            <FieldError errors={notaMaximaField.state.meta.errors} />
                          ) : (
                            <FieldDescription>
                              {MENSAJE_PUNTAJE_POSITIVO} {mensajeSumaPuntajes(rotulos)}
                            </FieldDescription>
                          )}
                        </Field>
                      )
                    }}
                  </form.Field>
                )
              }
              // `visible` sin `modo` de puntaje: el peso en porcentaje.
              return (
                <form.Field
                  name="ponderacion"
                  validators={{
                    // `NaN` = vacío. 0 no se envía (`PONDERACION` solo viaja si es > 0).
                    onChange: ({ value }) => {
                      if (value == null || Number.isNaN(value) || value === 0) {
                        return ponderacionInfo.requerido ? { message: mensajePesoMayorQueCero(rotulos) } : undefined
                      }
                      if (value < 0) return { message: mensajePesoMayorQueCero(rotulos) }
                      if (pesoDisponible != null && value > pesoDisponible) {
                        return { message: mensajePesoExcedido(rotulos, pesoDisponible) }
                      }
                      return undefined
                    },
                  }}
                >
                  {(ponderacionField) => {
                    const isInvalid =
                      (ponderacionField.state.meta.isTouched || submissionAttempts > 0) &&
                      !ponderacionField.state.meta.isValid
                    return (
                      <Field variant="outlined" data-invalid={isInvalid}>
                        <FieldLabel htmlFor={ponderacionField.name}>
                          {`Peso ${deConArticulo(rotulos.actividad)}`}{ponderacionInfo.requerido ? " *" : ""}
                        </FieldLabel>
                        <div className="relative">
                          <Input placeholder="Agregar"
                            id={ponderacionField.name}
                            type="number"
                            min={0}
                            max={100}
                            className="pr-9"
                            value={Number.isNaN(ponderacionField.state.value) ? "" : (ponderacionField.state.value ?? "")}
                            // Vacío → `NaN` (no 0): así el validador distingue "no lo llenó".
                            onChange={(e) => {
                              const raw = e.target.value
                              ponderacionField.handleChange(raw === "" ? Number.NaN : Number(raw))
                            }}
                            onBlur={ponderacionField.handleBlur}
                            disabled={disabled}
                            aria-invalid={isInvalid}
                          />
                          <span className="text-muted-foreground pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm">
                            %
                          </span>
                        </div>
                        {isInvalid ? (
                          <FieldError errors={ponderacionField.state.meta.errors} />
                        ) : (
                          pesoDisponible != null && (
                            <FieldDescription>
                              {mensajePesoDisponible(rotulos, pesoDisponible)}
                            </FieldDescription>
                          )
                        )}
                      </Field>
                    )
                  }}
                </form.Field>
              )
            }}
          </form.Subscribe>
        )}

        <form.Field name="instrumento">
          {(field) => {
            // Solo se exige si el backend lo pide (`evaluacion.requerido`), la misma regla de
            // `camposObligatoriosFaltantes`.
            const instrumentoInvalido =
              instrumentoErrorServidor ||
              (Boolean(camposEfectivos?.evaluacion.requerido) &&
                !field.state.value &&
                (field.state.meta.isTouched || submissionAttempts > 0))
            return (
              <Field variant="outlined" data-invalid={instrumentoInvalido}>
                <FieldLabel htmlFor={field.name}>
                  Instrumento de evaluación{camposEfectivos?.evaluacion.requerido ? " *" : ""}
                </FieldLabel>
                <Select
                  value={field.state.value}
                  onValueChange={(v) => {
                    if (!v) return
                    onInstrumentoChange?.()
                    field.handleChange(v)
                  }}
                  disabled={disabled}
                >
                  <SelectTrigger id={field.name} aria-invalid={instrumentoInvalido}>
                    <SelectValue placeholder="Seleccione">
                      {(value) => (!value ? "Seleccione" : value === "Otro" ? "Otro (personalizado)" : (value as string))}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {instrumentosDisponibles.map((instrumento) => (
                      <SelectItem key={instrumento} value={instrumento}>
                        {instrumento === "Otro" ? "Otro (personalizado)" : instrumento}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {instrumentoInvalido && (
                  <FieldError
                    errors={[
                      {
                        message:
                          instrumentoErrorServidor && field.state.value
                            ? "Revisa el instrumento de evaluación y su definición."
                            : "Selecciona el instrumento de evaluación.",
                      },
                    ]}
                  />
                )}
              </Field>
            )
          }}
        </form.Field>
      </div>

      <InstrumentoEvaluacionSection
        form={form}
        tipoEvaluacion={tipoEvaluacion}
        camposEfectivos={camposEfectivos}
        disabled={disabled}
        actividadId={actividadId}
      />
    </div>
  )
}

/**
 * El instrumento decide el editor (cotejo, escala o rúbrica por defecto). Cada uno tiene
 * su propio field, así que cambiar de instrumento no pierde lo cargado.
 */
function InstrumentoEvaluacionSection({
  form,
  tipoEvaluacion,
  camposEfectivos,
  disabled,
  actividadId,
}: {
  form: FormActividad
  tipoEvaluacion: string | null
  camposEfectivos: ReturnType<typeof useCamposEvaluacionEfectivos>["camposEfectivos"]
  disabled: boolean
  actividadId: number | undefined
}) {
  return (
    <form.Subscribe selector={(state) => state.values.instrumento}>
      {(instrumento) =>
        // Sin instrumento elegido no hay nada que definir.
        !instrumento ? null : instrumento === "Lista de cotejo" ? (
          <ListaCotejoSection form={form} disabled={disabled} />
        ) : instrumento === NOMBRE_INSTRUMENTO_CUESTIONARIO ? (
          <CuestionarioSection form={form} disabled={disabled} actividadId={actividadId} />
        ) : instrumento === "Escala de valoración" ? (
          <EscalaValoracionSection
            form={form}
            tipoEvaluacion={tipoEvaluacion}
            variantes={
              camposEfectivos?.evaluacion.instrumentosPermitidos.find((item) => item.valor === "ESCALA_VALORACION")
                ?.variantes
            }
            configuracionLista={camposEfectivos != null}
            disabled={disabled}
          />
        ) : instrumento === "Otro" ? (
          <InstrumentoPersonalizadoSection
            form={form}
            tipoEvaluacion={tipoEvaluacion}
            camposOtro={
              camposEfectivos?.evaluacion.instrumentosPermitidos.find((item) => item.valor === "OTRO")?.campos ??
              null
            }
            disabled={disabled}
          />
        ) : (
          <RubricasSection form={form} disabled={disabled} />
        )
      }
    </form.Subscribe>
  )
}
