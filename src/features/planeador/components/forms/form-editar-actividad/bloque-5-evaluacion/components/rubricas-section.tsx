import { useState } from "react"
import { useSelector } from "@tanstack/react-form"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { ControlPointIcon, RemoveCircleOutlineIcon } from "@/components/ui/icons"
import type { Criterio, Nivel, Rubrica } from "@/features/planeador/api/types/actividad"
import type { FormActividad } from "@/features/planeador/components/forms/form-editar-actividad/comun/types"
import { cryptoId } from "@/features/planeador/components/forms/form-editar-actividad/comun/lib/helpers"
import { ERROR_OBLIGATORIO } from "@/features/planeador/components/forms/form-editar-actividad/comun/hooks/use-formulario-actividad"
import { SoloEdicion } from "@/features/planeador/components/forms/form-editar-actividad/comun/components/solo-edicion"
import { CeldaPuntaje, CeldaTexto } from "@/features/planeador/components/forms/form-editar-actividad/comun/components/celdas"
import { TablaEditable, type ColumnaEditable } from "@/features/planeador/components/forms/form-editar-actividad/comun/components/tabla-editable"
import {
  CRITERIO_NOMBRE_MAX,
  CRITERIO_NOMBRE_MIN,
  DESCRIPCION_NIVEL_MAX,
  DESCRIPCION_NIVEL_MIN,
  NIVEL_NOMBRE_MAX,
  formatoPuntaje,
  hayNivelConPuntaje,
} from "@/features/planeador/lib/instrumento-faltantes"

/**
 * "Excelente" vive aparte en el modelo (`criterio.excelente`) pero en la tabla es un nivel más: las filas
 * son `[Excelente, ...niveles]`. Al editar cualquier fila todo pasa a `niveles` (el orden se conserva y el
 * body lo envía igual: Excelente primero), así la tabla no distingue entre uno y otros.
 */
function nivelesDe(criterio: Criterio): Nivel[] {
  const tieneExcelente = criterio.excelente.trim() !== "" || criterio.excelentePonderacion != null
  return tieneExcelente
    ? [
        { id: -criterio.id, nombre: "Excelente", descripcion: criterio.excelente, ponderacion: criterio.excelentePonderacion },
        ...criterio.niveles,
      ]
    : criterio.niveles
}

/** Regla 42: el puntaje del criterio es de solo lectura, el mayor de los puntajes de sus niveles. */
function puntajeDelCriterio(niveles: Nivel[]): number {
  return niveles.reduce((max, n) => Math.max(max, n.ponderacion ?? 0), 0)
}

function conNiveles(criterio: Criterio, niveles: Nivel[]): Criterio {
  return { ...criterio, excelente: "", excelentePonderacion: undefined, niveles, ponderacion: puntajeDelCriterio(niveles) }
}

const nivelVacio = (): Nivel => ({ id: cryptoId(), nombre: "", descripcion: "" })
const criterioVacio = (): Criterio => ({
  id: cryptoId(),
  nombre: "",
  descripcion: "",
  excelente: "",
  niveles: [nivelVacio()],
  ponderacion: 0,
})

/** Bloque 5 con instrumento Rúbrica (BL5.1, BL5.9): criterios independientes, cada uno con su tabla de niveles. */
export function RubricasSection({ form, disabled }: { form: FormActividad; disabled: boolean }) {
  // Rúbrica: al menos un criterio es obligatorio.
  const submissionAttempts = useSelector(form.store, (state) => state.submissionAttempts)

  return (
    <form.Field
      name="rubrica"
      validators={{
        onChange: ({ value }) =>
          (value as Rubrica).criterios.length === 0 ? { message: "Agrega al menos un criterio de rúbrica." } : undefined,
      }}
    >
      {(field) => {
        const rubrica = field.state.value as Rubrica
        const isInvalid = (field.state.meta.isTouched || submissionAttempts > 0) && !field.state.meta.isValid
        const cambiar = (criterios: Criterio[]) => field.handleChange({ ...rubrica, criterios })
        return (
          <div className="flex flex-col gap-4">
            {rubrica.criterios.length === 0 && (
              // `tabIndex=-1`: sin controles adentro, "ir al error" enfoca el propio aviso.
              <div className="rounded-md border border-dashed p-3" data-invalid={isInvalid} tabIndex={-1}>
                {isInvalid ? (
                  <FieldError errors={field.state.meta.errors} />
                ) : (
                  <p className="text-muted-foreground text-sm">Agrega al menos un criterio.</p>
                )}
              </div>
            )}
            {rubrica.criterios.map((criterio, index) => (
              <CriterioItem
                key={criterio.id}
                criterio={criterio}
                index={index}
                disabled={disabled}
                mostrarErrores={submissionAttempts > 0}
                onChange={(next) => cambiar(rubrica.criterios.map((c, i) => (i === index ? next : c)))}
                onRemove={() => cambiar(rubrica.criterios.filter((_, i) => i !== index))}
              />
            ))}
            <SoloEdicion>
              <div>
                <Button
                  variant="outline"
                  color="neutral"
                  size="sm"
                  type="button"
                  disabled={disabled}
                  onClick={() => cambiar([...rubrica.criterios, criterioVacio()])}
                >
                  <ControlPointIcon data-icon="inline-start" />
                  Agregar criterio
                </Button>
              </div>
            </SoloEdicion>
          </div>
        )
      }}
    </form.Field>
  )
}

function CriterioItem({
  criterio,
  index,
  disabled,
  mostrarErrores,
  onChange,
  onRemove,
}: {
  criterio: Criterio
  index: number
  disabled: boolean
  /** `submissionAttempts > 0`: tras intentar guardar, cada celda marca lo que le falta. */
  mostrarErrores: boolean
  onChange: (next: Criterio) => void
  onRemove: () => void
}) {
  const [tocoNombre, setTocoNombre] = useState(false)
  const niveles = nivelesDe(criterio)
  const nombreLargo = criterio.nombre.trim().length
  const nombreInvalido = (tocoNombre || mostrarErrores) && nombreLargo < CRITERIO_NOMBRE_MIN
  // Ningún nivel con puntaje mayor que 0: se marca el primero (los demás no tienen culpa).
  const sinPuntajePositivo =
    mostrarErrores && niveles.length > 0 && niveles.every((n) => n.ponderacion != null) && !hayNivelConPuntaje(niveles)

  const cambiarNivel = (indice: number, patch: Partial<Nivel>) =>
    onChange(conNiveles(criterio, niveles.map((n, i) => (i === indice ? { ...n, ...patch } : n))))

  const columnas: ColumnaEditable<Nivel>[] = [
    {
      id: "nombre",
      titulo: "Nombre del nivel",
      requerida: true,
      className: "w-44",
      render: (n, i) => (
        <CeldaTexto
          value={n.nombre}
          onChange={(nombre) => cambiarNivel(i, { nombre })}
          etiqueta={`Nombre del nivel ${i + 1} del criterio ${index + 1}`}
          maxLength={NIVEL_NOMBRE_MAX}
          disabled={disabled}
          mostrarErrores={mostrarErrores}
        />
      ),
    },
    {
      id: "descripcion",
      titulo: "Descripción o Juicio de Valor",
      requerida: true,
      render: (n, i) => (
        <CeldaTexto
          value={n.descripcion}
          onChange={(descripcion) => cambiarNivel(i, { descripcion })}
          etiqueta={`Descripción del nivel ${i + 1} del criterio ${index + 1}`}
          minLength={DESCRIPCION_NIVEL_MIN}
          maxLength={DESCRIPCION_NIVEL_MAX}
          multilinea
          disabled={disabled}
          mostrarErrores={mostrarErrores}
        />
      ),
    },
    {
      id: "puntaje",
      titulo: "Puntaje del Nivel",
      requerida: true,
      className: "w-36",
      render: (n, i) => (
        <CeldaPuntaje
          value={n.ponderacion}
          onChange={(ponderacion) => cambiarNivel(i, { ponderacion })}
          etiqueta={`Puntaje del nivel ${i + 1} del criterio ${index + 1}`}
          disabled={disabled}
          mostrarErrores={mostrarErrores}
          errorExterno={sinPuntajePositivo && i === 0 ? "Al menos un nivel debe tener puntaje mayor que 0." : undefined}
        />
      ),
    },
  ]

  return (
    <div className="rounded-md border bg-card p-4">
      <div className="flex flex-wrap items-start gap-x-4 gap-y-3">
        <Field variant="outlined" className="min-w-64 flex-1" data-invalid={nombreInvalido}>
          <FieldLabel htmlFor={`${criterio.id}-nombre`}>{`Criterio ${index + 1} *`}</FieldLabel>
          <Input
            id={`${criterio.id}-nombre`}
            placeholder="Ej: Expresión oral de ideas y experiencias"
            maxLength={CRITERIO_NOMBRE_MAX}
            value={criterio.nombre}
            onChange={(e) => onChange({ ...criterio, nombre: e.target.value })}
            onBlur={() => setTocoNombre(true)}
            aria-invalid={nombreInvalido}
            disabled={disabled}
          />
          {nombreInvalido &&
            (nombreLargo === 0 ? (
              <FieldError errors={ERROR_OBLIGATORIO} />
            ) : (
              <FieldError errors={[{ message: `Escriba al menos ${CRITERIO_NOMBRE_MIN} caracteres.` }]} />
            ))}
        </Field>
        {/* Regla 42: solo lectura, el mayor puntaje de sus niveles. */}
        <p className="pt-2.5 text-sm">
          Puntaje del criterio: <strong>{formatoPuntaje(puntajeDelCriterio(niveles))}</strong>{" "}
          <span className="text-muted-foreground">(calculado)</span>
        </p>
        <SoloEdicion>
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="ghost"
                  color="neutral"
                  size="icon-sm"
                  type="button"
                  className="mt-1.5 ml-auto"
                  aria-label={`Quitar criterio ${index + 1}`}
                  disabled={disabled}
                  onClick={onRemove}
                />
              }
            >
              <RemoveCircleOutlineIcon />
            </TooltipTrigger>
            <TooltipContent>{`Quitar criterio ${index + 1}`}</TooltipContent>
          </Tooltip>
        </SoloEdicion>
      </div>

      <div className="mt-4">
        <TablaEditable
          filas={niveles}
          columnas={columnas}
          etiquetaQuitar={(n, i) => `Quitar nivel ${n.nombre || i + 1}`}
          onQuitar={(i) => onChange(conNiveles(criterio, niveles.filter((_, j) => j !== i)))}
          textoAgregar="Agregar nivel"
          onAgregar={() => onChange(conNiveles(criterio, [...niveles, nivelVacio()]))}
          disabled={disabled}
        />
      </div>
    </div>
  )
}
