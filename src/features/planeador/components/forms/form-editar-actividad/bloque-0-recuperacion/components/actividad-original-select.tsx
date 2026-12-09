import { useMemo } from "react"
import { useQueries } from "@tanstack/react-query"

import {
  ComboboxEmpty,
  ComboboxField,
  ComboboxFieldContent,
  ComboboxFieldItem,
  ComboboxFieldTrigger,
  ComboboxFieldValue,
  ComboboxGroup,
} from "@/components/ui/combobox"
import { useDocenteGruposQuery } from "@/features/planeador/api/query/use-docente-grupos-query"
import { useDocenteGradoAsignaturaQuery } from "@/features/planeador/api/query/use-docente-grado-asignatura-query"
import { actividadesRecuperablesQueryOptions } from "@/features/planeador/api/query/use-configuracion-actividad-query"
import { useActividadDetalleQuery } from "@/features/planeador/api/query/use-actividad-detalle-query"

/**
 * Select plano de la actividad sumativa original del Refuerzo: «{nombre} — {grupo}». El back sirve las
 * recuperables por (grupo, asignatura), así que se consulta cada combinación del docente y se juntan.
 */
export function ActividadOriginalSelect({
  id,
  value,
  onChange,
  excludeActividadId,
  disabled = false,
  invalid = false,
}: {
  id: string
  value: number | undefined
  onChange: (actividadId: number) => void
  excludeActividadId?: number
  disabled?: boolean
  invalid?: boolean
}) {
  const { data: docenteGrupos = [] } = useDocenteGruposQuery()
  const { data: docenteGradoAsignatura = [] } = useDocenteGradoAsignaturaQuery()

  const combos = useMemo(
    () =>
      docenteGrupos.flatMap((grupo) =>
        docenteGradoAsignatura
          .filter((a) => a.gradoId === grupo.gradoId)
          .map((a) => ({ grupoId: grupo.grupoId, asignaturaId: a.asignaturaId })),
      ),
    [docenteGrupos, docenteGradoAsignatura],
  )
  const sondas = useQueries({
    queries: combos.map((c) => actividadesRecuperablesQueryOptions(c.grupoId, c.asignaturaId)),
  })
  const cargando = sondas.some((s) => s.isPending)

  const opciones = useMemo(() => {
    const grupoNombre = new Map(docenteGrupos.map((g) => [g.grupoId, g.grupoCodigo || g.grupoNombre]))
    const porPk = new Map<number, { pk: number; etiqueta: string }>()
    for (const sonda of sondas) {
      for (const a of sonda.data ?? []) {
        if (a.pk === excludeActividadId || porPk.has(a.pk)) continue
        porPk.set(a.pk, { pk: a.pk, etiqueta: `${a.titulo} — ${grupoNombre.get(a.fkTgrupo) ?? ""}` })
      }
    }
    return [...porPk.values()]
  }, [sondas, docenteGrupos, excludeActividadId])

  // Una original ya guardada puede no estar entre las recuperables vigentes: se muestra por su detalle.
  const { data: guardada } = useActividadDetalleQuery(value)
  const items = useMemo(() => {
    const mapa = Object.fromEntries(opciones.map((o) => [String(o.pk), o.etiqueta]))
    if (value != null && mapa[String(value)] == null && guardada) {
      mapa[String(value)] = `${guardada.nombre} — ${guardada.grupo}`
    }
    return mapa
  }, [opciones, value, guardada])

  return (
    <ComboboxField
      items={items}
      value={value != null ? String(value) : null}
      onValueChange={(v) => v && onChange(Number(v))}
      disabled={disabled}
    >
      <ComboboxFieldTrigger id={id} className="w-full" aria-invalid={invalid || undefined}>
        <ComboboxFieldValue placeholder="Seleccione">
          {() => (value != null ? (items[String(value)] ?? "Seleccione") : "Seleccione")}
        </ComboboxFieldValue>
      </ComboboxFieldTrigger>
      <ComboboxFieldContent>
        <ComboboxGroup>
          {Object.entries(items).map(([pk, etiqueta]) => (
            <ComboboxFieldItem key={pk} value={pk}>
              {etiqueta}
            </ComboboxFieldItem>
          ))}
        </ComboboxGroup>
        <ComboboxEmpty>{cargando ? "Buscando…" : "No hay actividades sumativas recuperables."}</ComboboxEmpty>
      </ComboboxFieldContent>
    </ComboboxField>
  )
}
