import { useMemo, useState } from "react"

import { ChipsSeleccion } from "@/components/chips-seleccion"
import { DatePicker } from "@/components/date-picker"
import { CharacterCounter } from "@/components/ui/character-counter"
import {
  ComboboxField,
  ComboboxFieldContent,
  ComboboxFieldItem,
  ComboboxFieldTrigger,
  ComboboxFieldValue,
} from "@/components/ui/combobox"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import type { SelectOption } from "@/lib/catalog-options"
import { formatDateTimeValue, parseDateTimeValue } from "@/lib/date-time-value"
import { parseDateValue } from "@/lib/date-value"
import { toDigitsOnly } from "@/lib/text-input"
import { useAdaptacionCuestionarioCatalogQuery } from "@/features/planeador/api/query/catalogos-lista-valor"
import type { AdaptacionCuestionarioBorrador } from "@/features/planeador/api/types/cuestionario"
import { TEXTAREA_OUTLINED } from "@/features/planeador/components/forms/form-editar-actividad/comun/lib/constants"
import { Textarea } from "@/features/planeador/components/forms/textarea-planeador"
import { CuestionarioPreguntas } from "@/features/planeador/components/forms/form-editar-actividad/bloque-5-evaluacion/components/cuestionario-preguntas"
import { useCuestionarioCatalogos } from "@/features/planeador/hooks/use-cuestionario-catalogos"
import {
  ADAPTACION_CUESTIONARIO,
  duracionEstudianteTexto,
  validarAdaptacionCuestionario,
  type CampoAdaptacionCuestionario,
  type VentanaActividad,
} from "@/features/planeador/lib/adaptacion-cuestionario"
import { DURACION_MAX, INSTRUCCIONES_MAX } from "@/features/planeador/lib/cuestionario-validaciones"

const FORMATO_FECHA_HORA = "dd/MM/yyyy HH:mm"

interface CamposAdaptacionCuestionarioProps {
  indice: number
  borrador: AdaptacionCuestionarioBorrador
  disabled: boolean
  /** Duración por intento del cuestionario general, para la duración calculada. */
  duracionBase: number | null | undefined
  /** Total del cuestionario general, para «general 12,0» de la versión alternativa. */
  totalGeneral: number
  /** Puntaje de cada pregunta del cuestionario general, en orden. */
  puntajesGenerales: (number | undefined)[]
  ventana: VentanaActividad
  /** Intento de guardar el formulario: muestra los errores aunque el campo no se haya tocado. */
  intentoGuardar: boolean
  onChange: (borrador: AdaptacionCuestionarioBorrador) => void
}

/**
 * Adaptación del cuestionario en línea (A.2.CUE.5 y 5a): sustituye a «¿Instrumento modificado?» en el Bloque 6.
 * Cada tipo elegido muestra solo sus campos, porque el back rechaza los de un tipo no elegido.
 */
export function CamposAdaptacionCuestionario({
  indice,
  borrador,
  disabled,
  duracionBase,
  totalGeneral,
  puntajesGenerales,
  ventana,
  intentoGuardar,
  onChange,
}: CamposAdaptacionCuestionarioProps) {
  const { data: catalogo = [] } = useAdaptacionCuestionarioCatalogQuery()
  const { tipos: tiposPregunta } = useCuestionarioCatalogos()
  const [tocados, setTocados] = useState<Partial<Record<CampoAdaptacionCuestionario, boolean>>>({})

  const nombres = useMemo(() => new Map(catalogo.map((o) => [o.valor, o.nombre])), [catalogo])
  const tiposPreguntaOpciones = useMemo<SelectOption<string>[]>(
    () => tiposPregunta.map((o) => ({ value: o.valor, label: o.nombre })),
    [tiposPregunta],
  )
  const errores = useMemo(() => validarAdaptacionCuestionario(borrador, ventana), [borrador, ventana])

  const cambiar = (parche: Partial<AdaptacionCuestionarioBorrador>) => onChange({ ...borrador, ...parche })
  const tocar = (campo: CampoAdaptacionCuestionario) => setTocados((t) => ({ ...t, [campo]: true }))
  const mensajeDe = (campo: CampoAdaptacionCuestionario) => (tocados[campo] || intentoGuardar ? errores[campo] : undefined)

  const conTiempo = borrador.tipos.includes(ADAPTACION_CUESTIONARIO.tiempo)
  const conVentana = borrador.tipos.includes(ADAPTACION_CUESTIONARIO.ventana)
  const conVersion = borrador.tipos.includes(ADAPTACION_CUESTIONARIO.version)
  const idBase = `adaptacion-${indice}-cuestionario`

  return (
    <div className="mt-4 flex flex-col gap-4">
      <Field variant="outlined" data-invalid={!!mensajeDe("tipos") || undefined}>
        <FieldLabel htmlFor={`${idBase}-tipos`}>Adaptación del cuestionario *</FieldLabel>
        <ComboboxField<string, true>
          multiple
          disabled={disabled}
          value={borrador.tipos}
          onValueChange={(valores) => {
            cambiar({ tipos: valores ?? [] })
            tocar("tipos")
          }}
        >
          <ComboboxFieldTrigger id={`${idBase}-tipos`} className="w-full" aria-invalid={!!mensajeDe("tipos") || undefined}>
            <ComboboxFieldValue placeholder="Seleccione">
              {(valores: string[]) =>
                valores.length === 0 ? (
                  "Seleccione"
                ) : (
                  <ChipsSeleccion
                    elementos={valores.map((v) => ({ id: v, label: nombres.get(v) ?? v }))}
                    deshabilitado={disabled}
                    onQuitar={(v) => cambiar({ tipos: valores.filter((x) => x !== v) })}
                  />
                )
              }
            </ComboboxFieldValue>
          </ComboboxFieldTrigger>
          <ComboboxFieldContent>
            {catalogo.map((o) => (
              <ComboboxFieldItem key={o.valor} value={o.valor}>
                {o.nombre}
              </ComboboxFieldItem>
            ))}
          </ComboboxFieldContent>
        </ComboboxField>
        {mensajeDe("tipos") && <FieldError errors={[{ message: mensajeDe("tipos") }]} />}
      </Field>

      {(conTiempo || conVentana) && (
        <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2 lg:grid-cols-4">
          {conTiempo && (
            <>
              <Field variant="outlined" data-invalid={!!mensajeDe("tiempoAdicionalMin") || undefined}>
                <FieldLabel htmlFor={`${idBase}-tiempo`}>Tiempo adicional *</FieldLabel>
                <div className="relative">
                  <Input placeholder="Agregar"
                    id={`${idBase}-tiempo`}
                    inputMode="numeric"
                    className="pr-12"
                    maxLength={String(DURACION_MAX).length}
                    value={borrador.tiempoAdicionalMin ?? ""}
                    disabled={disabled}
                    onChange={(e) => {
                      const digitos = toDigitsOnly(e.target.value, String(DURACION_MAX).length)
                      cambiar({ tiempoAdicionalMin: digitos === "" ? undefined : Number(digitos) })
                    }}
                    onBlur={() => tocar("tiempoAdicionalMin")}
                    aria-invalid={!!mensajeDe("tiempoAdicionalMin") || undefined}
                  />
                  <span className="text-muted-foreground pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm">
                    min
                  </span>
                </div>
                {mensajeDe("tiempoAdicionalMin") && <FieldError errors={[{ message: mensajeDe("tiempoAdicionalMin") }]} />}
              </Field>
              <Field variant="outlined">
                <FieldLabel htmlFor={`${idBase}-duracion`}>Duración para este estudiante</FieldLabel>
                <Input placeholder="Agregar"
                  id={`${idBase}-duracion`}
                  readOnly
                  disabled
                  value={duracionEstudianteTexto(duracionBase, borrador.tiempoAdicionalMin)}
                />
              </Field>
            </>
          )}
          {conVentana && (
            <>
              <Field variant="outlined" data-invalid={!!mensajeDe("apertura") || undefined}>
                <FieldLabel htmlFor={`${idBase}-apertura`}>Apertura particular *</FieldLabel>
                <DatePicker
                  mode="datetime"
                  id={`${idBase}-apertura`}
                  dateFormat={FORMATO_FECHA_HORA}
                  value={parseDateTimeValue(borrador.apertura)}
                  onChange={(fecha) => {
                    cambiar({ apertura: formatDateTimeValue(fecha) })
                    tocar("apertura")
                  }}
                  minDate={parseDateValue(ventana.inicio)}
                  maxDate={parseDateValue(ventana.fin)}
                  disabled={disabled}
                  aria-invalid={!!mensajeDe("apertura") || undefined}
                />
                {mensajeDe("apertura") && <FieldError errors={[{ message: mensajeDe("apertura") }]} />}
              </Field>
              <Field variant="outlined" data-invalid={!!mensajeDe("cierre") || undefined}>
                <FieldLabel htmlFor={`${idBase}-cierre`}>Cierre particular *</FieldLabel>
                <DatePicker
                  mode="datetime"
                  id={`${idBase}-cierre`}
                  dateFormat={FORMATO_FECHA_HORA}
                  value={parseDateTimeValue(borrador.cierre)}
                  onChange={(fecha) => {
                    cambiar({ cierre: formatDateTimeValue(fecha) })
                    tocar("cierre")
                  }}
                  minDate={parseDateValue(borrador.apertura) ?? parseDateValue(ventana.inicio)}
                  maxDate={parseDateValue(ventana.fin)}
                  disabled={disabled}
                  aria-invalid={!!mensajeDe("cierre") || undefined}
                />
                {mensajeDe("cierre") ? (
                  <FieldError errors={[{ message: mensajeDe("cierre") }]} />
                ) : (
                  <FieldDescription>Dentro de las fechas de la actividad.</FieldDescription>
                )}
              </Field>
            </>
          )}
        </div>
      )}

      {conVersion && (
        <div className="flex flex-col gap-4">
          <h5 className="text-sm font-semibold">Versión alternativa de preguntas e instrucciones</h5>
          <Field variant="outlined" data-invalid={!!mensajeDe("instrucciones") || undefined}>
            <FieldLabel htmlFor={`${idBase}-instrucciones`}>Instrucciones de la versión *</FieldLabel>
            <Textarea placeholder="Agregar"
              id={`${idBase}-instrucciones`}
              className={TEXTAREA_OUTLINED}
              rows={3}
              maxLength={INSTRUCCIONES_MAX}
              value={borrador.instrucciones}
              disabled={disabled}
              onChange={(e) => cambiar({ instrucciones: e.target.value })}
              onBlur={() => tocar("instrucciones")}
              aria-invalid={!!mensajeDe("instrucciones") || undefined}
            />
            {mensajeDe("instrucciones") && <FieldError errors={[{ message: mensajeDe("instrucciones") }]} />}
            <CharacterCounter value={borrador.instrucciones} max={INSTRUCCIONES_MAX} />
          </Field>
          <CuestionarioPreguntas
            preguntas={borrador.preguntas}
            tipos={tiposPreguntaOpciones}
            bloqueado={disabled}
            error={intentoGuardar || tocados.preguntas ? errores.preguntas : undefined}
            totalGeneral={totalGeneral}
            puntajesGenerales={puntajesGenerales}
            onChange={(preguntas) => {
              cambiar({ preguntas })
              tocar("preguntas")
            }}
          />
        </div>
      )}
    </div>
  )
}
