import * as React from "react"

import { Field, FieldLabel } from "@/components/ui/field"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

import {
  useAniosInformeQuery,
  useJornadasInformeQuery,
  useSedesInformeQuery,
} from "@/features/academic-management/reports/api/query/use-cascada-query"

export interface FiltrosInforme {
  sedeId: number | null
  anio: number | null
  jornadaId: number | null
}

interface InformeFiltrosProps {
  filtros: FiltrosInforme
  onChange: (filtros: FiltrosInforme) => void
  /** Regla 80: sin selectores; la cascada se resuelve sola y se muestra como texto. */
  soloSusGrupos?: boolean
}

export function InformeFiltros({ filtros, onChange, soloSusGrupos = false }: InformeFiltrosProps) {
  const sedes = useSedesInformeQuery()
  const anios = useAniosInformeQuery(filtros.sedeId)
  const jornadas = useJornadasInformeQuery(filtros.sedeId, filtros.anio)

  const sedeItems = Object.fromEntries((sedes.data ?? []).map((sede) => [String(sede.id), sede.nombre]))
  const anioItems = Object.fromEntries((anios.data ?? []).map((a) => [String(a.anio), String(a.anio)]))
  const jornadaItems = Object.fromEntries((jornadas.data ?? []).map((j) => [String(j.id), j.nombre]))

  // Una sola opción no es una elección: obliga a un clic que solo puede
  // terminar en ese valor. Nivel 3 alcanza una sede y una jornada.
  React.useEffect(() => {
    const unica = sedes.data?.length === 1 ? sedes.data[0] : undefined
    if (unica && filtros.sedeId == null) {
      onChange({ sedeId: unica.id, anio: null, jornadaId: null })
    }
  }, [sedes.data, filtros.sedeId, onChange])

  React.useEffect(() => {
    if (filtros.anio != null || !anios.data?.length) return
    const actual = anios.data.find((a) => a.esActual) ?? anios.data[0]
    onChange({ ...filtros, anio: actual.anio, jornadaId: null })
  }, [anios.data, filtros, onChange])

  React.useEffect(() => {
    if (filtros.jornadaId != null || !jornadas.data?.length) return
    const enCurso = jornadas.data.find((j) => j.enCurso)
    const elegida = enCurso ?? (jornadas.data.length === 1 ? jornadas.data[0] : undefined)
    if (elegida) onChange({ ...filtros, jornadaId: elegida.id })
  }, [jornadas.data, filtros, onChange])

  if (soloSusGrupos) {
    const contexto = [filtros.anio, sedeItems[String(filtros.sedeId)], jornadaItems[String(filtros.jornadaId)]].filter(
      (parte) => parte != null && parte !== "",
    )
    return (
      <p className="text-sm text-muted-foreground">
        Sus grupos como Responsable de grupo{contexto.length > 0 ? ` en ${contexto.join(" · ")}` : ""}
      </p>
    )
  }

  return (
    // Anchos a la medida del valor (sede larga, año y jornada cortos): antes cada uno ocupaba un tercio de la fila.
    // En celular, la sede a todo el ancho y año y jornada lado a lado.
    <div className="flex flex-wrap gap-4">
      <Field variant="outlined" className="w-full sm:w-72">
        <FieldLabel htmlFor="informe-sede">Sede</FieldLabel>
        <Select
          items={sedeItems}
          value={filtros.sedeId != null ? String(filtros.sedeId) : null}
          onValueChange={(value) =>
            value && onChange({ sedeId: Number(value), anio: null, jornadaId: null })
          }
        >
          <SelectTrigger id="informe-sede" disabled={sedes.isPending}>
            <SelectValue placeholder="Seleccione una sede" />
          </SelectTrigger>
          <SelectContent>
            {(sedes.data ?? []).map((sede) => (
              <SelectItem key={sede.id} value={String(sede.id)}>
                {sede.nombre}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>

      <Field variant="outlined" className="w-[calc(50%-0.5rem)] sm:w-32">
        <FieldLabel htmlFor="informe-anio">Año</FieldLabel>
        <Select
          items={anioItems}
          value={filtros.anio != null ? String(filtros.anio) : null}
          onValueChange={(value) =>
            value && onChange({ ...filtros, anio: Number(value), jornadaId: null })
          }
        >
          <SelectTrigger id="informe-anio" disabled={filtros.sedeId == null || anios.isPending}>
            <SelectValue placeholder="Seleccione un año" />
          </SelectTrigger>
          <SelectContent>
            {(anios.data ?? []).map((a) => (
              <SelectItem key={a.anio} value={String(a.anio)}>
                {a.anio}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>

      <Field variant="outlined" className="w-[calc(50%-0.5rem)] sm:w-44">
        <FieldLabel htmlFor="informe-jornada">Jornada</FieldLabel>
        <Select
          items={jornadaItems}
          value={filtros.jornadaId != null ? String(filtros.jornadaId) : null}
          onValueChange={(value) => value && onChange({ ...filtros, jornadaId: Number(value) })}
        >
          <SelectTrigger
            id="informe-jornada"
            disabled={filtros.anio == null || jornadas.isPending}
          >
            <SelectValue placeholder="Seleccione una jornada" />
          </SelectTrigger>
          <SelectContent>
            {(jornadas.data ?? []).map((jornada) => (
              <SelectItem key={jornada.periodoAcademicoId} value={String(jornada.id)}>
                {jornada.nombre}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
    </div>
  )
}
