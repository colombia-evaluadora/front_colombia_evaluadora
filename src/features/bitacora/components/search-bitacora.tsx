import { useState } from "react"

import { DatePicker } from "@/components/date-picker"
import { SearchQueryBar } from "@/components/search/search-query-bar"
import { optionTerm, optionsTerm, type QuerySyntax } from "@/components/search/query-syntax"
import { useQuerySearch } from "@/components/search/use-query-search"
import { MarcoOpciones } from "@/components/marco-opciones"
import { Checkbox } from "@/components/ui/checkbox"
import {
  ComboboxField,
  ComboboxFieldContent,
  ComboboxFieldItem,
  ComboboxFieldTrigger,
  ComboboxFieldValue,
} from "@/components/ui/combobox"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { formatDateValue, parseDateValue } from "@/lib/date-value"

import { useJornadasQuery } from "@/features/establishment/academic-period/api/query/catalogos-lista-valor"
import { useSedeJornadasActivasQuery } from "@/features/establishment/employees/api/query/use-sede-jornadas"
import { useEstablishmentsOptionsQuery } from "@/features/establishment/institution/api/query/use-establishments-options"

import { useBitacoraSedesQuery, type BitacoraSede } from "@/features/bitacora/api/query/use-bitacora-sedes-query"
import { useBitacoraEntidadesQuery } from "@/features/bitacora/api/query/use-bitacora-entidades-query"
import { useBitacoraEstablecimientosQuery } from "@/features/bitacora/api/query/use-bitacora-establecimientos-query"
import {
  BITACORA_ACCIONES,
  accionesDe,
  moduloConSedeJornada,
} from "@/features/bitacora/api/types/bitacora"
import { accionPorDefecto, filtrosVacios, type BitacoraFilters } from "@/features/bitacora/hooks/use-bitacora-filters"

const RANGO_INVALIDO = "La fecha Hasta no puede ser anterior a la fecha Desde."
const BUSQUEDA_MIN = 3
const BUSQUEDA_MAX = 100
const AYUDA_BUSQUEDA = "Escriba al menos 3 caracteres."
const AYUDA_MAXIMO = "Máximo 100 caracteres."

type SedeJornada = { id: number; nombre: string }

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

/** Texto libre = usuario (nombre o documento); el resto en el panel de filtros (también en el Resumen, sin Entidad). */
export function SearchBitacora(props: SearchBitacoraProps) {
  return <BuscadorRegistros {...props} />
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
  const sedesAlcance = useBitacoraSedesQuery(filters.establecimiento).data ?? []
  const sedesDraftAlcance = useBitacoraSedesQuery(draft.establecimiento).data ?? []
  const sedes = toSedes(sedesAlcance)
  const sedesDraft = toSedes(sedesDraftAlcance)
  const catalogoJornadas = toOptions(useJornadasQuery().data)
  const jornadasPorSede = useSedeJornadasActivasQuery(filters.sede ? Number(filters.sede) : null).data
  const jornadasPorSedeDraft = useSedeJornadasActivasQuery(draft.sede ? Number(draft.sede) : null).data
  // Sin sede: el Superadministrador ve el catálogo; el resto, solo las jornadas de sus sedes.
  const jornadasAlcance = jornadasDeSedes(sedesAlcance)
  const jornadasAlcanceDraft = jornadasDeSedes(sedesDraftAlcance)
  const jornadasDe = (sede: string, porSede: SedeJornada[] | undefined, alcance: SedeJornada[]) => {
    if (sede) return toJornadas(porSede)
    return esSuperAdmin ? catalogoJornadas : toJornadas(alcance)
  }
  const jornadas = jornadasDe(filters.sede, jornadasPorSede, jornadasAlcance)
  const jornadasDraft = jornadasDe(draft.sede, jornadasPorSedeDraft, jornadasAlcanceDraft)
  const toEntidades = (rows: { codigo: string; nombre: string }[] = []) =>
    rows.map((e) => ({ value: e.codigo, label: e.nombre }))
  const entidadOptions = toEntidades(useBitacoraEntidadesQuery(filters.modulo).data)
  const entidadesDraft = toEntidades(useBitacoraEntidadesQuery(draft.modulo).data)
  const acciones = accionesDe(filters.modulo)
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
  const largoBusqueda = freeText.trim().length
  const busquedaCorta = largoBusqueda > 0 && largoBusqueda < BUSQUEDA_MIN
  // Sin recortar la barra: el término `sede:(…)` puede ser largo; el límite es del texto libre.
  const ayuda = largoBusqueda > BUSQUEDA_MAX ? AYUDA_MAXIMO : busquedaCorta ? AYUDA_BUSQUEDA : null
  // Fijo para quien no es Superadministrador: el back ya lo acota a sus establecimientos.
  const establecimientosPropios = useBitacoraEstablecimientosQuery(!esSuperAdmin).data ?? []
  const nombresPropios = establecimientosPropios.map((e) => e.nombre).join(" · ")

  // Al abrir, el panel arranca con los filtros vigentes.
  function handleOpenChange(next: boolean) {
    if (next) setDraft(filters)
    setOpen(next)
  }

  const rangoInvalido = draft.desde && draft.hasta && draft.hasta < draft.desde
  const set = (patch: Partial<BitacoraFilters>) => setDraft((d) => ({ ...d, ...patch }))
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

  return (
    <div className="flex min-w-0 flex-1 flex-wrap items-end gap-3">
      <div className="flex min-w-0 flex-1 flex-col gap-2">
      <SearchQueryBar
        id="bitacora-search"
        placeholder="Buscar por usuario (nombre o documento)"
        value={search}
        onValueChange={(texto) => setSearch(texto)}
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
              label="Establecimiento *"
              options={establecimientos}
              value={draft.establecimiento}
              // Otro establecimiento, otras sedes: se quita la elegida.
              onChange={(v) => v && set({ establecimiento: v, sede: "", jornada: "" })}
              obligatorio
            />
          )}
          {!esSuperAdmin && (resumen || draft.modulo !== "ADMINISTRACION") && (
            <Combo
              id="bitacora-establecimiento"
              label="Establecimiento"
              options={nombresPropios ? [{ value: "propios", label: nombresPropios }] : []}
              value={nombresPropios ? "propios" : ""}
              onChange={() => undefined}
              obligatorio
              disabled
              todos="Cargando…"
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
      {ayuda && <FieldDescription>{ayuda}</FieldDescription>}
      </div>
    </div>
  )
}

const toJornadas = (rows: SedeJornada[] = []) => rows.map((j) => ({ value: String(j.id), label: j.nombre }))

// Jornadas de las sedes dadas, sin repetir y por nombre; llegan en cada fila de sedes, sin peticiones extra.
function jornadasDeSedes(sedes: BitacoraSede[]): SedeJornada[] {
  const unicas = new Map<number, SedeJornada>()
  for (const sede of sedes) for (const j of sede.jornadas) unicas.set(j.id, j)
  return [...unicas.values()].sort((a, b) => a.nombre.localeCompare(b.nombre))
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
