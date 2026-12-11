"use no memo"

import { useState, type ReactNode } from "react"
import type { ColumnDef } from "@tanstack/react-table"

import { AccionesFila, anchoAccionesFila } from "@/components/acciones-fila"
import { DataTable, DataTableViewOptions } from "@/components/data-table"
import { TableScreenActions, TableScreenBody, TableScreenHeader, TableScreenToolbar } from "@/components/layout/table-screen"
import { useNotify } from "@/components/notice/notice-context"
import { Pagination } from "@/components/pagination"
import { Button } from "@/components/ui/button"
import { ControlPointIcon, EyeIcon, PersonAddIcon, PersonRemoveIcon, UserGroupAddIcon } from "@/components/ui/icons"
import { useDataTable } from "@/hooks/use-data-table"
import { getErrorMessage } from "@/lib/api-client"

import { useParticipantesQuery } from "@/features/evaluacion-desempeno/api/query/use-ciclos-query"
import type { CicloDetalle, Participante, ParticipantesParams, TipoEvaluado } from "@/features/evaluacion-desempeno/api/types"
import { BuscadorFiltros } from "@/features/evaluacion-desempeno/components/buscador-filtros"
import { DialogVerParticipante } from "@/features/evaluacion-desempeno/components/ciclos/dialog-ver-participante"
import {
  DialogAgregarParticipante,
  DialogDesignarApoyo,
  DialogExcluirParticipante,
  DialogReincorporarParticipante,
} from "@/features/evaluacion-desempeno/components/ciclos/dialogos-participantes"
import { EstadoEvaluacionBadge } from "@/features/evaluacion-desempeno/components/ciclos/estados"
import { useLista } from "@/features/evaluacion-desempeno/hooks/use-lista"
import { documento, meses } from "@/features/evaluacion-desempeno/lib/formato"
import { desempenoCicloDetalleRoute } from "@/router"

const ELEGIBLE = [
  { value: "S", label: "Sí" },
  { value: "N", label: "No" },
]

type Modal =
  | { tipo: "ver" | "excluir" | "reincorporar"; p: Participante }
  | { tipo: "apoyo"; p: Participante | null }
  | { tipo: "agregar" }

/** Por qué una acción de la fila no aplica (tooltip del ícono deshabilitado). */
function motivoNoAplica(ciclo: CicloDetalle, p: Participante, accion: "excluir" | "reincorporar" | "apoyo") {
  if (ciclo.estado !== "ABIERTO") return "El ciclo está cerrado."
  if (accion === "excluir") return p.estado === "EXCLUIDA" ? "Ya está excluida del ciclo." : "Solo se excluye una evaluación En seguimiento."
  if (accion === "reincorporar") return "Solo se reincorpora una evaluación Excluida del ciclo."
  return "La evaluación ya no admite apoyo."
}

/**
 * Participantes del ciclo (D.1.PAR.1 a 6; informe, Sección 9). Cada participante ES una evaluación: la fila muestra
 * su estado, nunca calificaciones (Regla 3). Lo administra quien administra el establecimiento: agregar a quien el
 * sistema no propuso, excluir con motivo y soporte, reincorporar (solo con el ciclo Abierto) y designar apoyos.
 */
export function ParticipantesTab({ ciclo, cabecera }: { ciclo: CicloDetalle; /** Título y pestañas del detalle. */ cabecera: ReactNode }) {
  const { notify } = useNotify()
  const search = desempenoCicloDetalleRoute.useSearch()
  const navigate = desempenoCicloDetalleRoute.useNavigate()
  const tipos = useLista("ED_TIPO_EVALUADO")
  const condiciones = useLista("ED_CONDICION_VINCULACION")
  const [modal, setModal] = useState<Modal | null>(null)
  const params: ParticipantesParams = {
    buscar: search.buscar ?? "",
    tipoEvaluado: search.tipo ?? "",
    elegible: search.elegible ? search.elegible === "S" : null,
    page: search.page,
    pageSize: search.pageSize,
  }
  const q = useParticipantesQuery(ciclo.id, params)
  const gestiona = ciclo.puedeGestionarParticipantes
  const paginar = (p: { page?: number; pageSize?: number }) => navigate({ search: (prev) => ({ ...prev, ...p }), replace: true })

  const columnas: ColumnDef<Participante>[] = [
    {
      id: "funcionario",
      accessorFn: (p) => p.funcionario.nombre,
      header: "Funcionario",
      meta: { label: "Funcionario" },
      enableSorting: false,
      cell: ({ row }) => {
        const p = row.original
        return (
          <div className="flex flex-col">
            <span className="whitespace-normal [overflow-wrap:anywhere]">{p.funcionario.nombre}</span>
            <span className="text-xs text-muted-foreground tabular-nums">{documento(p.funcionario.tipoDocumento, p.funcionario.documento)}</span>
            {/* Marca, no estado (PLAN): va debajo del nombre como las demás marcas de fila. */}
            {p.conSolicitud ? <span className="text-xs font-medium text-orange">Con solicitud sobre el evaluador</span> : null}
          </div>
        )
      },
    },
    {
      id: "tipoEvaluado",
      accessorKey: "tipoEvaluado",
      header: "Tipo de evaluado",
      meta: { label: "Tipo de evaluado" },
      enableSorting: false,
      cell: ({ row }) => tipos.etiqueta(row.original.tipoEvaluado),
    },
    {
      id: "condicion",
      accessorKey: "condicionVinculacion",
      header: "Condición de vinculación",
      meta: { label: "Condición de vinculación" },
      enableSorting: false,
      cell: ({ row }) => condiciones.etiqueta(row.original.condicionVinculacion),
    },
    {
      id: "meses",
      accessorKey: "mesesAcumulados",
      meta: { label: "Meses acumulados" },
      enableSorting: false,
      header: () => <span className="flex justify-center">Meses acumulados</span>,
      cell: ({ row }) => <span className="block text-center tabular-nums">{meses(row.original.mesesAcumulados)}</span>,
    },
    {
      id: "elegible",
      accessorFn: (p) => (p.elegible ? "Sí" : "No"),
      header: "Elegible",
      meta: { label: "Elegible" },
      enableSorting: false,
    },
    {
      id: "estado",
      accessorKey: "estado",
      header: "Estado",
      meta: { label: "Estado" },
      enableSorting: false,
      cell: ({ row }) => <EstadoEvaluacionBadge estado={row.original.estado} />,
    },
    {
      id: "actions",
      header: () => <span className="sr-only">Acciones</span>,
      enableSorting: false,
      enableHiding: false,
      size: anchoAccionesFila(4),
      cell: ({ row }) => {
        const p = row.original
        return (
          <AccionesFila
            etiqueta={`Acciones de ${p.funcionario.nombre}`}
            acciones={[
              { id: "ver", label: "Ver participante", icon: <EyeIcon />, onSelect: () => setModal({ tipo: "ver", p }) },
              {
                id: "apoyo",
                label: "Designar apoyo",
                icon: <UserGroupAddIcon />,
                disabled: !gestiona || !p.puedeDesignarApoyo,
                motivo: gestiona && !p.puedeDesignarApoyo ? motivoNoAplica(ciclo, p, "apoyo") : null,
                onSelect: () => setModal({ tipo: "apoyo", p }),
              },
              {
                id: "excluir",
                label: "Excluir del ciclo",
                icon: <PersonRemoveIcon />,
                destructiva: true,
                disabled: !gestiona || !p.puedeExcluir,
                motivo: !p.puedeExcluir ? motivoNoAplica(ciclo, p, "excluir") : null,
                onSelect: () => setModal({ tipo: "excluir", p }),
              },
              {
                id: "reincorporar",
                label: "Reincorporar al ciclo",
                icon: <PersonAddIcon />,
                disabled: !gestiona || !p.puedeReincorporar,
                motivo: !p.puedeReincorporar ? motivoNoAplica(ciclo, p, "reincorporar") : null,
                onSelect: () => setModal({ tipo: "reincorporar", p }),
              },
            ]}
          />
        )
      },
    },
  ]

  const { table } = useDataTable({
    columns: columnas,
    data: q.data?.rows ?? [],
    pageCount: q.data?.pageCount ?? 1,
    getRowId: (r) => String(r.idEvaluacion),
    pageIndex: params.page,
    pageSize: params.pageSize,
    goToPage: (page) => paginar({ page }),
    setPageSize: (pageSize) => paginar({ pageSize, page: 0 }),
    sorting: [],
    setSorting: () => {},
    columnVisibilityStorageKey: "desempeno-participantes-column-visibility",
  })

  const hayFiltros = Boolean(params.buscar || params.tipoEvaluado || params.elegible != null)

  return (
    <>
      <TableScreenHeader>
        {cabecera}
        <TableScreenToolbar>
          <BuscadorFiltros
            id="desempeno-participantes-buscar"
            label="Buscar por nombre o documento"
            buscar={params.buscar}
            filtros={[
              { clave: "tipo", label: "Tipo de evaluado", opciones: tipos.opciones.filter((o) => o.value !== "RECTOR") },
              { clave: "elegible", label: "Elegible", opciones: ELEGIBLE },
            ]}
            valores={{ tipo: params.tipoEvaluado, elegible: search.elegible ?? "" }}
            onCambiar={({ buscar, valores }) =>
              navigate({
                search: (prev) => ({
                  ...prev,
                  buscar: buscar || undefined,
                  tipo: (valores.tipo || undefined) as TipoEvaluado | undefined,
                  elegible: (valores.elegible || undefined) as "S" | "N" | undefined,
                  page: 0,
                }),
                replace: true,
              })
            }
          />
          <TableScreenActions>
            <Button size="sm" variant="outline" color="neutral" disabled={!gestiona} onClick={() => setModal({ tipo: "apoyo", p: null })}>
              <UserGroupAddIcon data-icon="inline-start" />
              Designar apoyo
            </Button>
            <Button size="sm" disabled={!gestiona} onClick={() => setModal({ tipo: "agregar" })}>
              <ControlPointIcon data-icon="inline-start" />
              Agregar participante
            </Button>
          </TableScreenActions>
        </TableScreenToolbar>
      </TableScreenHeader>
      <TableScreenBody>
        <DataTable
          table={table}
          isPending={q.isPending}
          isError={q.isError}
          onRetry={() => void q.refetch()}
          errorMessage={q.error ? getErrorMessage(q.error) : undefined}
          isRowMuted={(row) => row.original.estado === "EXCLUIDA"}
          emptyMessage={hayFiltros ? "No hay participantes para los filtros aplicados." : "El ciclo no tiene participantes."}
        />
        <Pagination
          pageIndex={params.page}
          pageCount={q.data?.pageCount ?? 1}
          canPrev={params.page > 0}
          canNext={params.page < (q.data?.pageCount ?? 1) - 1}
          onPageChange={(page) => paginar({ page })}
          totalCount={q.data?.totalCount ?? 0}
          pageSize={params.pageSize}
          onPageSizeChange={(pageSize) => paginar({ pageSize, page: 0 })}
          viewOptions={<DataTableViewOptions table={table} />}
        />
      </TableScreenBody>

      {modal?.tipo === "ver" && <DialogVerParticipante cicloId={ciclo.id} idEvaluacion={modal.p.idEvaluacion} onClose={() => setModal(null)} />}
      {modal?.tipo === "agregar" && (
        <DialogAgregarParticipante
          ciclo={ciclo}
          onClose={() => setModal(null)}
          onAgregado={(nombre) => {
            setModal(null)
            notify(`${nombre} se agregó al ciclo.`, { variant: "success" })
          }}
        />
      )}
      {modal?.tipo === "excluir" && (
        <DialogExcluirParticipante
          participante={modal.p}
          onClose={() => setModal(null)}
          onHecho={() => {
            setModal(null)
            notify(`${modal.p.funcionario.nombre} quedó excluido del ciclo. Se le avisó con el motivo.`, { variant: "success" })
          }}
        />
      )}
      {modal?.tipo === "reincorporar" && (
        <DialogReincorporarParticipante
          participante={modal.p}
          onClose={() => setModal(null)}
          onHecho={() => {
            setModal(null)
            notify(`${modal.p.funcionario.nombre} se reincorporó al ciclo.`, { variant: "success" })
          }}
        />
      )}
      {modal?.tipo === "apoyo" && (
        <DialogDesignarApoyo
          cicloId={ciclo.id}
          participante={modal.p}
          onClose={() => setModal(null)}
          onHecho={() => {
            setModal(null)
            notify("Apoyo del evaluador designado.", { variant: "success" })
          }}
        />
      )}
    </>
  )
}
