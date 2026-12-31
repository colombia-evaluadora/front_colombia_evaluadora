import { Button } from "@/components/ui/button"
import { CharacterCounter } from "@/components/ui/character-counter"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/features/planeador/components/forms/textarea-planeador"
import { RemoveCircleOutlineIcon } from "@/components/ui/icons"
import type { EscalaPrecarga } from "@/features/planeador/api/query/use-escala-precarga-query"
import { nivelesIniciales, numeroDesdeInput, valorMaximoCriterio } from "@/features/planeador/components/forms/form-editar-actividad/bloque-5-evaluacion/lib/escala-criterios"
import type { EscalaCriterio, EscalaValoracionTipo, Nivel } from "@/features/planeador/api/types/actividad"
import { TEXTAREA_OUTLINED } from "@/features/planeador/components/forms/form-editar-actividad/comun/lib/constants"
import { cryptoId } from "@/features/planeador/components/forms/form-editar-actividad/comun/lib/helpers"
import { ERROR_OBLIGATORIO } from "@/features/planeador/components/forms/form-editar-actividad/comun/hooks/use-formulario-actividad"
import {
  CRITERIO_NOMBRE_MAX,
  DESCRIPCION_NIVEL_MAX,
  DESCRIPCION_NIVEL_MIN,
  NIVEL_NOMBRE_MAX,
  hayNivelConPuntaje,
} from "@/features/planeador/lib/instrumento-faltantes"
import { CeldaPuntaje, CeldaTexto } from "@/features/planeador/components/forms/form-editar-actividad/comun/components/celdas"
import {
  TablaEditable,
  type ColumnaEditable,
} from "@/features/planeador/components/forms/form-editar-actividad/comun/components/tabla-editable"
import { SoloEdicion } from "@/features/planeador/components/forms/form-editar-actividad/comun/components/solo-edicion"

export function CriterioEscalaCard({
  criterio,
  index,
  tipo,
  precarga,
  intentoGuardar,
  nombreRepetido,
  disabled,
  onChange,
  onRemove,
}: {
  criterio: EscalaCriterio
  index: number
  tipo: EscalaValoracionTipo
  precarga: EscalaPrecarga | undefined
  intentoGuardar: boolean
  disabled: boolean
  /** Otro criterio de la escala ya usa este nombre (regla de `faltantesEscala`). */
  nombreRepetido: boolean
  onChange: (patch: Partial<EscalaCriterio>) => void
  onRemove: () => void
}) {
  const idBase = `escala-criterio-${criterio.id}`
  const nombreVacio = intentoGuardar && !criterio.nombre.trim()
  const nombreInvalido = nombreVacio || (intentoGuardar && nombreRepetido)
  // Ningún nivel con puntaje mayor que 0 (solo Cualitativa): se marca el primero.
  const sinPuntajePositivo =
    intentoGuardar &&
    tipo !== "Numérica" &&
    criterio.niveles.length > 0 &&
    criterio.niveles.every((n) => n.ponderacion != null) &&
    !hayNivelConPuntaje(criterio.niveles)

  function updateNivel(nIndex: number, patch: Partial<Nivel>) {
    const niveles = criterio.niveles.slice()
    niveles[nIndex] = { ...niveles[nIndex]!, ...patch }
    onChange({ niveles })
  }

  // Etiqueta, descriptor y puntaje de cada nivel (BL5.6): la misma tabla que los niveles de la rúbrica.
  const columnasNiveles: ColumnaEditable<Nivel>[] = [
    {
      id: "etiqueta",
      titulo: "Etiqueta",
      requerida: true,
      className: "w-44",
      render: (n, i) => (
        <CeldaTexto
          value={n.nombre}
          onChange={(nombre) => updateNivel(i, { nombre })}
          etiqueta={`Etiqueta del nivel ${i + 1}`}
          maxLength={NIVEL_NOMBRE_MAX}
          disabled={disabled}
          mostrarErrores={intentoGuardar}
        />
      ),
    },
    {
      id: "descriptor",
      titulo: "Descriptor",
      requerida: true,
      render: (n, i) => (
        <CeldaTexto
          value={n.descripcion}
          onChange={(descripcion) => updateNivel(i, { descripcion })}
          etiqueta={`Descriptor del nivel ${i + 1}`}
          minLength={DESCRIPCION_NIVEL_MIN}
          maxLength={DESCRIPCION_NIVEL_MAX}
          multilinea
          disabled={disabled}
          mostrarErrores={intentoGuardar}
        />
      ),
    },
    {
      id: "puntaje",
      titulo: "Puntaje",
      requerida: true,
      className: "w-36",
      render: (n, i) => (
        <CeldaPuntaje
          value={n.ponderacion}
          onChange={(ponderacion) => updateNivel(i, { ponderacion })}
          etiqueta={`Puntaje del nivel ${i + 1}`}
          disabled={disabled}
          mostrarErrores={intentoGuardar}
          errorExterno={sinPuntajePositivo && i === 0 ? "Al menos un nivel debe tener puntaje mayor que 0." : undefined}
        />
      ),
    },
  ]

  return (
    <div className="flex flex-col gap-4 rounded-md border bg-card p-4" data-testid="escala-criterio">
      <div className="flex items-start gap-3">
        <Field variant="outlined" data-invalid={nombreInvalido} className="flex-1">
          <FieldLabel htmlFor={`${idBase}-nombre`}>Nombre del criterio *</FieldLabel>
          <Input
            id={`${idBase}-nombre`}
            placeholder="Ej: Participación en clase"
            maxLength={CRITERIO_NOMBRE_MAX}
            value={criterio.nombre}
            onChange={(e) => onChange({ nombre: e.target.value })}
            aria-invalid={nombreInvalido}
            disabled={disabled}
          />
          <CharacterCounter value={criterio.nombre} max={CRITERIO_NOMBRE_MAX} />
          {nombreInvalido && (
            <FieldError
              errors={nombreVacio ? ERROR_OBLIGATORIO : [{ message: "Otro criterio de la escala ya tiene este nombre." }]}
            />
          )}
        </Field>
        {tipo === "Numérica" && (
          <ValorMaximoCriterio
            criterio={criterio}
            idBase={idBase}
            intentoGuardar={intentoGuardar}
            disabled={disabled}
            onChange={onChange}
          />
        )}
        <SoloEdicion>
          <Button
            variant="ghost"
            color="neutral"
            size="icon-sm"
            type="button"
            className="mt-2"
            aria-label={`Quitar criterio ${criterio.nombre || index + 1}`}
            title="Quitar criterio"
            disabled={disabled}
            onClick={onRemove}
          >
            <RemoveCircleOutlineIcon />
          </Button>
        </SoloEdicion>
      </div>

      {tipo === "Numérica" ? (
        <ValorAsignado
          criterio={criterio}
          idBase={idBase}
          intentoGuardar={intentoGuardar}
          disabled={disabled}
          onChange={onChange}
        />
      ) : (
        <div className="flex flex-col gap-3">
          <h4 className="text-sm font-semibold">Escala de niveles</h4>
          {criterio.niveles.length === 0 && (
            <div data-invalid={intentoGuardar} tabIndex={-1}>
              {intentoGuardar ? (
                <FieldError errors={[{ message: "Agrega al menos un nivel." }]} />
              ) : (
                <p className="text-muted-foreground text-sm">Este criterio todavía no tiene niveles.</p>
              )}
            </div>
          )}
          <TablaEditable
            filas={criterio.niveles}
            columnas={columnasNiveles}
            etiquetaQuitar={(n, i) => `Quitar nivel ${n.nombre || i + 1}`}
            onQuitar={(i) => onChange({ niveles: criterio.niveles.filter((_, j) => j !== i) })}
            textoAgregar="Agregar nivel"
            onAgregar={() =>
              onChange({
                niveles:
                  criterio.niveles.length === 0
                    ? nivelesIniciales(precarga)
                    : [...criterio.niveles, { id: cryptoId(), nombre: "", descripcion: "" }],
              })
            }
            disabled={disabled}
            pie={
              /* Regla 42: solo lectura, el puntaje más alto de los niveles. */
              <p className="text-sm">
                Valor máximo: <strong>{valorMaximoCriterio(criterio)?.toLocaleString("es-CO", { minimumFractionDigits: 1 }) ?? "—"}</strong>{" "}
                <span className="text-muted-foreground">(el mayor puntaje de sus niveles)</span>
              </p>
            }
          />
        </div>
      )}
    </div>
  )
}

// El backend acepta hasta tres cifras enteras (`valorEscalaValido` de instrumento-faltantes).
const fueraDeTresCifras = (v: number | undefined) => v != null && !(Number.isFinite(v) && Math.abs(v) < 1000)
const ERROR_TRES_CIFRAS = [{ message: "Debe ser un número de hasta tres cifras." }]

/** «Valor Máximo» del criterio (BL5.5): arranca con el del formato de calificación y se edita por criterio. */
function ValorMaximoCriterio({
  criterio,
  idBase,
  intentoGuardar,
  disabled,
  onChange,
}: {
  criterio: EscalaCriterio
  idBase: string
  intentoGuardar: boolean
  disabled: boolean
  onChange: (patch: Partial<EscalaCriterio>) => void
}) {
  const maximoAusente = intentoGuardar && criterio.valorMaximo == null
  const maximoLargo = intentoGuardar && fueraDeTresCifras(criterio.valorMaximo)
  const rangoInvertido =
    intentoGuardar &&
    !maximoLargo &&
    !fueraDeTresCifras(criterio.valorMinimo) &&
    criterio.valorMinimo != null &&
    criterio.valorMaximo != null &&
    criterio.valorMinimo >= criterio.valorMaximo
  return (
    <Field variant="outlined" className="w-52 shrink-0" data-invalid={maximoAusente || maximoLargo || rangoInvertido}>
      <FieldLabel htmlFor={`${idBase}-maximo`}>Valor máximo del criterio *</FieldLabel>
      <Input placeholder="Agregar"
        id={`${idBase}-maximo`}
        type="number"
        step="any"
        value={criterio.valorMaximo ?? ""}
        onChange={(e) => onChange({ valorMaximo: numeroDesdeInput(e.target.value) })}
        aria-invalid={maximoAusente || maximoLargo || rangoInvertido}
        disabled={disabled}
      />
      {maximoAusente && <FieldError errors={ERROR_OBLIGATORIO} />}
      {maximoLargo && <FieldError errors={ERROR_TRES_CIFRAS} />}
      {rangoInvertido && <FieldError errors={[{ message: "Debe ser mayor que el valor mínimo." }]} />}
      {!(maximoAusente || maximoLargo || rangoInvertido) && <FieldDescription>Del formato de calificación; editable.</FieldDescription>}
    </Field>
  )
}

function ValorAsignado({
  criterio,
  idBase,
  intentoGuardar,
  disabled,
  onChange,
}: {
  criterio: EscalaCriterio
  idBase: string
  intentoGuardar: boolean
  disabled: boolean
  onChange: (patch: Partial<EscalaCriterio>) => void
}) {
  const minimoAusente = intentoGuardar && criterio.valorMinimo == null
  const minimoLargo = intentoGuardar && fueraDeTresCifras(criterio.valorMinimo)
  return (
    <div className="flex flex-col gap-3">
      <h4 className="text-sm font-semibold">Valor asignado (escala)</h4>
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <Field variant="outlined" data-invalid={minimoAusente || minimoLargo}>
          <FieldLabel htmlFor={`${idBase}-minimo`}>Valor mínimo *</FieldLabel>
          <Input placeholder="Agregar"
            id={`${idBase}-minimo`}
            type="number"
            step="any"
            value={criterio.valorMinimo ?? ""}
            onChange={(e) => onChange({ valorMinimo: numeroDesdeInput(e.target.value) })}
            aria-invalid={minimoAusente || minimoLargo}
            disabled={disabled}
          />
          {minimoAusente && <FieldError errors={ERROR_OBLIGATORIO} />}
          {minimoLargo && <FieldError errors={ERROR_TRES_CIFRAS} />}
        </Field>
        <Field variant="outlined">
        <FieldLabel htmlFor={`${idBase}-interpretacion`}>Interpretación</FieldLabel>
        <Textarea
          id={`${idBase}-interpretacion`}
          className={TEXTAREA_OUTLINED}
          rows={3}
          maxLength={250}
          placeholder="Qué significa cada tramo del rango"
          value={criterio.interpretacion}
          onChange={(e) => onChange({ interpretacion: e.target.value })}
          disabled={disabled}
        />
        <CharacterCounter value={criterio.interpretacion} max={250} />
        </Field>
      </div>
    </div>
  )
}
