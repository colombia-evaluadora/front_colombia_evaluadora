"use no memo"

import { useState } from "react"
import type { ColumnDef } from "@tanstack/react-table"

import { optionTerm } from "@/components/search/query-syntax"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ControlPointIcon, FilePdfIcon, PencilIcon } from "@/components/ui/icons"

import { useCatalogo } from "@/features/gestion-estudiantil/commons/api/use-catalogo"
import { AccionesFila } from "@/features/gestion-estudiantil/commons/components/acciones-fila"
import { anchoAccionesFila } from "@/features/gestion-estudiantil/commons/utils/acciones-fila"
import { ComboOpciones as Combo } from "@/features/gestion-estudiantil/commons/components/combo-opciones"
import { BarraBusquedaFiltros } from "@/features/gestion-estudiantil/commons/components/barra-busqueda-filtros"
import { useSearchFiltros } from "@/features/gestion-estudiantil/commons/hooks/use-search-filtros"
import { formatFecha } from "@/features/gestion-estudiantil/commons/utils/formatos"
import { descargarRemision } from "@/features/gestion-estudiantil/inclusion/orientacion/api/descargas"
import { useMisRemisionesQuery } from "@/features/gestion-estudiantil/inclusion/orientacion/api/query/use-orientacion-query"
import type { MiRemisionRow } from "@/features/gestion-estudiantil/inclusion/orientacion/api/types"
import { DialogRemitir } from "@/features/gestion-estudiantil/inclusion/orientacion/components/dialogs/dialog-remitir"
import { TablaOrientacion } from "@/features/gestion-estudiantil/inclusion/orientacion/components/table/tabla-orientacion"
import { AvisoPiar } from "@/features/gestion-estudiantil/inclusion/piar/components/ui-piar"
import { mensajePiar } from "@/features/gestion-estudiantil/inclusion/piar/utils/errores-piar"
import type { BadgeColor } from "@/features/gestion-estudiantil/commons/utils/badge-color"
import {
  ESTADO_REPORTE_CONSUMO_COLOR,
  ESTADO_SM_COLOR,
} from "@/features/gestion-estudiantil/prevencion/api/ui-mappings"

/**
 * Color por estado de cada tipo de fila (fn_orientacion_mis_remisiones_interno): remisión, señal de salud mental
 * (§9.6) y reporte de posible consumo (§9.10). Los dos últimos reutilizan los colores de Prevención.
 */
const COLOR_ESTADO: Record<string, BadgeColor> = {
  RECIBIDA: "warning",
  ATENDIDA: "success",
  ...ESTADO_SM_COLOR,
  ...ESTADO_REPORTE_CONSUMO_COLOR,
}

const REMISION = "REMISION_ORIENTACION"

const ETIQUETA_TIPO: Record<string, string> = {
  [REMISION]: "Remisión a orientación",
  SENAL_SALUD_MENTAL: "Señal de salud mental",
  // Rótulo del prototipo G.1.REP.4.
  REPORTE_CONSUMO: "Reporte de consumo",
}

interface FiltrosMis {
  tipo: string
  estado: string
}
const SIN_FILTROS: FiltrosMis = { tipo: "", estado: "" }
// Estable fuera del componente: `useSearchFiltros` la tiene en las dependencias de un efecto.
const sinOpcionesDependientes = () => {}

/** G.1.REP.3: las remisiones propias, solo con su estado (Regla 1). Incluye las señales de salud mental reportadas (§9.6). */
export function TabMisRemisiones({
  puedeReportarConsumo = false,
  onReportarConsumo,
}: {
  puedeReportarConsumo?: boolean
  onReportarConsumo?: () => void
}) {
  const [filtros, setFiltros] = useState<FiltrosMis>(SIN_FILTROS)
  const [texto, setTexto] = useState("")
  const { tipo, estado } = filtros
  const [pag, setPag] = useState({ i: 0, s: 10 })
  const [aviso, setAviso] = useState<string | null>(null)
  const [corregir, setCorregir] = useState<number | null>(null)
  const estados = useCatalogo("ESTADO_REMISION_ORIENTACION")
  const { data, isPending, isError, error, refetch } = useMisRemisionesQuery({ estado, pageIndex: pag.i, pageSize: pag.s })

  // El servicio no filtra por tipo: las opciones salen de la página cargada.
  const filas = data?.rows ?? []
  const tipos = [...new Set(filas.map((f) => f.tipo))].map((t) => ({ value: t, label: ETIQUETA_TIPO[t] ?? t }))
  // El servicio no busca por texto: se filtra la página cargada por estudiante o grado/grupo.
  const consulta = texto.trim().toLowerCase()
  const visibles = filas.filter(
    (f) =>
      (!tipo || f.tipo === tipo) &&
      (!consulta || `${f.estudiante_nombre} ${f.grado_grupo}`.toLowerCase().includes(consulta)),
  )
  // Mismo buscador que los demás listados: los filtros aplicados se escriben en el texto
  // (`tipo:(…) estado:(…)`), y editarlos ahí también los cambia.
  const barra = useSearchFiltros<FiltrosMis>({
    search: texto,
    onSearchChange: setTexto,
    filters: filtros,
    applyFilters: (next) => {
      setFiltros(next)
      setPag((p) => ({ ...p, i: 0 }))
    },
    onClearAll: () => {
      setTexto("")
      setFiltros(SIN_FILTROS)
      setPag((p) => ({ ...p, i: 0 }))
    },
    onDraftChange: sinOpcionesDependientes,
    vacios: SIN_FILTROS,
    terms: [optionTerm("tipo", "tipo", tipos), optionTerm("estado", "estado", estados)],
  })

  const columns: ColumnDef<MiRemisionRow>[] = [
    { id: "fecha", header: "Fecha", enableSorting: false, cell: ({ row }) => formatFecha(row.original.fecha) },
    { id: "estudiante", accessorKey: "estudiante_nombre", header: "Estudiante", enableSorting: false },
    { id: "grado", accessorKey: "grado_grupo", header: "Grado/Grupo", enableSorting: false },
    { id: "tipo", header: "Tipo", enableSorting: false, cell: ({ row }) => ETIQUETA_TIPO[row.original.tipo] ?? row.original.tipo },
    {
      id: "estado",
      header: "Estado",
      enableSorting: false,
      cell: ({ row }) => (
        <Badge variant="soft" color={COLOR_ESTADO[row.original.estado_codigo] ?? "muted"}>
          <span>{row.original.estado_nombre}</span>
        </Badge>
      ),
    },
    {
      id: "actions",
      enableHiding: false,
      header: () => null,
      size: anchoAccionesFila(2),
      cell: ({ row }) => (
        <AccionesFila
          etiqueta={`Acciones de la remisión de ${row.original.estudiante_nombre}`}
          acciones={[
            {
              id: "corregir",
              label: "Corregir",
              icon: <PencilIcon />,
              disabled: row.original.tipo !== REMISION || row.original.estado_codigo !== "RECIBIDA",
              onSelect: () => setCorregir(row.original.id),
            },
            {
              id: "descargar",
              label: "Descargar remisión",
              icon: <FilePdfIcon />,
              // El id de una señal o de un reporte de consumo no es el de una remisión: descargaría otro documento.
              disabled: row.original.tipo !== REMISION,
              onSelect: async () => {
                const r = await descargarRemision(row.original.id)
                setAviso(r.status === "error" ? "No pudimos generar el documento. Inténtelo de nuevo en unos minutos." : null)
              },
            },
          ]}
        />
      ),
    },
  ]

  return (
    <div className="flex flex-col gap-4">
      {aviso && <AvisoPiar tipo="error">{aviso}</AvisoPiar>}
      {/* Tipo y Estado van dentro del panel de filtros del buscador, como en el resto del proyecto. */}
      <div className="flex items-end gap-3 pt-2">
        <div className="min-w-0 flex-1">
        <BarraBusquedaFiltros id="mis-remisiones-buscar" placeholder="Buscar por estudiante o grado/grupo" estado={barra}>
          <div className="grid grid-cols-1 gap-3 px-4 sm:grid-cols-2">
            <Combo id="mis-tipo" label="Tipo" value={barra.draft.tipo} options={tipos} onChange={(v) => barra.setDraft({ ...barra.draft, tipo: v })} />
            <Combo id="mis-estado" label="Estado" value={barra.draft.estado} options={estados} onChange={(v) => barra.setDraft({ ...barra.draft, estado: v })} />
          </div>
        </BarraBusquedaFiltros>
        </div>
        {onReportarConsumo && (
          <Button size="sm" type="button" disabled={!puedeReportarConsumo} onClick={onReportarConsumo}>
            <ControlPointIcon data-icon="inline-start" />
            Reportar consumo
          </Button>
        )}
      </div>
      <TablaOrientacion
        titulo="Mis remisiones"
        sinTitulo
        columns={columns}
        rows={visibles}
        // Los ids se repiten entre remisiones, señales y reportes de consumo.
        rowId={(r) => `${r.tipo}-${r.id}`}
        pageIndex={pag.i}
        pageSize={pag.s}
        pageCount={data?.pageCount ?? 1}
        totalCount={data?.totalCount ?? 0}
        goToPage={(i) => setPag((p) => ({ ...p, i }))}
        setPageSize={(s) => setPag({ i: 0, s })}
        isPending={isPending}
        isError={isError}
        onRetry={() => refetch()}
        errorMessage={error ? mensajePiar(error) : undefined}
        emptyMessage="No ha registrado remisiones a orientación ni reportes de salud mental o de consumo."
      />
      {corregir && <DialogRemitir remisionId={corregir} onClose={() => setCorregir(null)} onRemitida={() => setCorregir(null)} />}
    </div>
  )
}
