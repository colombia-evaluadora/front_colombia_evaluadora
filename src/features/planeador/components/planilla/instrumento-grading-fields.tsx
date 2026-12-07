import { useId } from "react"

import { Badge } from "@/components/ui/badge"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { CaretDownIcon, XIcon } from "@/components/ui/icons"
import { inputTriggerVariants, inputVariants } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { Field, FieldLabel } from "@/components/ui/field"
import { CampoValorNumerico } from "@/features/planeador/components/planilla/campo-valor-numerico"
import { LoadingLabel } from "@/components/offline/loading-label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

import { useInstrumentoActividadQuery } from "@/features/planeador/api/query/use-instrumento-actividad-query"
import type {
  InstrumentoCotejoItem,
  InstrumentoCriterio,
  InstrumentoEscala,
} from "@/features/planeador/api/types/planilla"
import type { NotaCriterio } from "@/features/planeador/api/types/calificacion"
import {
  criteriosDeEscala,
  escalaEsCualitativa,
  notaDe,
  quitarNota,
  resolverInstrumentoEfectivo,
  setNota,
} from "@/features/planeador/components/planilla/instrumento-grading"

interface InstrumentoGradingFieldsProps {
  actividadId: number
  /** Notas de UN estudiante en esta actividad (o el valor "a transmitir" en
   *  la pantalla de calificación en bulk, antes de aplicarlo a nadie). */
  value: NotaCriterio[]
  onChange: (next: NotaCriterio[]) => void
}


export function InstrumentoGradingFields({
  actividadId,
  value,
  onChange,
}: InstrumentoGradingFieldsProps) {
  const { data: instrumento, isPending } = useInstrumentoActividadQuery(actividadId)

  if (isPending) {
    return (
      <div className="text-muted-foreground flex items-center gap-2 text-sm">
        <LoadingLabel>Cargando instrumento…</LoadingLabel>
      </div>
    )
  }

  if (!instrumento || !instrumento.instrumento) {
    return (
      <p className="text-muted-foreground text-sm">
        Esta actividad todavía no tiene instrumento de evaluación definido.
      </p>
    )
  }

  // "Otro (personalizado)" con método configurado se resuelve al MISMO
  // campo que su instrumento equivalente directo (ver el comentario de
  // `resolverInstrumentoEfectivo`) — antes caía siempre a `ValorNumericoField`.
  const efectivo = resolverInstrumentoEfectivo(instrumento)

  if (efectivo.tipo === "RUBRICA") {
    return <RubricaFields criterios={efectivo.definicion} value={value} onChange={onChange} />
  }

  if (efectivo.tipo === "LISTA_COTEJO") {
    return <ListaCotejoSelect items={efectivo.definicion} value={value} onChange={onChange} />
  }

  if (efectivo.tipo === "ESCALA_VALORACION") {
    return <EscalaValoracionFields escala={efectivo.definicion} value={value} onChange={onChange} />
  }

  return <ValorNumericoField value={value} onChange={onChange} />
}

function RubricaFields({
  criterios,
  value,
  onChange,
}: {
  criterios: InstrumentoCriterio[]
  value: NotaCriterio[]
  onChange: (next: NotaCriterio[]) => void
}) {
  if (criterios.length === 0) {
    return (
      <p className="text-muted-foreground text-sm">
        Esta actividad todavía no tiene criterios de rúbrica definidos.
      </p>
    )
  }
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {criterios.map((criterio) => (
        <NivelSelectField
          key={criterio.pk}
          label={criterio.nombre}
          niveles={criterio.niveles}
          nivelIdActual={notaDe(value, criterio.pk)?.nivelId}
          onSelect={(nivel) => onChange(setNota(value, criterio.pk, nivel.ponderacion, nivel.pk))}
        />
      ))}
    </div>
  )
}

function EscalaValoracionFields({
  escala,
  value,
  onChange,
}: {
  escala: InstrumentoEscala
  value: NotaCriterio[]
  onChange: (next: NotaCriterio[]) => void
}) {
  const criterios = criteriosDeEscala(escala)
  const etiqueta = (nombre: string, index: number) =>
    criterios.length > 1 ? `Criterio ${index + 1}${nombre ? `: ${nombre}` : ""}` : nombre || "Nivel"

  if (!escalaEsCualitativa(escala)) {
    return (
      <div className={criterios.length > 1 ? "grid gap-4 sm:grid-cols-2" : undefined}>
        {criterios.map((criterio, index) => (
          <ValorNumericoField
            key={index}
            value={value}
            onChange={onChange}
            criterioId={criterios.length > 1 ? index : undefined}
            label={criterios.length > 1 ? etiqueta(criterio.nombre, index) : undefined}
            min={criterio.valorMin ?? undefined}
            max={criterio.valorMax ?? undefined}
          />
        ))}
      </div>
    )
  }

  return (
    <div className={criterios.length > 1 ? "grid gap-4 sm:grid-cols-2" : undefined}>
      {criterios.map((criterio, index) => (
        <NivelSelectField
          key={index}
          label={etiqueta(criterio.nombre, index)}
          niveles={criterio.niveles}
          nivelIdActual={notaDe(value, index)?.nivelId}
          onSelect={(nivel) => onChange(setNota(value, index, nivel.ponderacion, nivel.pk))}
        />
      ))}
    </div>
  )
}

function ValorNumericoField({
  value,
  onChange,
  min = 0,
  max = 100,
  criterioId = 0,
  label,
}: {
  value: NotaCriterio[]
  onChange: (next: NotaCriterio[]) => void
  min?: number
  max?: number
  criterioId?: number
  label?: string
}) {
  return (
    <CampoValorNumerico
      label={label ?? `Nota (${min}-${max})`}
      min={min}
      max={max}
      valor={notaDe(value, criterioId)?.valor}
      onValor={(valor) => onChange(valor === null ? quitarNota(value, criterioId) : setNota(value, criterioId, valor))}
    />
  )
}

/** Lista de cotejo (ítem tildado = nota 100) como select múltiple con chips
 *  y "Seleccionar todos". */
function ListaCotejoSelect({
  items,
  value,
  onChange,
}: {
  items: InstrumentoCotejoItem[]
  value: NotaCriterio[]
  onChange: (next: NotaCriterio[]) => void
}) {
  const id = useId()
  if (items.length === 0) {
    return (
      <p className="text-muted-foreground text-sm">
        Esta actividad todavía no tiene ítems de lista de cotejo definidos.
      </p>
    )
  }
  const nombre = (item: InstrumentoCotejoItem) => item.descripcion || `Ítem ${item.pk}`
  const isChecked = (pk: number) => notaDe(value, pk) !== undefined
  const seleccionados = items.filter((i) => isChecked(i.pk))
  const todos = seleccionados.length === items.length
  const toggle = (pk: number) =>
    onChange(isChecked(pk) ? quitarNota(value, pk) : setNota(value, pk, 100))

  return (
    <Field variant="outlined">
      <FieldLabel htmlFor={id}>Ítems</FieldLabel>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <button
              id={id}
              type="button"
              className={cn(
                inputVariants({ variant: "outlined" }),
                inputTriggerVariants({ variant: "outlined" }),
                "flex h-auto min-h-10 items-center justify-between gap-2 py-2 text-left",
              )}
            />
          }
        >
          <div className="flex min-w-0 flex-1 flex-wrap gap-1.5">
            {seleccionados.length === 0 ? (
              <span className="text-muted-foreground">Seleccionar</span>
            ) : (
              seleccionados.map((item) => (
                <Badge key={item.pk} variant="soft" color="muted" className="text-xs normal-case">
                  <span>{nombre(item)}</span>
                  <span
                    role="button"
                    tabIndex={-1}
                    aria-label={`Quitar ${nombre(item)}`}
                    data-icon="inline-end"
                    className="text-muted-foreground hover:text-foreground cursor-pointer"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation()
                      toggle(item.pk)
                    }}
                  >
                    <XIcon className="size-3" />
                  </span>
                </Badge>
              ))
            )}
          </div>
          <CaretDownIcon className="text-muted-foreground size-5 shrink-0" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="max-h-72 min-w-64 overflow-y-auto">
          <DropdownMenuCheckboxItem
            checked={todos}
            onCheckedChange={() =>
              onChange(todos ? [] : items.map((i) => ({ criterioId: i.pk, valor: 100 })))
            }
          >
            {todos ? "Deseleccionar todos" : "Seleccionar todos"}
          </DropdownMenuCheckboxItem>
          <DropdownMenuSeparator />
          {items.map((item) => (
            <DropdownMenuCheckboxItem
              key={item.pk}
              checked={isChecked(item.pk)}
              onCheckedChange={() => toggle(item.pk)}
            >
              {nombre(item)}
            </DropdownMenuCheckboxItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </Field>
  )
}

function NivelSelectField({
  label,
  niveles,
  nivelIdActual,
  onSelect,
}: {
  label: string
  niveles: { pk: number; etiqueta: string; ponderacion: number }[]
  nivelIdActual: number | undefined
  onSelect: (nivel: { pk: number; ponderacion: number }) => void
}) {
  const id = useId()
  const etiquetaActual = niveles.find((n) => n.pk === nivelIdActual)?.etiqueta

  if (niveles.length === 0) {
    return (
      <p className="text-muted-foreground text-sm">
        &ldquo;{label}&rdquo; todavía no tiene niveles definidos.
      </p>
    )
  }

  return (
    <Field variant="outlined">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select
        // `null` y no `undefined`: con undefined el Select queda no controlado
        // y no toma la nota que llega después de abrir.
        value={etiquetaActual ?? null}
        onValueChange={(nextLabel) => {
          const nivel = niveles.find((n) => n.etiqueta === nextLabel)
          if (nivel) onSelect(nivel)
        }}
      >
        <SelectTrigger id={id}>
          <SelectValue placeholder="Seleccione" />
        </SelectTrigger>
        <SelectContent>
          {niveles.map((nivel) => (
            <SelectItem key={nivel.pk} value={nivel.etiqueta}>
              {nivel.etiqueta}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  )
}
