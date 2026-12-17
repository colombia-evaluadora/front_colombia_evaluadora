import { useState } from "react"

import { DatePicker } from "@/components/date-picker"
import { SearchQueryBar } from "@/components/search/search-query-bar"
import { optionTerm, optionsTerm, type QuerySyntax } from "@/components/search/query-syntax"
import { useQuerySearch } from "@/components/search/use-query-search"
import { Button } from "@/components/ui/button"
import { XIcon } from "@/components/ui/icons"
import { MarcoOpciones } from "@/components/marco-opciones"
import { Checkbox } from "@/components/ui/checkbox"
import {
  ComboboxField,
  ComboboxFieldContent,
  ComboboxFieldItem,
  ComboboxFieldTrigger,
  ComboboxFieldValue,
} from "@/components/ui/combobox"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { formatDateValue, parseDateValue } from "@/lib/date-value"

import { useJornadasQuery } from "@/features/establishment/academic-period/api/query/catalogos-lista-valor"
import { useSedeJornadasActivasQuery } from "@/features/establishment/employees/api/query/use-sede-jornadas"
import { useEstablishmentsOptionsQuery } from "@/features/establishment/institution/api/query/use-establishments-options"

import { useBitacoraSedesQuery } from "@/features/bitacora/api/query/use-bitacora-sedes-query"
import { useBitacoraEntidadesQuery } from "@/features/bitacora/api/query/use-bitacora-entidades-query"
import {
  BITACORA_ACCIONES,
  BITACORA_ACCION_IDS,
  BITACORA_MODULOS,
  BITACORA_MODULO_IDS,
  accionesDe,
  moduloConSedeJornada,
} from "@/features/bitacora/api/types/bitacora"
import { accionPorDefecto, filtrosVacios, rangoPorDefecto, type BitacoraFilters } from "@/features/bitacora/hooks/use-bitacora-filters"

const RANGO_INVALIDO = "La fecha Hasta no puede ser anterior a la fecha Desde."

interface SearchBitacoraProps {
  filters: BitacoraFilters
  applyFilters: (values: BitacoraFilters) => void
  clearAllFilters: () => void
  activeFilterCount: number
  /** Solo el Superadministrador elige establecimiento; el resto queda fijo en el suyo. */
  esSuperAdmin: boolean
  /** Resumen por módulo: cuenta todos los módulos, con sede y jornada, y admite todos los establecimientos. */
  resumen: boolean
}

/** Texto libre = usuario (nombre o documento); el resto en el panel de filtros. */
export function SearchBitacora(props: SearchBitacoraProps) {
  return props.resumen ? <FiltrosResumen {...props} /> : <BuscadorRegistros {...props} />
}

/** B.1.LIS.1a: filtros en una fila, sin buscador por usuario; cada cambio se aplica al instante. */
function FiltrosResumen({ filters, applyFilters, clearAllFilters, esSuperAdmin }: SearchBitacoraProps) {
  const [fechas, setFechas] = useState({ desde: filters.desde, hasta: filters.hasta })
  const toOptions = (rows: { id: number; name: string }[] = []) =>
    rows.map((r) => ({ value: String(r.id), label: r.name }))
  // Sin ser Superadministrador la lista trae solo el establecimiento propio.
  const establecimientos = toOptions(useEstablishmentsOptionsQuery().data)
  const sedes = (useBitacoraSedesQuery(filters.establecimiento).data ?? []).map((s) => ({
    value: String(s.id),
    label: s.nombre,
  }))
  const catalogoJornadas = toOptions(useJornadasQuery().data)
  const deSede = useSedeJornadasActivasQuery(filters.sede ? Number(filters.sede) : null).data
  const jornadas = deSede?.length ? deSede.map((j) => ({ value: String(j.id), label: j.nombre })) : catalogoJornadas
  const acciones = BITACORA_ACCION_IDS.map((a) => ({ value: a, label: BITACORA_ACCIONES[a] }))

  const rangoInvalido = Boolean(fechas.desde && fechas.hasta && fechas.hasta < fechas.desde)
  const aplicar = (patch: Partial<BitacoraFilters>) => applyFilters({ ...filters, ...patch })
  function cambiarFecha(patch: Partial<typeof fechas>) {
    const next = { ...fechas, ...patch }
    setFechas(next)
    if (next.desde && next.hasta && next.hasta < next.desde) return
    aplicar(next)
  }
  function limpiar() {
    clearAllFilters()
    setFechas(rangoPorDefecto())
  }

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-2">
      <div className="flex flex-wrap items-end gap-3">
        <div className="w-full sm:w-56">
          <Combo
            id="bitacora-establecimiento"
            label="Establecimiento"
            options={esSuperAdmin ? establecimientos : establecimientos.slice(0, 1)}
            value={esSuperAdmin ? filters.establecimiento : (establecimientos[0]?.value ?? "")}
            onChange={(v) => aplicar({ establecimiento: v, sede: "", jornada: "" })}
            obligatorio={!esSuperAdmin}
            disabled={!esSuperAdmin}
          />
        </div>
        <Field orientation="vertical" variant="outlined" className="w-full gap-2 sm:w-40">
          <FieldLabel htmlFor="bitacora-desde">Desde</FieldLabel>
          <DatePicker
            id="bitacora-desde"
            size="sm"
            value={parseDateValue(fechas.desde)}
            maxDate={new Date()}
            onChange={(d) => d && cambiarFecha({ desde: formatDateValue(d) })}
          />
        </Field>
        <Field
          orientation="vertical"
          variant="outlined"
          className="w-full gap-2 sm:w-40"
          data-invalid={rangoInvalido || undefined}
        >
          <FieldLabel htmlFor="bitacora-hasta">Hasta</FieldLabel>
          <DatePicker
            id="bitacora-hasta"
            size="sm"
            value={parseDateValue(fechas.hasta)}
            minDate={parseDateValue(fechas.desde)}
            maxDate={new Date()}
            aria-invalid={rangoInvalido}
            onChange={(d) => d && cambiarFecha({ hasta: formatDateValue(d) })}
          />
        </Field>
        <div className="w-full sm:w-56">
          <Combo
            id="bitacora-sede"
            label="Sede"
            todos="Todas"
            options={sedes}
            value={filters.sede}
            onChange={(v) => aplicar({ sede: v, jornada: "" })}
          />
        </div>
        <div className="w-full sm:w-44">
          <Combo
            id="bitacora-jornada"
            label="Jornada"
            todos="Todas"
            options={jornadas}
            value={filters.jornada}
            onChange={(v) => aplicar({ jornada: v })}
          />
        </div>
        <div className="w-full sm:w-44">
          <Combo
            id="bitacora-accion"
            label="Acción"
            todos="Todas"
            options={acciones}
            value={filters.accion.length === 1 ? filters.accion[0] : ""}
            onChange={(v) => aplicar({ accion: v ? [v] : [] })}
          />
        </div>
        <Button type="button" variant="link" size="sm" onClick={limpiar}>
          <XIcon aria-hidden />
          Limpiar filtros
        </Button>
      </div>
      {rangoInvalido && <FieldError>{RANGO_INVALIDO}</FieldError>}
    </div>
  )
}

function BuscadorRegistros({
  filters,
  applyFilters,
  clearAllFilters,
  activeFilterCount,
  esSuperAdmin,
  resumen,
}: SearchBitacoraProps) {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState(filters)

  const toOptions = (rows: { id: number; name: string }[] = []) =>
    rows.map((r) => ({ value: String(r.id), label: r.name }))
  const establecimientos = toOptions(useEstablishmentsOptionsQuery(esSuperAdmin).data)
  // Las sedes dependen del establecimiento: las del panel, del que se está eligiendo.
  const toSedes = (rows: { id: number; nombre: string }[] = []) =>
    rows.map((s) => ({ value: String(s.id), label: s.nombre }))
  const sedes = toSedes(useBitacoraSedesQuery(filters.establecimiento).data)
  const sedesDraft = toSedes(useBitacoraSedesQuery(draft.establecimiento).data)
  // Con sede elegida, sus jornadas; sin sede (o sin respuesta), el catálogo general.
  const catalogoJornadas = toOptions(useJornadasQuery().data)
  const jornadasDe = (rows: { id: number; nombre: string }[] | undefined) =>
    rows?.length ? rows.map((j) => ({ value: String(j.id), label: j.nombre })) : catalogoJornadas
  const jornadas = jornadasDe(useSedeJornadasActivasQuery(filters.sede ? Number(filters.sede) : null).data)
  const jornadasDraft = jornadasDe(useSedeJornadasActivasQuery(draft.sede ? Number(draft.sede) : null).data)
  const toEntidades = (rows: { codigo: string; nombre: string }[] = []) =>
    rows.map((e) => ({ value: e.codigo, label: e.nombre }))
  const entidadOptions = toEntidades(useBitacoraEntidadesQuery(filters.modulo).data)
  const entidadesDraft = toEntidades(useBitacoraEntidadesQuery(draft.modulo).data)
  const acciones = resumen ? BITACORA_ACCION_IDS : accionesDe(filters.modulo)
  const syntax: QuerySyntax<BitacoraFilters> = {
    empty: {
      ...filtrosVacios(),
      modulo: filters.modulo,
      establecimiento: filters.establecimiento,
      desde: filters.desde,
      hasta: filters.hasta,
      // Vacío: sin el término «accion:» en la barra son todas las acciones (la URL lo guarda como [TODAS]).
      accion: [],
    },
    freeText: { key: "usuario", field: "q" },
    terms: [
      optionTerm("sede", "sede", sedes),
      optionTerm("jornada", "jornada", jornadas),
      optionTerm("entidad", "entidad", entidadOptions),
      optionsTerm(
        "accion",
        "accion",
        acciones.map((a) => ({ value: a, label: BITACORA_ACCIONES[a] })),
      ),
    ],
  }
  const { search, setSearch, freeText } = useQuerySearch({ syntax, filters, applyFilters })

  // Al abrir, el panel arranca con los filtros vigentes.
  function handleOpenChange(next: boolean) {
    if (next) setDraft(filters)
    setOpen(next)
  }

  const rangoInvalido = draft.desde && draft.hasta && draft.hasta < draft.desde
  const set = (patch: Partial<BitacoraFilters>) => setDraft((d) => ({ ...d, ...patch }))
  const modulos = BITACORA_MODULO_IDS.map((m) => ({ value: m, label: BITACORA_MODULOS[m] }))
  const conSedeJornada = resumen || moduloConSedeJornada(draft.modulo)

  function toggleAccion(accion: string, checked: boolean) {
    set({ accion: checked ? [...draft.accion, accion] : draft.accion.filter((a) => a !== accion) })
  }

  function handleApply() {
    if (rangoInvalido) return
    applyFilters({ ...draft, q: freeText })
    setOpen(false)
  }

  // "Limpiar filtros" del panel: conserva módulo, establecimiento y la búsqueda.
  function handleClearFilters() {
    const next = {
      ...filtrosVacios(),
      modulo: draft.modulo,
      establecimiento: draft.establecimiento,
      q: freeText,
      accion: accionPorDefecto(draft.modulo),
    }
    setDraft(next)
    applyFilters(next)
  }

  function handleClearAll() {
    clearAllFilters()
    setSearch("")
    setOpen(false)
  }

  // Cambiar de módulo aplica de inmediato: es otra bitácora (otra ruta), con sus entidades y acciones.
  function cambiarModulo(v: string) {
    const modulo = v as BitacoraFilters["modulo"]
    if (!v || modulo === filters.modulo) return
    applyFilters({
      ...filters,
      q: freeText,
      modulo,
      entidad: "",
      accion: accionPorDefecto(modulo),
      ...(moduloConSedeJornada(modulo) ? {} : { sede: "", jornada: "" }),
    })
  }

  return (
    <div className="flex min-w-0 flex-1 flex-wrap items-end gap-3">
      {/*
        El módulo también es el submenú de Bitácora (la ruta), pero esos submenús no existen en el
        menú del backend. Escondido en el embudo, la vista quedaba en Establecimiento y QA no
        encontraba los eventos de Comunicaciones (reportes, suspensiones, comunicados; QA 93, 97):
        por eso va a la vista, junto al buscador.
      */}
      <div className="w-full sm:w-60">
        <Combo id="bitacora-modulo" label="Módulo *" options={modulos} value={filters.modulo} onChange={cambiarModulo} obligatorio />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
      <SearchQueryBar
        id="bitacora-search"
        placeholder="Buscar por usuario: nombre o documento"
        value={search}
        onValueChange={setSearch}
        onClearAll={handleClearAll}
        onClearFilters={handleClearFilters}
        activeFilterCount={activeFilterCount}
        badgeCount={activeFilterCount - (filters.q ? 1 : 0)}
        open={open}
        onOpenChange={handleOpenChange}
        onApply={handleApply}
        applyDisabled={Boolean(rangoInvalido)}
        size="sm"
      >
        <div className="flex flex-col gap-3 px-4">
          {esSuperAdmin && (resumen || draft.modulo !== "ADMINISTRACION") && (
            <Combo
              id="bitacora-establecimiento"
              label={resumen ? "Establecimiento" : "Establecimiento *"}
              options={establecimientos}
              value={draft.establecimiento}
              // Otro establecimiento, otras sedes: se quita la elegida.
              onChange={(v) => (v || resumen) && set({ establecimiento: v, sede: "", jornada: "" })}
              obligatorio={!resumen}
            />
          )}
          {/* Alcance de mayor a menor; la sede va a todo el ancho: sus nombres son largos. */}
          {conSedeJornada && (
            <Combo id="bitacora-sede" label="Sede" options={sedesDraft} value={draft.sede} onChange={(v) => set({ sede: v, jornada: "" })} />
          )}
          <div className="grid grid-cols-2 gap-3">
            {conSedeJornada && (
              <Combo
                id="bitacora-jornada"
                label="Jornada"
                options={jornadasDraft}
                value={draft.jornada}
                onChange={(v) => set({ jornada: v })}
              />
            )}
            {!resumen && (
              <Combo
                id="bitacora-entidad"
                label="Entidad"
                options={entidadesDraft}
                value={draft.entidad}
                onChange={(v) => set({ entidad: v })}
              />
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field orientation="vertical" variant="outlined" className="gap-2">
              <FieldLabel htmlFor="bitacora-desde">Desde *</FieldLabel>
              <DatePicker
                id="bitacora-desde"
                size="sm"
                value={parseDateValue(draft.desde)}
                maxDate={new Date()}
                onChange={(d) => d && set({ desde: formatDateValue(d) })}
              />
            </Field>
            <Field orientation="vertical" variant="outlined" className="gap-2" data-invalid={rangoInvalido || undefined}>
              <FieldLabel htmlFor="bitacora-hasta">Hasta *</FieldLabel>
              <DatePicker
                id="bitacora-hasta"
                size="sm"
                value={parseDateValue(draft.hasta)}
                minDate={parseDateValue(draft.desde)}
                maxDate={new Date()}
                aria-invalid={Boolean(rangoInvalido)}
                onChange={(d) => d && set({ hasta: formatDateValue(d) })}
              />
            </Field>
          </div>
          {rangoInvalido && <FieldError>{RANGO_INVALIDO}</FieldError>}
          <MarcoOpciones id="bitacora-accion" label="Acción" contentClassName="grid grid-cols-2 gap-x-3 gap-y-2">
            {acciones.map((accion) => (
              <label key={accion} className="flex items-center gap-2 text-sm">
                <Checkbox
                  checked={draft.accion.includes(accion)}
                  onCheckedChange={(checked) => toggleAccion(accion, checked)}
                />
                {BITACORA_ACCIONES[accion]}
              </label>
            ))}
          </MarcoOpciones>
        </div>
      </SearchQueryBar>
      </div>
    </div>
  )
}

export function Combo({
  id,
  label,
  options,
  value,
  onChange,
  obligatorio,
  todos = "Todos",
  disabled,
}: {
  id: string
  label: string
  options: { value: string; label: string }[]
  value: string
  onChange: (value: string) => void
  obligatorio?: boolean
  todos?: string
  disabled?: boolean
}) {
  // Un obligatorio no ofrece "Todos": se cambia, pero no se quita.
  const items = obligatorio ? options : [{ value: "", label: todos }, ...options]
  return (
    <Field orientation="vertical" variant="outlined" className="gap-2">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <ComboboxField
        items={Object.fromEntries(items.map((item) => [item.value, item.label]))}
        value={value}
        onValueChange={(next) => onChange(next ?? "")}
        disabled={disabled}
      >
        <ComboboxFieldTrigger id={id} size="sm" className="w-full" disabled={disabled}>
          <ComboboxFieldValue placeholder={todos} />
        </ComboboxFieldTrigger>
        <ComboboxFieldContent>
          {items.map((item) => (
            <ComboboxFieldItem key={item.value} value={item.value}>
              {item.label}
            </ComboboxFieldItem>
          ))}
        </ComboboxFieldContent>
      </ComboboxField>
    </Field>
  )
}
