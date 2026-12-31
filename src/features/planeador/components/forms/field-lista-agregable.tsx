import { useState } from "react"

import { Button } from "@/components/ui/button"
import { FieldDescription, FieldError, FieldSet } from "@/components/ui/field"
import { CharacterCounter } from "@/components/ui/character-counter"
import { Input, inputVariants } from "@/components/ui/input"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { ControlPointIcon, RemoveCircleOutlineIcon } from "@/components/ui/icons"
import { cn } from "@/lib/utils"

/**
 * Las filas ya agregadas son el MISMO input `outlined` que el campo con el
 * que se agregan, no una imitación: sale de `inputVariants`, la fuente que
 * ya usa `<Input variant="outlined">`. Antes cada fila re-derivaba ese
 * aspecto a mano (`rounded-md border-input px-2 py-1`) encima de un
 * `InputGroup` que viene subrayado (`rounded-none border-b-input`), así que
 * peleaba contra dos defaults y se iba separando del original.
 *
 * Lo único que se agrega son las reglas de foco en `has-[…]`: el foco lo
 * recibe el input de adentro, no el grupo, y el `focus-visible:` de
 * `inputVariants` solo reacciona al elemento que lo lleva puesto.
 */
const FILA_OUTLINED = cn(
  inputVariants({ variant: "outlined" }),
  // El alto y el padding vertical los pone el input de adentro, que ya es
  // `h-10 py-2`: dejar también los del grupo lo desbordaría.
  "py-0",
  "has-[[data-slot=input-group-control]:focus-visible]:border-ring has-[[data-slot=input-group-control]:focus-visible]:ring-2 has-[[data-slot=input-group-control]:focus-visible]:ring-ring/20",
)

interface ListaAgregableFieldProps {
  label: string
  items: string[]
  onChange: (items: string[]) => void
  placeholder?: string
  /** Máximo por ítem; se muestra como contador en cada fila. */
  maxLength?: number
  /** Error ya "visible" de cada fila. */
  errorDe?: (index: number) => string | undefined
}

/**
 * Lista de texto libre que se arma de a un ítem por vez: el input de abajo
 * agrega (Enter o el botón "+" del título) en vez de guardar todo como un
 * solo texto separado por coma. Mismo idioma que "Materiales de apoyo" en
 * `form-editar-actividad.tsx`: título + botón "+" en la misma fila, el input
 * abajo es `outline` simple (sin el label flotando encima del borde) — no un
 * `Field variant="outlined"`.
 *
 * Cada ítem ya agregado aparece como su propia fila, pero NO como texto
 * estático: es otro `InputGroup` editable (con su botón de eliminar
 * adentro), para que corregir un ítem sea escribir encima en vez de
 * borrarlo y volver a tipearlo entero.
 *
 * Mismo widget para "Contenidos"/"Objetivos" en `CrearUnidadPopover` (el
 * popover de alta rápida desde el form de Actividad) y en
 * `UnidadInfoGeneralFields` (páginas de alta/edición de la unidad), para
 * que las tres pantallas se comporten igual.
 */
export function ListaAgregableField({
  label,
  items,
  onChange,
  placeholder = "Agregar",
  maxLength = 50,
  errorDe,
}: ListaAgregableFieldProps) {
  const [draft, setDraft] = useState("")

  function agregar() {
    const value = draft.trim()
    if (!value) return
    onChange([...items, value])
    setDraft("")
  }

  function quitar(index: number) {
    onChange(items.filter((_, i) => i !== index))
  }

  function editar(index: number, value: string) {
    onChange(items.map((item, i) => (i === index ? value : item)))
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-sm font-semibold">{label}</h4>
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                variant="fill"
                color="primary"
                size="icon-sm"
                aria-label={`Agregar a "${label}"`}
                disabled={!draft.trim()}
                onClick={agregar}
              />
            }
          >
            <ControlPointIcon />
          </TooltipTrigger>
          <TooltipContent>{`Agregar a "${label}"`}</TooltipContent>
        </Tooltip>
      </div>

      <Input
        variant="outlined"
        placeholder={placeholder}
        maxLength={maxLength}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault()
            agregar()
          }
        }}
        // Sin esto, un texto tipeado que ni se confirma con Enter ni con el
        // "+" se pierde en silencio: es un estado local (`draft`) que
        // "Guardar" (afuera de este componente) no conoce. Salir del campo
        // (click en otro lado, tab, o el propio "Guardar") lo confirma
        // igual que Enter, sin exigir un paso extra.
        onBlur={agregar}
      />

      {items.length > 0 && (
        <ul className="flex flex-col gap-1.5">
          {items.map((item, index) => {
            const error = errorDe?.(index)
            return (
            <li key={index}>
              {/* Mismo `InputGroup` "outlined" que Correo/Contraseña del
                  login (`form-login.tsx`): borde completo + anillo de foco
                  en las 4 esquinas, no el `border-b-input` (subrayado) que
                  trae `InputGroup` por default — acá no hay label
                  flotando arriba, así que sin este override se veía como un
                  campo "estándar" (subrayado apenas visible) en vez de un
                  campo con caja propia como el resto del form. */}
              <InputGroup className={cn(FILA_OUTLINED, "bg-card", error && "border-red hover:border-red")}>
                <InputGroupInput placeholder="Agregar"
                  aria-label={`Editar ítem ${index + 1} de "${label}"`}
                  aria-invalid={Boolean(error) || undefined}
                  maxLength={maxLength}
                  value={item}
                  onChange={(e) => editar(index, e.target.value)}
                />
                <InputGroupAddon align="inline-end">
                  <Tooltip>
                    <TooltipTrigger
                      render={
                        <InputGroupButton
                          size="icon-sm"
                          variant="ghost"
                          color="neutral"
                          aria-label={`Quitar "${item}"`}
                          onClick={() => quitar(index)}
                        />
                      }
                    >
                      <RemoveCircleOutlineIcon />
                    </TooltipTrigger>
                    <TooltipContent>{`Quitar "${item}"`}</TooltipContent>
                  </Tooltip>
                </InputGroupAddon>
              </InputGroup>
              <CharacterCounter value={item} max={maxLength} />
              <FieldError>{error}</FieldError>
            </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

interface ListaAgregableCajaProps {
  title: string
  description?: string
  /** Encabezado de la única columna de la caja (ej. "OBJETIVO",
   *  "CONTENIDO (COMPONENTE)") — mayúsculas vía CSS, no hace falta pasarlo
   *  así. */
  columnLabel: string
  items: string[]
  onChange: (items: string[]) => void
  placeholder?: string
  /** Deshabilita el input de alta y las filas ya agregadas (editar/quitar)
   *  — mismo criterio que `disabled` en `ListaAgregableCajaSelect`. */
  disabled?: boolean
  /** Máximo por ítem; se muestra como contador en cada fila. */
  maxLength?: number
  /** Id del input de cada fila (para enfocar el primer error al guardar). */
  itemId?: (index: number) => string
  /** Error ya "visible" de cada fila (el form decide si está tocada). */
  errorDe?: (index: number) => string | undefined
  onItemBlur?: (index: number) => void
}

/**
 * Variante "caja" del mismo widget de arriba: título + descripción afuera,
 * un bloque con borde que solo tiene el encabezado de columna y los ítems
 * ya agregados —cada uno es un `InputGroup` editable con su botón de
 * eliminar, igual que en `ListaAgregableField`, no texto estático—, y el
 * input de alta AFUERA de esa caja, en su propia fila — no como última fila
 * dentro del borde: el input es para cargar el próximo ítem, no uno ya
 * guardado, así que no pertenece visualmente a la lista.
 *
 * El botón "Agregar…" al lado del input solo aparece con texto tipeado
 * (mismo criterio que "Vincular" en `dialog-agregar-actividad.tsx`): un
 * botón siempre visible pero deshabilitado invita a completar el resto del
 * form primero, cuando acá alcanza con escribir y confirmar. Enter hace lo
 * mismo sin necesidad del botón.
 *
 * Es lo que usan las páginas de alta/edición de unidad
 * (`UnidadInfoGeneralFields`) para "Objetivos"/"Contenidos" —
 * `ListaAgregableField` (arriba) es la variante compacta que usa
 * `CrearUnidadPopover`, con título y botón "+" en la misma fila; acá el
 * mockup de la página completa pide la lista en su propia caja.
 */
export function ListaAgregableCaja({
  title,
  description,
  columnLabel,
  items,
  onChange,
  placeholder = "Agregar",
  disabled = false,
  maxLength = 50,
  itemId,
  errorDe,
  onItemBlur,
}: ListaAgregableCajaProps) {
  const [draft, setDraft] = useState("")

  function agregar() {
    const value = draft.trim()
    if (!value) return
    onChange([...items, value])
    setDraft("")
  }

  function quitar(index: number) {
    onChange(items.filter((_, i) => i !== index))
  }

  function editar(index: number, value: string) {
    onChange(items.map((item, i) => (i === index ? value : item)))
  }

  return (
    <FieldSet className="gap-2">
      {/* `<legend>` a mano, no `FieldLegend`: esa lleva `text-xs uppercase`
          fijos vía `data-[variant=legend]:text-xs` en la clase base, y ese
          selector con modificador gana en el cascade sobre un `text-base`
          pasado por `className` (tailwind-merge no los ve como el mismo
          slot y no dedupea) — el título quedaba chico y en mayúscula pase
          lo que pase se le pasara por className. Acá el título necesita
          verse como título de sección, no como el label chico de un
          field. */}
      <legend className="mb-0 text-base font-semibold">{title}</legend>
      {description && <FieldDescription>{description}</FieldDescription>}

      <div className="rounded-md border">
        <p
          className={cn(
            "text-muted-foreground px-3 py-2 text-xs font-semibold tracking-wide uppercase",
            items.length > 0 && "border-b",
          )}
        >
          {columnLabel}
        </p>
        {items.length > 0 && (
          // Sin `divide-y`: cada fila ya trae su propia caja completa (ver
          // el comentario de arriba), así que una línea divisoria extra
          // entre cajas solo agregaba ruido visual pegado a sus bordes.
          <ul className="flex flex-col gap-1.5 p-1.5">
            {items.map((item, index) => {
              const error = errorDe?.(index)
              return (
              <li key={index}>
                <InputGroup className={cn(FILA_OUTLINED, error && "border-red hover:border-red")}>
                  <InputGroupInput placeholder="Agregar"
                    id={itemId?.(index)}
                    aria-label={`Editar ${columnLabel.toLowerCase()} ${index + 1}`}
                    aria-invalid={Boolean(error) || undefined}
                    maxLength={maxLength}
                    value={item}
                    onChange={(e) => editar(index, e.target.value)}
                    onBlur={() => onItemBlur?.(index)}
                    disabled={disabled}
                  />
                  <InputGroupAddon align="inline-end">
                    <Tooltip>
                      <TooltipTrigger
                        render={
                          <InputGroupButton
                            size="icon-sm"
                            variant="ghost"
                            color="neutral"
                            aria-label={`Quitar "${item}"`}
                            onClick={() => quitar(index)}
                            disabled={disabled}
                          />
                        }
                      >
                        <RemoveCircleOutlineIcon />
                      </TooltipTrigger>
                      <TooltipContent>{`Quitar "${item}"`}</TooltipContent>
                    </Tooltip>
                  </InputGroupAddon>
                </InputGroup>
                <CharacterCounter value={item} max={maxLength} />
                <FieldError>{error}</FieldError>
              </li>
              )
            })}
          </ul>
        )}
      </div>

      <div className="flex items-start gap-2">
        <Input
          variant="outlined"
          className="flex-1"
          placeholder={placeholder}
          maxLength={maxLength}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault()
              agregar()
            }
          }}
          // Mismo motivo que en `ListaAgregableField`: sin esto, tipear y
          // pasar a "Guardar" sin pasar por Enter o el botón "Agregar…"
          // perdía el texto en silencio.
          onBlur={agregar}
          disabled={disabled}
          aria-label={placeholder}
        />
        {draft.trim() && (
          <Button
            type="button"
            variant="fill"
            color="primary"
            size="default"
            onClick={agregar}
            disabled={disabled}
          >
            <ControlPointIcon data-icon="inline-start" />
            Agregar {columnLabel.toLowerCase()}
          </Button>
        )}
      </div>
    </FieldSet>
  )
}

export interface ContenidoSeccion {
  titulo?: string
  descripcion: string
}

interface ContenidosCajaProps {
  title: string
  description?: string
  items: ContenidoSeccion[]
  onChange: (items: ContenidoSeccion[]) => void
  disabled?: boolean
  /** Error ya "visible" del título o la descripción de cada sección. */
  errorDe?: (index: number, parte: "titulo" | "descripcion") => string | undefined
  onItemBlur?: (index: number, parte: "titulo" | "descripcion") => void
}

// Mismos máximos que el back (`fn_unidad_validar_textos`, sso V492.1).
const SECCION_TITULO_MAX = 200
const SECCION_DESCRIPCION_MAX = 500

/**
 * Variante de `ListaAgregableCaja` para "Estructura de la Unidad/Proyecto"
 * (antes "Contenidos" a secas, §4): cada sección tiene un Título opcional
 * además de la Descripción — por eso no reusa `ListaAgregableCaja` (esa es
 * genérica `string[]`, la sigue usando "Objetivos" sin cambios).
 *
 * El Título es opcional por fila en la UI, pero el backend real
 * (`fn_unidad_validar_contenidos_titulos`, sso V492) es TODO O NADA para
 * `CONTENIDOS_TITULOS`: si se manda, tiene que traer un título no vacío por
 * CADA sección, en la misma posición que `CONTENIDOS` — no admite mezclar
 * secciones con título y sin título en el mismo guardado. Por eso el
 * armado del body (`update-unidad.ts`/`create-unidad.ts`) solo manda
 * `CONTENIDOS_TITULOS` cuando TODAS las secciones ya tienen uno; mientras
 * falte alguno, los títulos tipeados quedan en el borrador sin perderse,
 * pero no se persisten todavía — evita bloquear el guardado de la
 * Descripción (el dato principal) por un título a medio completar.
 */
export function ContenidosCaja({
  title,
  description,
  items,
  onChange,
  disabled = false,
  errorDe,
  onItemBlur,
}: ContenidosCajaProps) {
  const [draftTitulo, setDraftTitulo] = useState("")
  const [draftDescripcion, setDraftDescripcion] = useState("")

  function agregar() {
    const descripcion = draftDescripcion.trim()
    if (!descripcion) return
    onChange([...items, { titulo: draftTitulo.trim() || undefined, descripcion }])
    setDraftTitulo("")
    setDraftDescripcion("")
  }

  function quitar(index: number) {
    onChange(items.filter((_, i) => i !== index))
  }

  function editar(index: number, next: Partial<ContenidoSeccion>) {
    onChange(items.map((item, i) => (i === index ? { ...item, ...next } : item)))
  }

  return (
    <FieldSet className="gap-2">
      <legend className="mb-0 text-base font-semibold">{title}</legend>
      {description && <FieldDescription>{description}</FieldDescription>}

      {items.length > 0 && (
        <ul className="flex flex-col gap-2">
          {items.map((item, index) => {
            const errorTitulo = errorDe?.(index, "titulo")
            const errorDescripcion = errorDe?.(index, "descripcion")
            return (
            <li key={index} className="flex flex-col gap-1.5 rounded-md border bg-card p-3">
              <div className="flex items-center gap-2">
                <Input
                  variant="outlined"
                  className="flex-1"
                  id={`unidad-seccion-${index}-titulo`}
                  placeholder="Título de la sección"
                  maxLength={SECCION_TITULO_MAX}
                  value={item.titulo ?? ""}
                  onChange={(e) => editar(index, { titulo: e.target.value || undefined })}
                  onBlur={() => onItemBlur?.(index, "titulo")}
                  disabled={disabled}
                  aria-invalid={Boolean(errorTitulo) || undefined}
                  aria-label={`Título de la sección ${index + 1}`}
                />
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <Button
                        type="button"
                        variant="ghost"
                        color="neutral"
                        size="icon-sm"
                        aria-label={`Quitar sección ${index + 1}`}
                        onClick={() => quitar(index)}
                        disabled={disabled}
                      />
                    }
                  >
                    <RemoveCircleOutlineIcon />
                  </TooltipTrigger>
                  <TooltipContent>{`Quitar sección ${index + 1}`}</TooltipContent>
                </Tooltip>
              </div>
              <CharacterCounter value={item.titulo ?? ""} max={SECCION_TITULO_MAX} />
              <FieldError>{errorTitulo}</FieldError>
              <Input
                variant="outlined"
                id={`unidad-seccion-${index}-descripcion`}
                placeholder="Descripción de la sección"
                maxLength={SECCION_DESCRIPCION_MAX}
                value={item.descripcion}
                onChange={(e) => editar(index, { descripcion: e.target.value })}
                onBlur={() => onItemBlur?.(index, "descripcion")}
                disabled={disabled}
                aria-invalid={Boolean(errorDescripcion) || undefined}
                aria-label={`Descripción de la sección ${index + 1}`}
              />
              <CharacterCounter value={item.descripcion ?? ""} max={SECCION_DESCRIPCION_MAX} />
              <FieldError>{errorDescripcion}</FieldError>
            </li>
            )
          })}
        </ul>
      )}

      <div className="flex flex-col gap-1.5 rounded-md border border-dashed p-3">
        <Input
          variant="outlined"
          placeholder="Título de la sección"
          maxLength={SECCION_TITULO_MAX}
          value={draftTitulo}
          onChange={(e) => setDraftTitulo(e.target.value)}
          disabled={disabled}
          aria-label="Título de la nueva sección"
        />
        <div className="flex items-start gap-2">
          <Input
            variant="outlined"
            className="flex-1"
            placeholder="Descripción de la sección"
            maxLength={SECCION_DESCRIPCION_MAX}
            aria-label="Descripción de la nueva sección"
            value={draftDescripcion}
            onChange={(e) => setDraftDescripcion(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault()
                agregar()
              }
            }}
            onBlur={agregar}
            disabled={disabled}
          />
          {draftDescripcion.trim() && (
            <Button type="button" variant="fill" color="primary" size="default" onClick={agregar} disabled={disabled}>
              <ControlPointIcon data-icon="inline-start" />
              Agregar sección
            </Button>
          )}
        </div>
      </div>
    </FieldSet>
  )
}

/** Opción con id real — a diferencia de `ListaAgregableCaja` (texto libre),
 *  acá el catálogo importa por su `id` (lo que el backend real espera
 *  mandar, ej. `ENUNCIADOS: [ids]`), no solo por su texto. */
export interface ListaAgregableOpcion {
  id: number
  text: string
}

interface ListaAgregableCajaSelectProps {
  title: string
  description?: string
  /** Encabezado de la única columna de la caja (ej. "ENUNCIADOS"). */
  columnLabel: string
  items: ListaAgregableOpcion[]
  /** Opciones que puede ofrecer el `<Select>` de abajo (ya sin las que
   *  están en `items` — ver `disponibles` acá adentro). */
  options: ListaAgregableOpcion[]
  onChange: (items: ListaAgregableOpcion[]) => void
  /** El `<Select>` se deshabilita mientras esto sea `true` —falta elegir
   *  lo que determina las `options` (acá, el Grado de la unidad)—, no
   *  tiene sentido dejarlo tocar antes de eso. */
  disabled?: boolean
  /** Mientras las `options` todavía se están trayendo (ver
   *  `useEnunciadosDbaQuery`), el trigger queda deshabilitado y muestra
   *  "Cargando…" en vez del placeholder normal. */
  isPending?: boolean
  placeholder?: string
  /** Id de la caja (para enfocar su error). */
  id?: string
  error?: string
}

/**
 * Misma "caja" que `ListaAgregableCaja` (título + descripción afuera, caja
 * con encabezado de columna + ítems ya agregados), pero el alta es por
 * `<Select>` en vez de texto libre + botón: los ítems posibles no son lo
 * que el docente tipee, sino un catálogo acotado (ej. los enunciados de DBA
 * que le corresponden al Grado de la unidad, ver `useEnunciadosDbaQuery`).
 * Elegir una opción la agrega de una —no hace falta un botón "Agregar"
 * aparte— y esa opción desaparece de la lista para no ofrecer duplicados.
 *
 * Trabaja con `{id, text}` y no `string[]` porque el `id` es lo que el
 * backend real necesita de vuelta (`ENUNCIADOS: [ids]`) — el texto solo
 * sirve para mostrarlo.
 */
export function ListaAgregableCajaSelect({
  title,
  description,
  columnLabel,
  items,
  options,
  onChange,
  disabled = false,
  isPending = false,
  placeholder = "Seleccione",
  id,
  error,
}: ListaAgregableCajaSelectProps) {
  const disponibles = options.filter((option) => !items.some((item) => item.id === option.id))

  function quitar(index: number) {
    onChange(items.filter((_, i) => i !== index))
  }

  return (
    <FieldSet className="gap-2" id={id} tabIndex={-1}>
      <legend className="mb-0 text-base font-semibold">{title}</legend>
      {description && <FieldDescription>{description}</FieldDescription>}
      {error && (
        <p role="alert" className="text-red text-sm">
          {error}
        </p>
      )}

      <div className="rounded-md border">
        <p
          className={cn(
            "text-muted-foreground px-3 py-2 text-xs font-semibold tracking-wide uppercase",
            items.length > 0 && "border-b",
          )}
        >
          {columnLabel}
        </p>
        {items.length > 0 && (
          <ul className="divide-y">
            {items.map((item, index) => (
              <li
                key={item.id}
                className="group/item flex items-center justify-between gap-2 px-3 py-2 text-sm"
              >
                <span className="min-w-0 break-words">{item.text}</span>
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <Button
                        type="button"
                        variant="ghost"
                        color="neutral"
                        size="icon-sm"
                        aria-label={`Quitar "${item.text}"`}
                        className="opacity-0 transition-opacity group-hover/item:opacity-100 group-focus-within/item:opacity-100"
                        onClick={() => quitar(index)}
                      />
                    }
                  >
                    <RemoveCircleOutlineIcon />
                  </TooltipTrigger>
                  <TooltipContent>{`Quitar "${item.text}"`}</TooltipContent>
                </Tooltip>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Select
        // Sin `value` propio: apenas se elige una opción se agrega a
        // `items` y la opción misma sale de `disponibles` (el `<Select>`
        // no "recuerda" la última elegida, cada apertura arranca en el
        // placeholder — es un alta, no una edición de un campo único).
        value=""
        onValueChange={(value) => {
          const elegido = disponibles.find((option) => String(option.id) === value)
          if (elegido) onChange([...items, elegido])
        }}
        disabled={disabled || isPending || disponibles.length === 0}
      >
        {/* `variant="outlined"` a mano: este `<Select>` no vive dentro de
            un `Field variant="outlined"` (no hace falta un label flotando
            arriba, es un selector de alta, no un campo con nombre propio)
            así que sin esto caía al default "standard" (subrayado) en vez
            del borde completo que tienen el resto de los controles del
            form. */}
        <SelectTrigger variant="outlined">
          <SelectValue placeholder={isPending ? "Cargando…" : placeholder} />
        </SelectTrigger>
        <SelectContent>
          {disponibles.map((option) => (
            <SelectItem key={option.id} value={String(option.id)}>
              {option.text}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </FieldSet>
  )
}
