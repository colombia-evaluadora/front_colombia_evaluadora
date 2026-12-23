import { useMemo } from "react"
import { useSelector } from "@tanstack/react-form"
import { useQuery } from "@tanstack/react-query"
import { MarcoOpciones } from "@/components/marco-opciones"
import { cn } from "@/lib/utils"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { TituloConAyuda } from "@/components/titulo-con-ayuda"
import { selectCategoryQueryOptions } from "@/features/establishment/academic-period/api/query/fetch-select-category"
import { useRotulos } from "@/features/planeador/components/forms/form-editar-actividad/comun/hooks/use-rotulos-referente"
import {
  concordancia,
  conArticulo,
  conIndefinido,
  enMinuscula,
  plural,
} from "@/features/planeador/components/forms/form-editar-actividad/comun/lib/rotulos-texto"
import { useRecuperacionConfigQuery } from "@/features/planeador/api/query/use-configuracion-actividad-query"
import { ActividadOriginalSelect } from "@/features/planeador/components/forms/form-editar-actividad/bloque-0-recuperacion/components/actividad-original-select"
import type { FormActividad } from "@/features/planeador/components/forms/form-editar-actividad/comun/types"
import {
  useErrorRecuperacion,
  useCamposEvaluacionEfectivos,
} from "@/features/planeador/components/forms/form-editar-actividad/comun/hooks/use-formulario-actividad"

/**
 * La Nivelación de área pendiente la crea el sistema desde Cobertura educativa: no se ofrece al docente
 * (Anexo A de Administración del Sistema, Sección 5 Bloque 0).
 */
const DESTINO_NO_OFRECIDO = "AREA_PENDIENTE"

/** `40` → `40,0%`, el formato del prototipo. */
function formatoPorcentaje(valor: number): string {
  return `${valor.toFixed(1).replace(".", ",")}%`
}

/**
 * Bloque 0 · Tipo de actividad (recuperación).
 *
 * «¿Es recuperación?» y «Modalidad de recuperación» (`DESTINO_RECUPERACION`, que llega por endpoint):
 * - **Refuerzo:** actividad sumativa original y % de recuperación en solo lectura (FRM.2).
 * - **Nivelación de período:** período a nivelar (`periodosNivelables`) y % de recuperación (FRM.3).
 * - **Habilitación/Nivelación de nota final:** solo el % de recuperación (FRM.4).
 *
 * Los estudiantes de cada modalidad se eligen en el Bloque 1; ninguno sale preseleccionado salvo en el
 * Refuerzo (Reglas 65 y 88). El Modo de cálculo y el % salen de los Criterios de evaluación (Regla 33).
 */
export function RecuperacionSection({
  form,
  disabled,
  recuperacionFijada = false,
  camposEfectivos,
  actividadId,
}: {
  form: FormActividad
  disabled: boolean
  recuperacionFijada?: boolean
  camposEfectivos: ReturnType<typeof useCamposEvaluacionEfectivos>["camposEfectivos"]
  actividadId: number
}) {
  const esEvaluativa = useSelector(form.store, (state) => state.values.esEvaluativa)
  const esRecuperacion = useSelector(form.store, (state) => state.values.esRecuperacion)
  const destino = useSelector(form.store, (state) => state.values.recuperacionDestino)
  const periodoId = useSelector(form.store, (state) => state.values.recuperacionPeriodoNivelarId)
  const actividadOriginalId = useSelector(form.store, (state) => state.values.recuperacionActividadId)
  const grupoId = useSelector(form.store, (state) => state.values.grupoId)
  const asignaturaId = useSelector(form.store, (state) => state.values.asignaturaId)

  const rotulos = useRotulos()
  const errorDestino = useErrorRecuperacion(form, "recuperacionDestino")
  const errorActividad = useErrorRecuperacion(form, "recuperacionActividadId")
  const errorPeriodo = useErrorRecuperacion(form, "recuperacionPeriodoNivelarId")

  // Mismos parámetros que el Bloque 1: la respuesta se comparte desde la caché.
  const pideConfig = esRecuperacion && destino !== "" && grupoId != null && asignaturaId != null
  const { data: config, isPending: isPendingConfig } = useRecuperacionConfigQuery(
    {
      grupoId,
      asignaturaId,
      periodoNivelarId: destino === "PERIODO" ? periodoId : undefined,
      actividadRecuperarId: destino === "ACTIVIDAD" ? actividadOriginalId : undefined,
    },
    pideConfig,
  )

  // La lista llega por endpoint (la del contexto, con el grupo y la asignatura, ya excluye la Nivelación de área
  // pendiente); antes de elegirlos se usa la categoría completa, filtrando la que no se ofrece.
  const { data: destinosCategoria = [] } = useQuery({
    ...selectCategoryQueryOptions("DESTINO_RECUPERACION"),
    select: (filas) =>
      filas
        .filter((f) => f.valor !== DESTINO_NO_OFRECIDO)
        .map((f) => ({ valor: f.valor, nombre: f.nombre })),
  })
  const destinoOpciones = useMemo(() => {
    const delContexto = camposEfectivos?.recuperacion?.catalogos?.destino ?? []
    return delContexto.length > 0 ? delContexto : destinosCategoria
  }, [camposEfectivos, destinosCategoria])

  // Los períodos salen de la consulta sin período elegido: al elegir uno, la consulta cambia y la lista no puede vaciarse.
  const { data: configBase } = useRecuperacionConfigQuery(
    { grupoId, asignaturaId },
    pideConfig && destino === "PERIODO",
  )
  const periodos = configBase?.periodosNivelables ?? config?.periodosNivelables ?? []
  const porcentaje = config?.modoCalculo?.porcentajeRecuperacion ?? null
  const bloqueado = disabled || recuperacionFijada

  /** Cambiar la modalidad o el período invalida los estudiantes: ninguno sale preseleccionado. */
  function reiniciarEstudiantes() {
    form.setFieldValue("matriculasIds", [])
    form.setFieldValue("asignarTodoElGrupo", false)
  }

  return (
    <div className="grid gap-x-4 gap-y-5 sm:grid-cols-[minmax(20rem,27rem)_minmax(0,1.4fr)_minmax(0,1.4fr)_minmax(0,1fr)]">
      <form.Field name="esRecuperacion">
        {(field) => (
          <MarcoOpciones
            id={`${field.name}-marco`}
            label={
              <TituloConAyuda
                titulo={`¿Es ${enMinuscula(rotulos.actividad)} de recuperación?`}
                ayuda={`Una recuperación es ${conIndefinido(rotulos.actividad)} de tipo sumativo que repite o nivela una nota. No lleva peso propio.`}
              >
                {`¿Es ${enMinuscula(rotulos.actividad)} de recuperación?`}
                <span data-required-mark="">*</span>
              </TituloConAyuda>
            }
            descripcion={
              recuperacionFijada
                ? "No se puede cambiar en una recuperación ya creada."
                : !esEvaluativa
                  ? camposEfectivos?.recuperacion?.motivo
                  : undefined
            }
          >
            <label
              className={cn(
                "flex w-fit items-center gap-2",
                bloqueado || !esEvaluativa ? "cursor-not-allowed opacity-60" : "cursor-pointer",
              )}
            >
              <Switch
                id={field.name}
                round
                size="sm"
                aria-labelledby={`${field.name}-marco-label`}
                checked={field.state.value}
                disabled={bloqueado || !esEvaluativa}
                onCheckedChange={(es) => {
                  field.handleChange(es)
                  form.setFieldValue("recuperacionDestino", "")
                  form.setFieldValue("recuperacionActividadId", undefined)
                  form.setFieldValue("recuperacionPeriodoNivelarId", undefined)
                  form.setFieldValue("matriculasIds", [])
                  // Recuperación: nadie preseleccionado; actividad normal: todo el grupo por defecto.
                  form.setFieldValue("asignarTodoElGrupo", !es)
                }}
              />
              <span className={field.state.value ? undefined : "text-muted-foreground"}>
                {field.state.value ? "Sí" : "No"}
              </span>
            </label>
          </MarcoOpciones>
        )}
      </form.Field>

      {esRecuperacion && (
        <form.Field name="recuperacionDestino">
          {(field) => (
            <Field variant="outlined" data-invalid={!!errorDestino}>
              <FieldLabel htmlFor={field.name}>Modalidad de recuperación *</FieldLabel>
              <Select
                value={field.state.value || "__none__"}
                onValueChange={(v) => {
                  field.handleChange(!v || v === "__none__" ? "" : v)
                  // Cada modalidad trae lo suyo: la original del Refuerzo o el período de la Nivelación.
                  form.setFieldValue("recuperacionActividadId", undefined)
                  form.setFieldValue("recuperacionPeriodoNivelarId", undefined)
                  reiniciarEstudiantes()
                }}
                disabled={bloqueado}
              >
                <SelectTrigger id={field.name} aria-invalid={!!errorDestino}>
                  <SelectValue placeholder="Seleccione">
                    {(v) =>
                      v === "__none__" ? "Seleccione" : (destinoOpciones.find((o) => o.valor === v)?.nombre ?? "Seleccione")
                    }
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">Seleccione</SelectItem>
                  {destinoOpciones.map((opcion) => (
                    <SelectItem key={opcion.valor} value={opcion.valor}>
                      {opcion.nombre}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errorDestino && <FieldError errors={[{ message: errorDestino }]} />}
            </Field>
          )}
        </form.Field>
      )}

      {esRecuperacion && destino === "ACTIVIDAD" && (
        <form.Field name="recuperacionActividadId">
          {(field) => (
            <Field variant="outlined" data-invalid={!!errorActividad}>
              <FieldLabel htmlFor={field.name}>{`${rotulos.actividad} sumativ${concordancia(rotulos.actividad)} original *`}</FieldLabel>
              <ActividadOriginalSelect
                id={field.name}
                invalid={!!errorActividad}
                value={field.state.value}
                onChange={(v) => {
                  field.handleChange(v)
                  reiniciarEstudiantes()
                }}
                excludeActividadId={actividadId}
                disabled={bloqueado}
              />
              <FieldDescription>{`Solo ${plural(rotulos.actividad)} de tipo sumativo con resultado registrado; nunca otro Refuerzo.`}</FieldDescription>
              {errorActividad && <FieldError errors={[{ message: errorActividad }]} />}
            </Field>
          )}
        </form.Field>
      )}

      {esRecuperacion && destino === "PERIODO" && (
        <form.Field name="recuperacionPeriodoNivelarId">
          {(field) => (
            <Field variant="outlined" data-invalid={!!errorPeriodo}>
              <FieldLabel htmlFor={field.name} className="whitespace-nowrap">Período de Evaluación a nivelar *</FieldLabel>
              <Select
                value={field.state.value != null ? String(field.state.value) : "__none__"}
                onValueChange={(v) => {
                  field.handleChange(!v || v === "__none__" ? undefined : Number(v))
                  reiniciarEstudiantes()
                }}
                disabled={bloqueado || !pideConfig}
              >
                <SelectTrigger id={field.name} aria-invalid={!!errorPeriodo}>
                  <SelectValue
                    placeholder={pideConfig ? "Seleccione" : `Elija el grupo y ${conArticulo(rotulos.area)}`}
                  >
                    {(v) =>
                      v === "__none__"
                        ? "Seleccione"
                        : (periodos.find((p) => String(p.pk) === v)?.nombre ?? "Seleccione")
                    }
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">Seleccione</SelectItem>
                  {periodos.map((p) => (
                    <SelectItem key={p.pk} value={String(p.pk)}>
                      {p.nombre}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldDescription>
                Períodos Calificados con definitivas o con estudiantes Pendientes por nivelación.
              </FieldDescription>
              {errorPeriodo && <FieldError errors={[{ message: errorPeriodo }]} />}
            </Field>
          )}
        </form.Field>
      )}

      {esRecuperacion && destino !== "" && pideConfig && isPendingConfig && (
        <div className="flex flex-col gap-2" aria-busy="true">
          <Skeleton className="h-3 w-28 rounded-xs" />
          <Skeleton className="h-10 w-full rounded-md" />
        </div>
      )}
      {esRecuperacion && destino !== "" && (
        <Field variant="outlined">
          <FieldLabel htmlFor="recuperacion-porcentaje">% de recuperación</FieldLabel>
          <Input placeholder="Agregar" id="recuperacion-porcentaje" value={porcentaje != null ? formatoPorcentaje(porcentaje) : "—"} readOnly disabled />
          <FieldDescription>De los criterios de evaluación; solo lectura.</FieldDescription>
        </Field>
      )}
    </div>
  )
}
