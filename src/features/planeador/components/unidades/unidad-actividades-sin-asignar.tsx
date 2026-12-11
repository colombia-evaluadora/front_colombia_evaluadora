"use no memo"

import { createContext, useCallback, useContext, useMemo, useState } from "react"
import type { ColumnDef } from "@tanstack/react-table"

import { Badge } from "@/components/ui/badge"
import { DataTable, DataTableColumnHeader, DataTableViewOptions } from "@/components/data-table"
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group"
import { LinkIcon } from "@/components/ui/icons"
import { useNotify } from "@/components/notice/notice-context"
import { useDataTable } from "@/hooks/use-data-table"
import { getErrorMessage } from "@/lib/api-client"
import { useOnlineOnly } from "@/lib/offline/use-online-only"
import { AccionesFila, anchoAccionesFila } from "@/components/acciones-fila"

import {
  useUnidadActividadesDisponiblesQuery,
  type ActividadDisponible,
} from "@/features/planeador/api/query/use-unidad-actividades-disponibles-query"
import { useLinkActividadUnidad } from "@/features/planeador/api/mutations/link-actividad-unidad"
import { useUpdatePuntajeActividadUnidad } from "@/features/planeador/api/mutations/update-puntaje-actividad-unidad"
import type { UnidadTematica } from "@/features/planeador/api/types/unidad-tematica"
import type { ModoValorActividad } from "@/features/planeador/components/unidades/columns-actividades-unidad"
import { formatDate } from "@/features/academic-management/commons/utils/fechas"
import { pluralizarRotulo, terminacionRotulo } from "@/features/academic-management/commons/utils/rotulos"

interface ValoresContext {
  valores: Record<number, string>
  onValor: (id: number, valor: string) => void
  pendienteId: number | null
  /** Regla 28: pesos en recálculo; no se vincula ni se escribe valor. */
  soloLectura: boolean
}

const ValoresSinAsignar = createContext<ValoresContext>({ valores: {}, onValor: () => {}, pendienteId: null, soloLectura: false })

function numeroDe(texto: string | undefined): number {
  return Number((texto ?? "").replace(",", "."))
}

function errorDe(modo: ModoValorActividad, actividad: ActividadDisponible, texto: string | undefined): string | undefined {
  if (modo === "peso" && texto && numeroDe(texto) > (actividad.porcentajeDisponible ?? 100)) {
    return "No puede pasar del peso disponible."
  }
  return undefined
}

function CeldaValor({ actividad, modo }: { actividad: ActividadDisponible; modo: ModoValorActividad }) {
  const { valores, onValor, soloLectura } = useContext(ValoresSinAsignar)
  const texto = valores[actividad.id] ?? ""
  const error = errorDe(modo, actividad, texto)
  return (
    <div className="flex flex-col gap-0.5">
      <InputGroup className="w-32">
        <InputGroupInput
          inputMode="decimal"
          aria-label={modo === "peso" ? "Peso" : "Puntaje"}
          placeholder="0,0"
          value={texto}
          disabled={!actividad.puedeVincular || soloLectura}
          aria-invalid={Boolean(error) || undefined}
          onChange={(e) => onValor(actividad.id, e.target.value.replace(/[^0-9.,]/g, ""))}
        />
        {modo === "peso" && (
          <InputGroupAddon align="inline-end">
            <InputGroupText>%</InputGroupText>
          </InputGroupAddon>
        )}
      </InputGroup>
      {error && (
        <p role="alert" className="text-red text-xs">
          {error}
        </p>
      )}
    </div>
  )
}

function CeldaVincular({
  actividad,
  modo,
  onVincular,
}: {
  actividad: ActividadDisponible
  modo: ModoValorActividad
  onVincular: (actividad: ActividadDisponible, valor: number | null) => void
}) {
  const { valores, pendienteId, soloLectura } = useContext(ValoresSinAsignar)
  const soloEnLinea = useOnlineOnly()
  const texto = valores[actividad.id]
  const pideValor = modo !== "ninguno"
  const valorInvalido = pideValor && (!texto || Number.isNaN(numeroDe(texto)) || errorDe(modo, actividad, texto) != null)
  return (
    <AccionesFila
      etiqueta={`Opciones de ${actividad.nombre}`}
      acciones={[
        {
          id: "vincular",
          label: "Vincular",
          icon: <LinkIcon />,
          disabled: !actividad.puedeVincular || valorInvalido || pendienteId != null || soloEnLinea.disabled || soloLectura,
          motivo: actividad.puedeVincular ? null : actividad.motivoNoVincular,
          onSelect: () => onVincular(actividad, pideValor ? numeroDe(texto) : null),
        },
      ]}
    />
  )
}

interface SinAsignarProps {
  unidad: UnidadTematica
  rotulo: string
  modo: ModoValorActividad
  soloLectura?: boolean
}

/** «Actividades sin asignar»: Vincular por fila, con peso o puntaje obligatorio cuando la unidad pondera o suma. */
export function UnidadActividadesSinAsignar({ unidad, rotulo, modo, soloLectura = false }: SinAsignarProps) {
  const { notify } = useNotify()
  const { data: disponibles = [], isPending, isError, error, refetch } = useUnidadActividadesDisponiblesQuery(unidad.id, "")
  const [valores, setValores] = useState<Record<number, string>>({})
  const [pendienteId, setPendienteId] = useState<number | null>(null)
  const link = useLinkActividadUnidad()
  const puntaje = useUpdatePuntajeActividadUnidad()
  const genero = terminacionRotulo(rotulo)

  const onValor = useCallback((id: number, valor: string) => setValores((v) => ({ ...v, [id]: valor })), [])

  const vincular = useCallback(
    (actividad: ActividadDisponible, valor: number | null) => {
      setPendienteId(actividad.id)
      const terminar = () => {
        notify(`${rotulo} vinculad${genero}.`)
        setValores((v) => {
          const { [actividad.id]: _quitado, ...resto } = v
          return resto
        })
        setPendienteId(null)
      }
      const fallar = (e: unknown) => {
        notify(getErrorMessage(e), { variant: "error" })
        setPendienteId(null)
      }
      link.mutate(
        {
          unidadId: unidad.id,
          actividadId: actividad.id,
          ponderacion: modo === "peso" ? (valor ?? 0) : 0,
          omitirPonderacion: modo !== "peso",
        },
        {
          onSuccess: (data) => {
            if (data?.status === "error") return fallar(new Error(data.message || "No se pudo vincular."))
            if (modo === "puntaje" && valor != null) {
              puntaje.mutate({ actividadId: actividad.id, puntaje: valor }, { onSuccess: terminar, onError: fallar })
              return
            }
            terminar()
          },
          onError: fallar,
        },
      )
    },
    [genero, link, modo, notify, puntaje, rotulo, unidad.id],
  )

  const columns = useMemo<ColumnDef<ActividadDisponible>[]>(
    () => [
      {
        id: "nombre",
        accessorFn: (a) => a.nombre,
        meta: { label: rotulo },
        header: ({ column }) => <DataTableColumnHeader column={column} title={rotulo} />,
        cell: ({ row }) => (
          <div className="flex flex-wrap items-center gap-2 whitespace-normal">
            <span className="[overflow-wrap:anywhere]">{row.original.nombre}</span>
            {row.original.noCuentaEnNota && (
              <Badge variant="soft" color="neutral">
                No cuenta en la nota
              </Badge>
            )}
            {row.original.esRefuerzo && (
              <Badge variant="soft" color="neutral">
                Refuerzo
              </Badge>
            )}
          </div>
        ),
      },
      {
        id: "grupo",
        accessorFn: (a) => a.grupo,
        meta: { label: "Grupo" },
        header: ({ column }) => <DataTableColumnHeader column={column} title="Grupo" />,
        cell: ({ row }) => row.original.grupo,
      },
      {
        id: "fechaInicio",
        accessorFn: (a) => a.fechaInicio,
        meta: { label: "Fecha de inicio" },
        header: ({ column }) => <DataTableColumnHeader column={column} title="Fecha de inicio" />,
        cell: ({ row }) => formatDate(row.original.fechaInicio),
      },
      ...(modo === "ninguno"
        ? []
        : [
            {
              id: "valor",
              accessorFn: (a) => a.porcentajeDisponible ?? 0,
              meta: { label: modo === "peso" ? "Peso" : "Puntaje" },
              header: ({ column }) => (
                <DataTableColumnHeader column={column} title={modo === "peso" ? "* Peso" : "* Puntaje"} />
              ),
              cell: ({ row }) => <CeldaValor actividad={row.original} modo={modo} />,
            } satisfies ColumnDef<ActividadDisponible>,
          ]),
      {
        id: "actions",
        header: () => <span className="sr-only">Acciones</span>,
        cell: ({ row }) => <CeldaVincular actividad={row.original} modo={modo} onVincular={vincular} />,
        enableSorting: false,
        enableHiding: false,
        size: anchoAccionesFila(1),
      },
    ],
    [modo, rotulo, vincular],
  )

  const { table } = useDataTable({
    columns,
    data: disponibles,
    pageCount: 1,
    getRowId: (a) => String(a.id),
    pageIndex: 0,
    pageSize: disponibles.length || 1,
    goToPage: () => {},
    setPageSize: () => {},
    sorting: [],
    setSorting: () => {},
    columnVisibilityStorageKey: "unidad-detalle-sin-asignar-column-visibility",
  })

  const contexto = useMemo(() => ({ valores, onValor, pendienteId, soloLectura }), [valores, onValor, pendienteId, soloLectura])

  return (
    <section className="flex flex-col gap-3">
      <h4 className="text-sm font-semibold">{`${pluralizarRotulo(rotulo)} sin asignar`}</h4>
      <ValoresSinAsignar.Provider value={contexto}>
        <DataTable
          table={table}
          isPending={isPending}
          isError={isError}
          onRetry={() => void refetch()}
          errorMessage={error ? getErrorMessage(error) : undefined}
          emptyMessage={`No hay ${pluralizarRotulo(rotulo).toLowerCase()} sin asignar.`}
        />
      </ValoresSinAsignar.Provider>
      <div className="flex justify-end">
        <DataTableViewOptions table={table} />
      </div>
    </section>
  )
}
