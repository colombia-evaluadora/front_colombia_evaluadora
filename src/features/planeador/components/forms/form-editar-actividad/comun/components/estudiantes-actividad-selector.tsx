import { useCallback, useId, useMemo, useState } from "react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { ChipsSeleccion } from "@/components/chips-seleccion"
import { CaretDownIcon, MagnifyingGlassIcon } from "@/components/ui/icons"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"

export type TonoEtiquetaEstudiante = "warning" | "muted" | "info" | "success" | "destructive"

export interface OpcionEstudiante {
  /** `PK_TMATRICULA`. */
  id: number
  nombre: string
  grupoId?: number
  /** Etiqueta del grupo (solo se muestra con más de un grupo). */
  grupo?: string
  /** Etiquetas de estado (Debe nivelar, Aprobatoria…), a la derecha de la fila. */
  etiquetas?: { texto: string; tono: TonoEtiquetaEstudiante }[]
  /** Texto previo a las etiquetas (p. ej. «Nota final 5,4»). */
  detalle?: string
  /** Sin marcar y sin poder marcarse (Regla 97, reprobada por inasistencia…). */
  deshabilitado?: boolean
  /** Por qué no se puede elegir; sale como tooltip nativo. */
  motivo?: string
  /** Siempre elegido y no editable (los estudiantes de una réplica son todos los del grupo). */
  fijo?: boolean
}

/** Sin tildes y en minúscula, para que «ruiz gomez» encuentre «Ruiz Gómez». */
function normalizar(texto: string): string {
  return texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase()
}

/**
 * Selección de «Estudiantes» del Bloque 1 con el aspecto del prototipo: buscador, filtro por grupo,
 * Todos/Ninguno y contador «N de M seleccionados».
 *
 * - `modo="chips"`: los elegidos como chips con «×» y la lista de estudiantes se abre al buscar (FRM.1, FRM.2, FRM.8).
 * - `modo="lista"`: la lista de checkboxes en dos columnas, siempre visible, con las etiquetas de estado de
 *   cada estudiante (Nivelación de período y Habilitación: FRM.3 y FRM.4).
 *
 * No sabe de `asignarTodoElGrupo`: recibe y devuelve ids de matrícula; el Bloque 1 traduce.
 */
export function EstudiantesActividadSelector({
  id,
  opciones,
  seleccionados,
  onChange,
  modo,
  grupos,
  textoPorDefecto,
  mostrarTextoPorDefectoSiTodos = false,
  disabled = false,
  invalid = false,
  isPending = false,
  placeholder = "Buscar estudiante",
  permitirTodos = true,
}: {
  id?: string
  opciones: OpcionEstudiante[]
  seleccionados: number[]
  onChange: (ids: number[]) => void
  modo: "chips" | "lista"
  /** Con más de uno aparece el filtro «Todos los grupos». */
  grupos?: { id: number; nombre: string }[]
  /** Complemento del contador cuando están todos: «por defecto, todos los estudiantes del grupo». */
  textoPorDefecto?: string
  mostrarTextoPorDefectoSiTodos?: boolean
  disabled?: boolean
  invalid?: boolean
  isPending?: boolean
  placeholder?: string
  /** Sin «Todos» ni «Ninguno»: cada estudiante se marca uno a uno (Bloque 6). */
  permitirTodos?: boolean
}) {
  const baseId = useId()
  const [busqueda, setBusqueda] = useState("")
  const [grupoFiltro, setGrupoFiltro] = useState<string>("__todos__")
  const [abierto, setAbierto] = useState(false)

  const fijos = useMemo(() => opciones.filter((o) => o.fijo).map((o) => o.id), [opciones])
  const elegidos = useMemo(() => new Set([...seleccionados, ...fijos]), [seleccionados, fijos])
  const porId = useMemo(() => new Map(opciones.map((o) => [o.id, o])), [opciones])

  const visibles = useMemo(() => {
    const q = normalizar(busqueda.trim())
    return opciones.filter(
      (o) =>
        (grupoFiltro === "__todos__" || String(o.grupoId) === grupoFiltro) &&
        (q === "" || normalizar(o.nombre).includes(q)),
    )
  }, [opciones, busqueda, grupoFiltro])

  const conGrupos = (grupos?.length ?? 0) > 1
  const etiquetaDe = useCallback(
    (o: OpcionEstudiante) => (conGrupos && o.grupo ? `${o.nombre} · ${o.grupo}` : o.nombre),
    [conGrupos],
  )

  const alternar = useCallback(
    (opcion: OpcionEstudiante) => {
      if (opcion.fijo || opcion.deshabilitado || disabled) return
      onChange(
        seleccionados.includes(opcion.id) ? seleccionados.filter((x) => x !== opcion.id) : [...seleccionados, opcion.id],
      )
    },
    [onChange, seleccionados, disabled],
  )

  function elegirTodos() {
    const habilitados = opciones
      .filter((o) => !o.fijo && !o.deshabilitado && (grupoFiltro === "__todos__" || String(o.grupoId) === grupoFiltro))
      .map((o) => o.id)
    onChange([...new Set([...seleccionados, ...habilitados])])
  }

  function elegirNinguno() {
    const quitar = new Set(
      opciones.filter((o) => grupoFiltro === "__todos__" || String(o.grupoId) === grupoFiltro).map((o) => o.id),
    )
    onChange(seleccionados.filter((x) => !quitar.has(x)))
  }

  if (isPending) {
    return (
      <div className="flex flex-col gap-2" aria-busy="true">
        <Skeleton className="h-20 w-full rounded-md" />
        <Skeleton className="h-4 w-56 rounded-xs" />
      </div>
    )
  }

  const total = opciones.length
  const marcados = opciones.filter((o) => elegidos.has(o.id)).length
  const todos = total > 0 && marcados === total
  const listaVisible = modo === "lista" || abierto || busqueda !== ""

  const resumen = `${marcados} de ${total} seleccionados${
    mostrarTextoPorDefectoSiTodos && todos && textoPorDefecto ? ` · ${textoPorDefecto}` : ""
  }`

  return (
    <div className="flex flex-col gap-2">
      <div
        aria-invalid={invalid || undefined}
        data-invalid={invalid || undefined}
        className={cn(
          "flex flex-col rounded-md border border-input",
          invalid && "border-red",
          disabled && "bg-muted/50 opacity-70",
        )}
      >
        {modo === "chips" && elegidos.size > 0 && (
          <div className="flex items-center gap-1 px-2 pt-2">
            <ChipsSeleccion
              elementos={[...elegidos]
                .slice(0, 200)
                .map((x) => ({
                  id: x,
                  label: porId.get(x) ? etiquetaDe(porId.get(x)!) : `Matrícula ${x}`,
                  etiqueta: porId.get(x)?.etiquetas?.[0],
                }))}
              deshabilitado={disabled}
              onQuitar={(x) => alternar(porId.get(x) ?? { id: x, nombre: "" })}
              className="max-w-full"
            />
          </div>
        )}
        <div className="flex items-center gap-2 px-3">
          <MagnifyingGlassIcon className="text-muted-foreground size-4 shrink-0" aria-hidden />
          <Input
            id={id ?? `${baseId}-buscar`}
            type="search"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            onFocus={() => setAbierto(true)}
            placeholder={placeholder}
            aria-label="Buscar estudiante"
            disabled={disabled}
            className="h-10 border-0 bg-transparent px-0 shadow-none focus-visible:ring-0"
          />
          {modo === "chips" && (
            <button
              type="button"
              aria-label={listaVisible ? "Ocultar la lista de estudiantes" : "Mostrar la lista de estudiantes"}
              aria-expanded={listaVisible}
              onClick={() => {
                setAbierto((a) => !a)
                if (busqueda !== "") setBusqueda("")
              }}
              disabled={disabled}
              className="text-muted-foreground inline-flex cursor-pointer disabled:cursor-not-allowed"
            >
              <CaretDownIcon className={cn("size-5 transition-transform motion-reduce:transition-none", listaVisible && "rotate-180")} />
            </button>
          )}
        </div>
        {listaVisible && (
          <ul
            className="grid max-h-56 gap-x-6 gap-y-1 overflow-y-auto border-t px-3 py-2 sm:grid-cols-2"
            aria-label="Estudiantes"
          >
            {visibles.length === 0 ? (
              <li className="text-muted-foreground col-span-full py-2 text-sm">Ningún estudiante coincide.</li>
            ) : (
              visibles.map((o) => {
                const bloqueada = o.fijo || o.deshabilitado || disabled
                return (
                  <li key={o.id} title={o.motivo}>
                    <label
                      className={cn(
                        "flex items-center gap-2 py-1 text-sm",
                        bloqueada ? "text-muted-foreground cursor-not-allowed" : "cursor-pointer",
                      )}
                    >
                      <Checkbox
                        checked={elegidos.has(o.id) && !o.deshabilitado}
                        disabled={bloqueada}
                        onCheckedChange={() => alternar(o)}
                      />
                      <span className="min-w-0 flex-1 truncate">{etiquetaDe(o)}</span>
                      {o.detalle && <span className="text-muted-foreground shrink-0 text-xs">{o.detalle}</span>}
                      {o.etiquetas?.map((e) => (
                        <Badge key={e.texto} variant="soft" color={e.tono} className="shrink-0 text-xs">
                          <span>{e.texto}</span>
                        </Badge>
                      ))}
                    </label>
                  </li>
                )
              })
            )}
          </ul>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-muted-foreground text-sm" aria-live="polite">
          {resumen}
        </span>
        <div className="flex items-center gap-2">
          {conGrupos && (
            <Select value={grupoFiltro} onValueChange={(v) => v && setGrupoFiltro(v)} disabled={disabled}>
              <SelectTrigger variant="outlined" className="h-8 w-auto min-w-36" aria-label="Filtrar por grupo">
                <SelectValue>
                  {(v) => (v === "__todos__" ? "Todos los grupos" : (grupos?.find((g) => String(g.id) === v)?.nombre ?? ""))}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__todos__">Todos los grupos</SelectItem>
                {grupos?.map((g) => (
                  <SelectItem key={g.id} value={String(g.id)}>
                    {g.nombre}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          {permitirTodos && (
            <>
              <Button type="button" variant="outline" color="neutral" size="sm" onClick={elegirTodos} disabled={disabled}>
                Todos
              </Button>
              <Button type="button" variant="outline" color="neutral" size="sm" onClick={elegirNinguno} disabled={disabled}>
                Ninguno
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
