"use no memo"

import { useMemo, useState } from "react"
import { Link, useNavigate } from "@tanstack/react-router"
import type { ColumnDef } from "@tanstack/react-table"

import { SearchQueryBar } from "@/components/search/search-query-bar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { EyeIcon, PersonAddIcon, PersonCheckIcon } from "@/components/ui/icons"
import { paths } from "@/config/paths"

import { AccionesFila } from "@/features/gestion-estudiantil/commons/components/acciones-fila"
import { anchoAccionesFila } from "@/features/gestion-estudiantil/commons/utils/acciones-fila"
import { useAvisoSedeSinResponsableQuery, useAvisoSinProfesionalQuery } from "@/features/gestion-estudiantil/inclusion/piar/api/query/use-piar-query"
import type { AvisoSedeRow } from "@/features/gestion-estudiantil/inclusion/piar/api/types"
import { AvisoPiar, Vacio } from "@/features/gestion-estudiantil/inclusion/piar/components/ui-piar"
import { TablaDatos } from "@/features/gestion-estudiantil/inclusion/piar/components/tabla-datos"
import { mensajePiar } from "@/features/gestion-estudiantil/inclusion/piar/utils/errores-piar"
import { nombreEstado } from "@/features/gestion-estudiantil/inclusion/piar/utils/piar"

/** Agrupa por sede y jornada con el número de estudiantes de cada una. */
function porSedeJornada(filas: AvisoSedeRow[]) {
  const m = new Map<string, { sede: string; jornada: string; n: number }>()
  for (const f of filas) {
    const k = `${f.fk_tsede}-${f.fk_tlv_jornada}`
    const g = m.get(k) ?? { sede: f.sede_nombre, jornada: f.jornada_nombre, n: 0 }
    g.n += 1
    m.set(k, g)
  }
  return [...m.values()]
}

const plural = (n: number) => `${n} estudiante${n === 1 ? "" : "s"}`

function Buscador({ id, value, onChange }: { id: string; value: string; onChange: (v: string) => void }) {
  return (
    <SearchQueryBar id={id} placeholder="Buscar" label="Buscar por estudiante" value={value} onValueChange={onChange} onClearAll={() => onChange("")} activeFilterCount={0} />
  )
}

function PiarEstado({ fila }: { fila: AvisoSedeRow }) {
  return fila.piar_estado === "SIN_PIAR" || fila.fk_tpiar == null ? (
    <Badge variant="soft" color="muted"><span>Sin PIAR</span></Badge>
  ) : (
    <span>{nombreEstado(fila.piar_estado)}</span>
  )
}

const base = (): ColumnDef<AvisoSedeRow>[] => [
  { id: "estudiante", accessorKey: "estudiante_nombre", header: "Estudiante" },
  { id: "grado", accessorKey: "grado_grupo", header: "Grado" },
  { id: "condicion", accessorFn: (f) => f.condicion ?? "—", header: "Condición" },
  { id: "piar", accessorKey: "piar_estado", header: "PIAR", cell: ({ row }) => <PiarEstado fila={row.original} /> },
]

const verPiar = (f: AvisoSedeRow) =>
  f.fk_tpiar != null ? (
    <Link className="text-primary hover:underline" to={paths.app.piarFicha.getHref(f.fk_tpiar)}>{f.estudiante_nombre}</Link>
  ) : (
    f.estudiante_nombre
  )

interface SinProfesionalProps {
  enabled: boolean
  /** Casillas para «Asignar a varios» (ASG.3): ids de matrícula elegidos. */
  seleccion: number[]
  onSeleccion: (ids: number[]) => void
  onAsignar: (f: AvisoSedeRow) => void
  onAsignarVarios: (f: AvisoSedeRow[]) => void
  onTomar: (f: AvisoSedeRow) => void
}

/** G.4.PIA.ASG.2: estudiantes sin profesional a cargo, en sedes y jornadas que sí tienen uno. */
export function AvisoSinProfesional({ enabled, seleccion, onSeleccion, onAsignar, onAsignarVarios, onTomar }: SinProfesionalProps) {
  const navigate = useNavigate()
  const [buscar, setBuscar] = useState("")
  const { data, isError, error } = useAvisoSinProfesionalQuery(buscar, enabled)
  const filas = data ?? []
  const columns = useMemo<ColumnDef<AvisoSedeRow>[]>(
    () => [
      {
        id: "select",
        enableHiding: false,
        size: 32,
        header: "",
        cell: ({ row }) => (
          <Checkbox
            aria-label={`Seleccionar ${row.original.estudiante_nombre}`}
            checked={seleccion.includes(row.original.fk_tmatricula)}
            disabled={!row.original.puede_asignar_profesional}
            onCheckedChange={(v) =>
              onSeleccion(v ? [...seleccion, row.original.fk_tmatricula] : seleccion.filter((x) => x !== row.original.fk_tmatricula))
            }
          />
        ),
      },
      ...base(),
      {
        id: "profesional",
        accessorFn: () => "Sin profesional",
        header: "Prof. a cargo",
        cell: () => <Badge variant="soft" color="muted"><span>Sin profesional</span></Badge>,
      },
      {
        id: "actions",
        enableHiding: false,
        header: () => null,
        size: anchoAccionesFila(3),
        cell: ({ row }) => (
          <AccionesFila
            etiqueta={`Acciones de ${row.original.estudiante_nombre}`}
            acciones={[
              { id: "ver", label: "Ver detalle", icon: <EyeIcon />, disabled: row.original.fk_tpiar == null, onSelect: () => navigate({ to: paths.app.piarFicha.getHref(row.original.fk_tpiar as number) }) },
              { id: "asignar", label: "Asignar profesional a cargo", icon: <PersonAddIcon />, disabled: !row.original.puede_asignar_profesional, onSelect: () => onAsignar(row.original) },
              { id: "tomar", label: "Tomar a cargo", icon: <PersonCheckIcon />, disabled: !row.original.puede_tomar_a_cargo, onSelect: () => onTomar(row.original) },
            ]}
          />
        ),
      },
    ],
    [seleccion, onSeleccion, onAsignar, onTomar, navigate],
  )
  if (isError) return <AvisoPiar tipo="error">{mensajePiar(error)}</AvisoPiar>
  if (!filas.length && !buscar) return null
  const grupos = porSedeJornada(filas)
  return (
    <div className="grid gap-3">
      {grupos.map((g) => (
        <AvisoPiar key={`${g.sede}-${g.jornada}`}>
          {g.sede} · {g.jornada} tiene {plural(g.n)} con condición especial sin profesional de orientación a cargo.
        </AvisoPiar>
      ))}
      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-64 flex-1"><Buscador id="aviso-sin-profesional-search" value={buscar} onChange={setBuscar} /></div>
        <Button size="sm" variant="outline" color="neutral" disabled={!seleccion.length} onClick={() => onAsignarVarios(filas.filter((f) => seleccion.includes(f.fk_tmatricula)))}>
          <PersonAddIcon data-icon="inline-start" />
          Asignar a varios
        </Button>
      </div>
      <TablaDatos id="aviso-sin-profesional" columns={columns} rows={filas} rowId={(f) => String(f.fk_tmatricula)} emptyMessage="Sin resultados." growColumnId="estudiante" />
    </div>
  )
}

/** G.4.PIA.LIS.4: sede y jornada sin Profesional de orientación activo. */
export function AvisoSedeSinResponsable({ enabled }: { enabled: boolean }) {
  const navigate = useNavigate()
  const [buscar, setBuscar] = useState("")
  const { data, isError, error } = useAvisoSedeSinResponsableQuery(buscar, enabled)
  const filas = data ?? []
  const columns = useMemo<ColumnDef<AvisoSedeRow>[]>(
    () => [
      { ...base()[0], cell: ({ row }) => verPiar(row.original) },
      ...base().slice(1),
      {
        id: "actions",
        enableHiding: false,
        header: () => null,
        size: anchoAccionesFila(1),
        cell: ({ row }) => (
          <AccionesFila
            etiqueta={`Acciones de ${row.original.estudiante_nombre}`}
            acciones={[{ id: "ver", label: "Ver detalle", icon: <EyeIcon />, disabled: row.original.fk_tpiar == null, onSelect: () => navigate({ to: paths.app.piarFicha.getHref(row.original.fk_tpiar as number) }) }]}
          />
        ),
      },
    ],
    [navigate],
  )
  if (isError) return <AvisoPiar tipo="error">{mensajePiar(error)}</AvisoPiar>
  if (!filas.length && !buscar) return null
  const grupos = porSedeJornada(filas)
  return (
    <div className="grid gap-3">
      {grupos.map((g) => (
        <AvisoPiar key={`${g.sede}-${g.jornada}`} tipo="error">
          {g.sede} · {g.jornada} no tiene un Profesional de orientación activo y tiene {plural(g.n)} con condición especial sin PIAR.{" "}
          {/* Como el prototipo: el rol se asigna desde Funcionarios (docente de apoyo, docente de aula o directivo). */}
          <Link className="text-primary underline-offset-2 hover:underline" to={paths.app.establishments.officials.getHref()}>
            Asignar el rol a un funcionario
          </Link>
          .
        </AvisoPiar>
      ))}
      <Buscador id="aviso-sede-sin-responsable-search" value={buscar} onChange={setBuscar} />
      {filas.length ? <TablaDatos id="aviso-sede-sin-responsable" columns={columns} rows={filas} rowId={(f) => String(f.fk_tmatricula)} emptyMessage="Sin resultados." growColumnId="estudiante" /> : <Vacio>Sin resultados.</Vacio>}
    </div>
  )
}
