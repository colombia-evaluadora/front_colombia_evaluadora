import { useState } from "react"

import { TableScreenActions, TableScreenTitle, TableScreenToolbar } from "@/components/layout/table-screen"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { ArrowCounterClockwiseIcon } from "@/components/ui/icons"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useIsMobile } from "@/hooks/use-mobile"

import { useCatalogo } from "@/features/gestion-estudiantil/commons/api/use-catalogo"
import { ComboOpciones } from "@/features/gestion-estudiantil/commons/components/combo-opciones"
import { saludo } from "@/features/inicio/lib/formato"
import { descripcionPeriodo } from "@/features/inicio/lib/periodo-inicio"
import { searchDesdeFiltros } from "@/features/inicio/api/schema"
import { BotonFiltros } from "@/features/inicio/components/boton-filtros"
import type { ContextoInicio, FiltrosInicio, OpcionFiltro, PeriodoInicio } from "@/features/inicio/api/types/inicio"

const TODOS = "__todos__"

const horaDe = (iso: string) =>
  new Intl.DateTimeFormat("es-CO", { hour: "numeric", minute: "2-digit" }).format(new Date(iso))

interface FiltroProps {
  id: string
  rotulo: string
  todos: string
  opciones: OpcionFiltro[]
  valor: number | null
  onChange: (valor: number | null) => void
}

/** Selector de un filtro de la cabecera: «Todas»/«Todos» y las opciones del alcance de la persona. */
function Filtro({ id, rotulo, todos, opciones, valor, onChange }: FiltroProps) {
  const items = { [TODOS]: todos, ...Object.fromEntries(opciones.map((o) => [String(o.id), o.nombre])) }
  return (
    <Field variant="outlined" className="w-[calc(50%-0.5rem)] sm:w-40">
      <FieldLabel htmlFor={id}>{rotulo}</FieldLabel>
      <Select
        items={items}
        value={valor == null ? TODOS : String(valor)}
        onValueChange={(v) => onChange(v == null || v === TODOS ? null : Number(v))}
      >
        <SelectTrigger id={id}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={TODOS}>{todos}</SelectItem>
          {opciones.map((o) => (
            <SelectItem key={o.id} value={String(o.id)}>
              {o.nombre}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  )
}

/** Establecimiento: combobox ancho con búsqueda, porque los nombres son largos y pueden ser cientos. */
function FiltroEstablecimiento({ opciones, valor, onChange, todos }: Pick<FiltroProps, "opciones" | "valor" | "onChange" | "todos">) {
  return (
    <ComboOpciones
      id="inicio-establecimiento"
      label="Establecimiento"
      todos={todos}
      size="default"
      className="w-full sm:w-80"
      options={opciones.map((o) => ({ value: String(o.id), label: o.nombre }))}
      value={valor == null ? "" : String(valor)}
      onChange={(v) => onChange(v ? Number(v) : null)}
    />
  )
}

/** «Vigente», «Acumulado» y las posiciones del Período de Evaluación (lista Período del Inicio, Regla 45). */
function FiltroPeriodo({ valor, onChange }: { valor: PeriodoInicio; onChange: (v: PeriodoInicio) => void }) {
  const opciones = useCatalogo("PERIODO_INICIO")
  const items = Object.fromEntries(opciones.map((o) => [o.codigo, o.label]))
  return (
    <Field variant="outlined" className="w-[calc(50%-0.5rem)] sm:w-40">
      <FieldLabel htmlFor="inicio-periodo">Período del inicio</FieldLabel>
      <Select items={items} value={valor} onValueChange={(v) => v && onChange(v as PeriodoInicio)}>
        <SelectTrigger id="inicio-periodo">
          <SelectValue placeholder="Vigente" />
        </SelectTrigger>
        <SelectContent className="min-w-64">
          {opciones.map((o) => (
            <SelectItem key={o.codigo} value={o.codigo}>
              <span className="flex flex-col whitespace-normal">
                {o.label}
                {descripcionPeriodo(o.codigo) && <span className="text-xs text-muted-foreground">{descripcionPeriodo(o.codigo)}</span>}
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  )
}

interface CabeceraInicioProps {
  contexto: ContextoInicio
  filtros: FiltrosInicio
  onFiltrosChange: (filtros: FiltrosInicio) => void
  calculadoEn: string | null
  actualizando: boolean
  onActualizar: () => void
  /** Botón Personalizar, junto a Actualizar (Regla 49). */
  personalizar?: React.ReactNode
}

/**
 * Cabecera del Inicio: el saludo y el rol, los filtros que el rol puede usar (solo los de su alcance; todos
 * arrancan en lo vigente y en todo el alcance) y Actualizar, con la hora del último cálculo en su texto emergente.
 * Las cifras no se recalculan solas (Regla 42).
 */
export function CabeceraInicio({
  contexto,
  filtros,
  onFiltrosChange,
  calculadoEn,
  actualizando,
  onActualizar,
  personalizar,
}: CabeceraInicioProps) {
  const f = contexto.filtros
  const movil = useIsMobile()
  // En celular los filtros van plegados tras «Filtros (n)», para que las tarjetas queden a la vista.
  const [filtrosAbiertos, setFiltrosAbiertos] = useState(false)
  const aplicados = Object.values(searchDesdeFiltros(filtros)).filter((v) => v !== undefined).length
  const set = (cambio: Partial<FiltrosInicio>) => onFiltrosChange({ ...filtros, ...cambio })
  const titulo = contexto.rol === "Estudiante" ? `Hola, ${contexto.nombre.split(" ")[0]}` : saludo(contexto.nombre)
  const rol = [contexto.rol, ...contexto.designaciones].join(" · ")

  return (
    <>
      <TableScreenTitle description={`${rol} · ${contexto.ambito}`}>{titulo}</TableScreenTitle>
      <TableScreenToolbar>
      <div
        id="inicio-filtros"
        hidden={movil && !filtrosAbiertos}
        className="flex min-w-0 flex-1 flex-wrap items-end gap-4 max-md:order-last max-md:basis-full"
      >
        {f.establecimiento && (
          <FiltroEstablecimiento
            opciones={f.establecimiento}
            // Solo el Supervisor territorial consulta la configuración: sus establecimientos son los que tiene a cargo.
            todos={contexto.configuracionInicio?.corte === "CONSULTAR" ? "Todos a cargo" : "Todos"}
            valor={filtros.establecimiento}
            onChange={(v) => set({ establecimiento: v })}
          />
        )}
        {f.sede && (
          <Filtro id="inicio-sede" rotulo="Sede" todos="Todas" opciones={f.sede} valor={filtros.sede} onChange={(v) => set({ sede: v })} />
        )}
        {f.jornada && (
          <Filtro
            id="inicio-jornada"
            rotulo="Jornada"
            todos="Todas"
            opciones={f.jornada}
            valor={filtros.jornada}
            onChange={(v) => set({ jornada: v })}
          />
        )}
        {f.nivelEducativo && (
          <Filtro
            id="inicio-nivel"
            rotulo="Nivel educativo"
            todos="Todos"
            opciones={f.nivelEducativo}
            valor={filtros.nivelEducativo}
            onChange={(v) => set({ nivelEducativo: v })}
          />
        )}
        {f.gradoGrupo && (
          <Filtro
            id="inicio-grupo"
            rotulo="Grado y grupo"
            todos="Todos"
            opciones={f.gradoGrupo}
            valor={filtros.gradoGrupo}
            onChange={(v) => set({ gradoGrupo: v })}
          />
        )}
        <FiltroPeriodo valor={filtros.periodo} onChange={(periodo) => set({ periodo })} />
      </div>
      <TableScreenActions>
        {movil && (
          <BotonFiltros
            abierto={filtrosAbiertos}
            aplicados={aplicados}
            controla="inicio-filtros"
            onAlternar={() => setFiltrosAbiertos((abierto) => !abierto)}
          />
        )}
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                variant="outline"
                color="neutral"
                size={movil ? "icon" : "sm"}
                disabled={actualizando}
                aria-label={movil ? (actualizando ? "Actualizando…" : "Actualizar") : undefined}
                onClick={onActualizar}
              />
            }
          >
            {/* En celular solo el ícono: con Filtros y Personalizar caben los tres en una línea. */}
            {actualizando ? <Spinner data-icon={movil ? undefined : "inline-start"} /> : <ArrowCounterClockwiseIcon data-icon={movil ? undefined : "inline-start"} />}
            {!movil && (actualizando ? "Actualizando…" : "Actualizar")}
          </TooltipTrigger>
          <TooltipContent>{calculadoEn ? `Calculado a las ${horaDe(calculadoEn)}` : "Calcular de nuevo las cifras"}</TooltipContent>
        </Tooltip>
        {personalizar}
      </TableScreenActions>
      </TableScreenToolbar>
    </>
  )
}
