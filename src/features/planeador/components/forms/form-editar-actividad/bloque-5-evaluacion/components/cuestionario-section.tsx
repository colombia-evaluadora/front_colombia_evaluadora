import { useMemo, useState } from "react"
import { useSelector } from "@tanstack/react-form"

import { DatePicker } from "@/components/date-picker"
import { useNotify } from "@/components/notice/notice-context"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { CharacterCounter } from "@/components/ui/character-counter"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { CheckIcon, ClipboardIcon, EyeIcon, InfoIcon, PersonRemoveIcon } from "@/components/ui/icons"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toSelectItemsMap, type SelectOption } from "@/lib/catalog-options"
import { formatDateTimeValue, parseDateTimeValue } from "@/lib/date-time-value"
import { parseDateValue } from "@/lib/date-value"
import { toDigitsOnly } from "@/lib/text-input"
import {
  useHabilitarCuestionarioMutation,
  useRetirarCuestionarioMutation,
} from "@/features/planeador/api/mutations/use-cuestionario-mutaciones"
import { useCuestionarioQuery } from "@/features/planeador/api/query/use-cuestionario-query"
import { useProgramacionActividadQuery } from "@/features/planeador/api/query/use-programacion-actividad-query"
import { useActividadMatriculasGrupoQuery } from "@/features/planeador/api/query/use-actividad-matriculas-grupo-query"
import type { CuestionarioBorrador } from "@/features/planeador/api/types/cuestionario"
import { avisarCuestionario } from "@/features/planeador/lib/aviso-cuestionario"
import { TEXTAREA_OUTLINED } from "@/features/planeador/components/forms/form-editar-actividad/comun/lib/constants"
import { Textarea } from "@/features/planeador/components/forms/textarea-planeador"
import type { FormActividad } from "@/features/planeador/components/forms/form-editar-actividad/comun/types"
import {
  CuestionarioPreguntas,
} from "@/features/planeador/components/forms/form-editar-actividad/bloque-5-evaluacion/components/cuestionario-preguntas"
import {
  DialogHabilitarCuestionario,
  type ComprobacionHabilitar,
} from "@/features/planeador/components/forms/form-editar-actividad/bloque-5-evaluacion/components/dialog-habilitar-cuestionario"
import { DialogRetirarCuestionario } from "@/features/planeador/components/forms/form-editar-actividad/bloque-5-evaluacion/components/dialog-retirar-cuestionario"
import { DialogVistaPreviaCuestionario } from "@/features/planeador/components/forms/form-editar-actividad/bloque-5-evaluacion/components/dialog-vista-previa-cuestionario"
import { useCuestionarioCatalogos } from "@/features/planeador/hooks/use-cuestionario-catalogos"
import { useCuestionarioPermiso } from "@/features/planeador/hooks/use-cuestionario-permiso"
import {
  borradorDesdeConfig,
  borradorVacio,
  DURACION_MAX,
  faltantesCuestionario,
  formatoFechaHora,
  formatoFechaHoraCorto,
  huellaBorrador,
  INSTRUCCIONES_MAX,
  INTENTOS_MAX,
  MENSAJE_CUESTIONARIO_CON_INTENTOS,
  MENSAJE_CUESTIONARIO_PRIMER_INTENTO,
  PREGUNTAS_MAX,
  preguntaValida,
  textoIntentosIniciados,
  TITULO_MAX,
  totalPuntaje,
  validarConfiguracion,
  validarPregunta,
  type CampoConfiguracion,
} from "@/features/planeador/lib/cuestionario-validaciones"
import { formatoPuntaje } from "@/features/planeador/lib/instrumento-faltantes"

const ESPACIO_INTERNO = "INTERNO"
const FORMATO_FECHA_HORA = "dd/MM/yyyy HH:mm"

type Dialogo = "vista-previa" | "habilitar" | "retirar"

const aOpciones = (lista: { valor: string; nombre: string }[]): SelectOption<string>[] =>
  lista.map((o) => ({ value: o.valor, label: o.nombre }))

function SelectLista({
  id,
  etiqueta,
  opciones,
  valor,
  disabled,
  onChange,
}: {
  id: string
  etiqueta: string
  opciones: SelectOption<string>[]
  valor: string
  disabled: boolean
  onChange: (valor: string) => void
}) {
  return (
    <Field variant="outlined">
      <FieldLabel htmlFor={id}>{etiqueta} *</FieldLabel>
      <Select
        items={toSelectItemsMap(opciones)}
        value={valor || null}
        onValueChange={(nuevo) => nuevo && onChange(nuevo)}
        disabled={disabled}
      >
        <SelectTrigger id={id}>
          <SelectValue placeholder="Seleccione" />
        </SelectTrigger>
        <SelectContent>
          {opciones.map((opcion) => (
            <SelectItem key={opcion.value} value={opcion.value}>
              {opcion.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  )
}

/**
 * Cuestionario en línea (A.2.CUE.1): configuración, constructor de preguntas, vista previa, habilitar y retirar.
 * La definición vive en el campo `cuestionario` del form y se guarda con su propio PUT tras el de la actividad.
 * Habilitar y retirar actúan sobre lo ya guardado: con cambios sin guardar quedan deshabilitados.
 */
export function CuestionarioSection({
  form,
  disabled,
  actividadId,
}: {
  form: FormActividad
  disabled: boolean
  /** `undefined` en el alta: el cuestionario aún no existe en el back. */
  actividadId: number | undefined
}) {
  const { notify } = useNotify()
  const permiso = useCuestionarioPermiso()
  const { data: cuestionario } = useCuestionarioQuery(actividadId)
  const { tipos, ordenes, retroalimentaciones, predeterminados } = useCuestionarioCatalogos()
  const habilitar = useHabilitarCuestionarioMutation()
  const retirar = useRetirarCuestionarioMutation()
  const [dialogo, setDialogo] = useState<Dialogo | null>(null)
  const [tocados, setTocados] = useState<Partial<Record<CampoConfiguracion, boolean>>>({})

  const submissionAttempts = useSelector(form.store, (state) => state.submissionAttempts)
  const nombreActividad = useSelector(form.store, (state) => state.values.nombre)
  const fechaInicio = useSelector(form.store, (state) => state.values.fechaInicio)
  const fechaCierre = useSelector(form.store, (state) => state.values.fechaCierre)
  const grupoId = useSelector(form.store, (state) => state.values.grupoId)
  const asignaturaId = useSelector(form.store, (state) => state.values.asignaturaId)
  const unidadId = useSelector(form.store, (state) => state.values.unidad.id)
  const espacioInteraccionId = useSelector(form.store, (state) => state.values.espacioInteraccionId)
  const asignarTodoElGrupo = useSelector(form.store, (state) => state.values.asignarTodoElGrupo)
  const matriculasIds = useSelector(form.store, (state) => state.values.matriculasIds)
  const { data: programacion } = useProgramacionActividadQuery(grupoId ?? undefined, asignaturaId ?? undefined, unidadId)
  const { data: matriculas = [] } = useActividadMatriculasGrupoQuery(grupoId ?? undefined)

  const config = cuestionario?.config ?? null
  const guardado = useMemo(() => (config ? borradorDesdeConfig(config) : undefined), [config])
  const habilitado = config?.estado === "HABILITADO"
  const tieneIntentos = config?.tieneIntentos === true
  const tiposOpciones = useMemo(() => aOpciones(tipos), [tipos])
  const ordenOpciones = useMemo(() => aOpciones(ordenes), [ordenes])
  const retroOpciones = useMemo(() => aOpciones(retroalimentaciones), [retroalimentaciones])

  const puedeConfigurar = actividadId == null ? permiso.puedeCrear : permiso.puedeEditar && cuestionario?.puedeGuardar !== false
  const bloqueado = disabled || !puedeConfigurar || tieneIntentos

  const estudiantes = asignarTodoElGrupo ? matriculas.length : matriculasIds.length
  const espacio = programacion?.listas.espaciosInteraccion.find((e) => e.id === espacioInteraccionId)
  const espacioInterno = espacio?.valor === ESPACIO_INTERNO

  const comprobaciones = useMemo<ComprobacionHabilitar[]>(() => {
    const preguntas = guardado?.preguntas ?? []
    const total = totalPuntaje(preguntas)
    const configuracionCompleta = guardado != null && Object.keys(validarConfiguracion(guardado)).length === 0
    const preguntasValidas = preguntas.length > 0 && preguntas.every((p) => preguntaValida(validarPregunta(p)))
    return [
      { id: "configuracion", texto: "Configuración completa", ok: configuracionCompleta },
      {
        id: "preguntas",
        texto: `${preguntas.length} ${preguntas.length === 1 ? "pregunta" : "preguntas"} · total ${formatoPuntaje(total)}`,
        ok: preguntasValidas && total > 0,
      },
      { id: "estudiantes", texto: `${estudiantes} ${estudiantes === 1 ? "estudiante" : "estudiantes"}`, ok: estudiantes > 0 },
      { id: "espacio", texto: "Espacio interno disponible", ok: espacioInterno },
    ]
  }, [guardado, estudiantes, espacioInterno])

  const cerrarDialogo = () => {
    habilitar.reset()
    retirar.reset()
    setDialogo(null)
  }

  async function confirmarHabilitar() {
    if (actividadId == null) return
    try {
      await habilitar.mutateAsync(actividadId)
      cerrarDialogo()
      avisarCuestionario(notify, "Cuestionario habilitado: los estudiantes podrán responder desde la apertura.")
    } catch {
      // El motivo del backend queda visible en el diálogo (`habilitar.error`).
    }
  }

  async function confirmarRetirar() {
    if (actividadId == null) return
    try {
      await retirar.mutateAsync(actividadId)
      cerrarDialogo()
      avisarCuestionario(notify, "Disponibilidad retirada. Puede corregir el cuestionario y volver a habilitarlo.")
    } catch {
      // El motivo del backend queda visible en el diálogo (`retirar.error`).
    }
  }

  return (
    <form.Field
      name="cuestionario"
      validators={{
        onChange: ({ value }) =>
          faltantesCuestionario(value).length > 0 ? { message: "Complete la configuración y las preguntas." } : undefined,
      }}
    >
      {(field) => {
        const borrador = field.state.value ?? borradorVacio(predeterminados)
        const cambiar = (parche: Partial<CuestionarioBorrador>) => field.handleChange({ ...borrador, ...parche })
        const tocar = (campo: CampoConfiguracion) => setTocados((t) => ({ ...t, [campo]: true }))
        const errores = validarConfiguracion(borrador)
        const mensajeDe = (campo: CampoConfiguracion) =>
          tocados[campo] || submissionAttempts > 0 ? errores[campo] : undefined
        const sinGuardar = guardado != null && huellaBorrador(borrador) !== huellaBorrador(guardado)
        const errorPreguntas =
          submissionAttempts > 0
            ? borrador.preguntas.length === 0
              ? "Agregue al menos una pregunta."
              : borrador.preguntas.length > PREGUNTAS_MAX
                ? `El cuestionario admite hasta ${PREGUNTAS_MAX} preguntas.`
                : borrador.preguntas.some((p) => !preguntaValida(validarPregunta(p)))
                  ? "Hay preguntas incompletas: edítelas para corregirlas."
                  : undefined
            : undefined

        const puedeHabilitar =
          config?.estado === "BORRADOR" && cuestionario?.puedeHabilitar === true && permiso.puedeEditar && !disabled && !sinGuardar
        const puedeRetirar =
          habilitado && cuestionario?.puedeRetirar === true && permiso.puedeEditar && !disabled && !tieneIntentos && !sinGuardar
        const apertura = guardado?.apertura ?? ""

        const campoNumero = (
          campo: "duracionMin" | "intentosPermitidos",
          etiqueta: string,
          maxLength: number,
          sufijo?: string,
        ) => (
          <Field variant="outlined" data-invalid={!!mensajeDe(campo)}>
            <FieldLabel htmlFor={`cuestionario-${campo}`}>{etiqueta} *</FieldLabel>
            <div className="relative">
              <Input placeholder="Agregar"
                id={`cuestionario-${campo}`}
                inputMode="numeric"
                maxLength={maxLength}
                className={sufijo ? "pr-12" : undefined}
                value={borrador[campo] ?? ""}
                disabled={bloqueado}
                onChange={(e) => {
                  const digitos = toDigitsOnly(e.target.value, maxLength)
                  cambiar({ [campo]: digitos === "" ? undefined : Number(digitos) })
                }}
                onBlur={() => tocar(campo)}
                aria-invalid={!!mensajeDe(campo)}
              />
              {sufijo && (
                <span className="text-muted-foreground pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm">
                  {sufijo}
                </span>
              )}
            </div>
            {mensajeDe(campo) && <FieldError errors={[{ message: mensajeDe(campo) }]} />}
          </Field>
        )

        return (
          <div className="flex flex-col gap-5">
            {config && (
              <div className="flex flex-col gap-3 rounded-md border p-3">
                <div className="flex flex-wrap items-center gap-3">
                  <ClipboardIcon className="size-5" />
                  <strong className="text-sm font-semibold">
                    {habilitado ? "Cuestionario habilitado" : "Cuestionario en borrador"}
                  </strong>
                  {habilitado && (
                    <Badge variant="soft" color="success">
                      Disponible desde {formatoFechaHoraCorto(config.apertura)}
                    </Badge>
                  )}
                  <Badge variant="soft" color={tieneIntentos ? "warning" : "neutral"}>
                    {textoIntentosIniciados(config?.intentosIniciados ?? 0)}
                  </Badge>
                  <div className="ml-auto flex flex-wrap gap-2">
                    <Button variant="outline" color="neutral" size="sm" type="button" onClick={() => setDialogo("vista-previa")}>
                      <EyeIcon data-icon="inline-start" />
                      Vista previa
                    </Button>
                    <Button
                      variant="outline"
                      color="neutral"
                      size="sm"
                      type="button"
                      disabled={!puedeRetirar}
                      onClick={() => setDialogo("retirar")}
                    >
                      <PersonRemoveIcon data-icon="inline-start" />
                      Retirar disponibilidad
                    </Button>
                  </div>
                </div>
                <Alert variant="info">
                  <InfoIcon />
                  <AlertDescription>
                    {tieneIntentos ? MENSAJE_CUESTIONARIO_CON_INTENTOS : MENSAJE_CUESTIONARIO_PRIMER_INTENTO}
                  </AlertDescription>
                </Alert>
              </div>
            )}

            <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2 lg:grid-cols-12">
              <div className="sm:col-span-2 lg:col-span-6">
                <Field variant="outlined" data-invalid={!!mensajeDe("titulo")}>
                  <FieldLabel htmlFor="cuestionario-titulo">Título *</FieldLabel>
                  <Input placeholder="Agregar"
                    id="cuestionario-titulo"
                    maxLength={TITULO_MAX}
                    value={borrador.titulo}
                    disabled={bloqueado}
                    onChange={(e) => cambiar({ titulo: e.target.value })}
                    onBlur={() => tocar("titulo")}
                    aria-invalid={!!mensajeDe("titulo")}
                  />
                  {mensajeDe("titulo") && <FieldError errors={[{ message: mensajeDe("titulo") }]} />}
                </Field>
              </div>
              <div className="lg:col-span-3">{campoNumero("intentosPermitidos", "Intentos permitidos", String(INTENTOS_MAX).length)}</div>
              <div className="lg:col-span-3">{campoNumero("duracionMin", "Duración por intento", String(DURACION_MAX).length, "min")}</div>

              <div className="lg:col-span-3">
                <Field variant="outlined" data-invalid={!!mensajeDe("apertura")}>
                  <FieldLabel htmlFor="cuestionario-apertura">Apertura *</FieldLabel>
                  <DatePicker
                    mode="datetime"
                    id="cuestionario-apertura"
                    dateFormat={FORMATO_FECHA_HORA}
                    value={parseDateTimeValue(borrador.apertura)}
                    onChange={(fecha) => {
                      cambiar({ apertura: formatDateTimeValue(fecha) })
                      tocar("apertura")
                    }}
                    minDate={parseDateValue(fechaInicio)}
                    maxDate={parseDateValue(fechaCierre)}
                    disabled={bloqueado}
                    aria-invalid={!!mensajeDe("apertura")}
                  />
                  {mensajeDe("apertura") && <FieldError errors={[{ message: mensajeDe("apertura") }]} />}
                </Field>
              </div>
              <div className="lg:col-span-3">
                <Field variant="outlined" data-invalid={!!mensajeDe("cierre")}>
                  <FieldLabel htmlFor="cuestionario-cierre">Cierre *</FieldLabel>
                  <DatePicker
                    mode="datetime"
                    id="cuestionario-cierre"
                    dateFormat={FORMATO_FECHA_HORA}
                    value={parseDateTimeValue(borrador.cierre)}
                    onChange={(fecha) => {
                      cambiar({ cierre: formatDateTimeValue(fecha) })
                      tocar("cierre")
                    }}
                    minDate={parseDateValue(borrador.apertura) ?? parseDateValue(fechaInicio)}
                    maxDate={parseDateValue(fechaCierre)}
                    disabled={bloqueado}
                    aria-invalid={!!mensajeDe("cierre")}
                  />
                  {mensajeDe("cierre") ? (
                    <FieldError errors={[{ message: mensajeDe("cierre") }]} />
                  ) : (
                    <FieldDescription>Dentro de las fechas de la actividad.</FieldDescription>
                  )}
                </Field>
              </div>
              <div className="lg:col-span-3">
                <SelectLista
                  id="cuestionario-orden"
                  etiqueta={tieneIntentos ? "Orden de preguntas y opciones" : "Orden de preguntas"}
                  opciones={ordenOpciones}
                  valor={borrador.orden || predeterminados.orden || ""}
                  disabled={bloqueado}
                  onChange={(orden) => cambiar({ orden })}
                />
              </div>
              <div className="lg:col-span-3">
                <SelectLista
                  id="cuestionario-retroalimentacion"
                  etiqueta="Retroalimentación al publicar"
                  opciones={retroOpciones}
                  valor={borrador.retroalimentacion || predeterminados.retroalimentacion || ""}
                  disabled={bloqueado}
                  onChange={(retroalimentacion) => cambiar({ retroalimentacion })}
                />
              </div>

              <div className="sm:col-span-2 lg:col-span-12">
                <Field variant="outlined" data-invalid={!!mensajeDe("instrucciones")}>
                  <FieldLabel htmlFor="cuestionario-instrucciones">Instrucciones *</FieldLabel>
                  <Textarea placeholder="Agregar"
                    id="cuestionario-instrucciones"
                    className={TEXTAREA_OUTLINED}
                    rows={3}
                    maxLength={INSTRUCCIONES_MAX}
                    value={borrador.instrucciones}
                    disabled={bloqueado}
                    onChange={(e) => cambiar({ instrucciones: e.target.value })}
                    onBlur={() => tocar("instrucciones")}
                    aria-invalid={!!mensajeDe("instrucciones")}
                  />
                  {mensajeDe("instrucciones") && <FieldError errors={[{ message: mensajeDe("instrucciones") }]} />}
                  <CharacterCounter value={borrador.instrucciones} max={INSTRUCCIONES_MAX} />
                </Field>
              </div>
            </div>

            <CuestionarioPreguntas
              preguntas={borrador.preguntas}
              tipos={tiposOpciones}
              bloqueado={bloqueado}
              error={errorPreguntas}
              onChange={(preguntas) => cambiar({ preguntas })}
            />

            <div className="flex flex-wrap items-center justify-end gap-3">
              {!config && (
                <Button variant="outline" color="neutral" type="button" onClick={() => setDialogo("vista-previa")}>
                  <EyeIcon data-icon="inline-start" />
                  Vista previa
                </Button>
              )}
              {!puedeHabilitar && !habilitado && (
                <p className="text-muted-foreground text-xs">
                  {config == null
                    ? "Guarde la actividad para poder habilitar el cuestionario."
                    : sinGuardar
                      ? "Guarde los cambios para poder habilitar el cuestionario."
                      : null}
                </p>
              )}
              <Button color="primary" type="button" disabled={!puedeHabilitar} onClick={() => setDialogo("habilitar")}>
                <CheckIcon data-icon="inline-start" />
                Habilitar cuestionario
              </Button>
            </div>

            {dialogo === "vista-previa" && <DialogVistaPreviaCuestionario borrador={borrador} onCerrar={cerrarDialogo} />}
            {dialogo === "habilitar" && (
              <DialogHabilitarCuestionario
                comprobaciones={comprobaciones}
                dia={formatoFechaHoraCorto(apertura).split(" ")[0] ?? ""}
                hora={formatoFechaHora(apertura).split(" ")[1] ?? ""}
                pendiente={habilitar.isPending}
                error={habilitar.error}
                onConfirmar={confirmarHabilitar}
                onCerrar={cerrarDialogo}
              />
            )}
            {dialogo === "retirar" && (
              <DialogRetirarCuestionario
                actividad={nombreActividad || borrador.titulo}
                pendiente={retirar.isPending}
                error={retirar.error}
                onConfirmar={confirmarRetirar}
                onCerrar={cerrarDialogo}
              />
            )}
          </div>
        )
      }}
    </form.Field>
  )
}
