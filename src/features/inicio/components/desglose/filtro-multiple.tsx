import { useState } from "react"

import { ChipsSeleccion } from "@/components/chips-seleccion"
import { SearchQueryBar } from "@/components/search/search-query-bar"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldLabel } from "@/components/ui/field"
import { CaretDownIcon } from "@/components/ui/icons"
import { inputTriggerVariants, inputVariants } from "@/components/ui/input"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"

import type { OpcionFiltro } from "@/features/inicio/api/types/inicio"

const normalizar = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()

interface FiltroMultipleProps {
  id: string
  rotulo: string
  opciones: OpcionFiltro[]
  valor: number[]
  onChange: (valor: number[]) => void
  /** Texto sin elección: «Todos» en filtros opcionales; en los obligatorios, la invitación a elegir. */
  vacio?: string
  /** Marca el campo como obligatorio con el `*` rojo. */
  obligatorio?: boolean
}

/**
 * Filtro de selección múltiple del desglose (H.1.IND.1e). Lo elegido se ve como chips con su «×» y «+N» para lo que
 * no cabe (`ChipsSeleccion`, CLAUDE.md §13); sin elegir, «Todos». Con más de 8 opciones suma el buscador común y
 * «Seleccionar todos». Se aplica al cambiar (no hay botón Buscar).
 */
export function FiltroMultiple({ id, rotulo, opciones, valor, onChange, vacio = "Todos", obligatorio }: FiltroMultipleProps) {
  const [texto, setTexto] = useState("")
  const largo = opciones.length > 8
  const visibles = largo && texto ? opciones.filter((o) => normalizar(o.nombre).includes(normalizar(texto))) : opciones
  const todos = opciones.length > 0 && valor.length === opciones.length
  const nombre = new Map(opciones.map((o) => [o.id, o.nombre]))
  const toggle = (opcion: number) =>
    onChange(valor.includes(opcion) ? valor.filter((v) => v !== opcion) : [...valor, opcion])

  return (
    <Field variant="outlined" className="w-full sm:w-auto sm:min-w-40 sm:flex-1">
      <FieldLabel htmlFor={id}>
        {rotulo}
        {obligatorio && <span className="text-destructive"> *</span>}
      </FieldLabel>
      <Popover onOpenChange={(abierto) => !abierto && setTexto("")}>
        <div
          className={cn(
            inputVariants({ variant: "outlined" }),
            inputTriggerVariants({ variant: "outlined" }),
            "relative flex h-auto min-h-10 items-center gap-2 text-left",
          )}
        >
          <PopoverTrigger
            render={
              <button
                id={id}
                type="button"
                aria-label={`${rotulo}: ${valor.length === 0 ? vacio : `${valor.length} elegidos`}`}
                className="absolute inset-0 z-0 cursor-pointer bg-transparent outline-none"
              />
            }
          />
          {valor.length === 0 ? (
            <span className="pointer-events-none relative z-10 flex-1">{vacio}</span>
          ) : (
            <ChipsSeleccion
              className="relative z-10 min-w-0 flex-1"
              elementos={valor.map((v) => ({ id: v, label: nombre.get(v) ?? String(v) }))}
              onQuitar={toggle}
            />
          )}
          <CaretDownIcon className="pointer-events-none relative z-10 size-5 shrink-0 text-muted-foreground" />
        </div>
        <PopoverContent align="start" className="flex w-80 flex-col gap-2 p-2">
          {largo && (
            <>
              <SearchQueryBar
                id={`${id}-buscar`}
                label={`Buscar en ${rotulo.toLowerCase()}`}
                placeholder={`Buscar en ${rotulo.toLowerCase()}`}
                value={texto}
                onValueChange={setTexto}
                onClearAll={() => setTexto("")}
                activeFilterCount={0}
                className="sm:w-full"
              />
              <label className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm font-medium hover:bg-primary-22">
                <Checkbox checked={todos} onCheckedChange={() => onChange(todos ? [] : opciones.map((o) => o.id))} />
                Seleccionar todos
              </label>
            </>
          )}
          <ul className="max-h-64 overflow-y-auto">
            {visibles.map((o) => (
              <li key={o.id}>
                <label className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm hover:bg-primary-22">
                  <Checkbox checked={valor.includes(o.id)} onCheckedChange={() => toggle(o.id)} />
                  {o.nombre}
                </label>
              </li>
            ))}
            {visibles.length === 0 && <li className="px-2 py-1.5 text-sm text-muted-foreground">Sin coincidencias.</li>}
          </ul>
        </PopoverContent>
      </Popover>
    </Field>
  )
}
