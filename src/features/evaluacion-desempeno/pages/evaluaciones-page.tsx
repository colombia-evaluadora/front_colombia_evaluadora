"use no memo"

import { useState } from "react"
import type { ColumnDef } from "@tanstack/react-table"
import { useNavigate } from "@tanstack/react-router"

import { AccionesFila, anchoAccionesFila, type AccionFila } from "@/components/acciones-fila"
import { DataTable, DataTableViewOptions } from "@/components/data-table"
import { ExportDialog } from "@/components/export-dialog"
import { TableScreen, TableScreenActions, TableScreenBody, TableScreenHeader, TableScreenTitle, TableScreenToolbar } from "@/components/layout/table-screen"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { NoticeProvider, useNotify } from "@/components/notice/notice-context"
import { Pagination } from "@/components/pagination"
import { Button } from "@/components/ui/button"
import { BellIcon, ClipboardTextIcon, EyeIcon, PaperclipIcon, ProhibitIcon, StarIcon, UserSwitchIcon } from "@/components/ui/icons"
import { Skeleton } from "@/components/ui/skeleton"
import { paths } from "@/config/paths"
import { useDataTable } from "@/hooks/use-data-table"
import { getErrorMessage } from "@/lib/api-client"
import { downloadReport } from "@/lib/report-client"

import { useContextoDesempenoQuery } from "@/features/evaluacion-desempeno/api/query/use-configuracion-query"
import { toEvaluacionesBody, useEvaluacionesQuery } from "@/features/evaluacion-desempeno/api/query/use-evaluaciones-query"
import type { EstadoEvaluacion, EvaluacionesParams, EvaluacionResumen, TipoEvaluado } from "@/features/evaluacion-desempeno/api/types"
import { BuscadorFiltros } from "@/features/evaluacion-desempeno/components/buscador-filtros"
import { EstadoEvaluacionBadge } from "@/features/evaluacion-desempeno/components/ciclos/estados"
import {
  ConFicha,
  DialogAnularEvaluacion,
  DialogAnularPorAutoridad,
  DialogReasignarEvaluador,
  DialogRecordarCompromisos,
} from "@/features/evaluacion-desempeno/components/evaluaciones/dialogos-evaluaciones"
import { DialogRegistrarSeguimiento } from "@/features/evaluacion-desempeno/components/ficha/dialog-seguimiento"
import { DialogAportarEvidencia } from "@/features/evaluacion-desempeno/components/ficha/dialogos-evidencia"
import { SelectorFuncionMock } from "@/features/evaluacion-desempeno/components/selector-funcion-mock"
import { useLista } from "@/features/evaluacion-desempeno/hooks/use-lista"
import { accionesFilaTerritorial } from "@/features/evaluacion-desempeno/lib/ficha"
import { opcionesCiclo, fecha } from "@/features/evaluacion-desempeno/lib/formato"
import { desempenoEvaluacionesRoute } from "@/router"

/** Años del filtro Ciclo: desde el primer ciclo del sistema (2024) hasta el actual. */
const SI_NO = [
  { value: "S", label: "Sí" },
  { value: "N", label: "No" },
]

type Modal =
  | { tipo: "seguimiento" | "evidencia" | "anular" | "autoridad" | "reasignar"; e: EvaluacionResumen }
  | { tipo: "recordar" }

/** Por qué una acción de la fila no aplica (tooltip del ícono deshabilitado). */
function motivo(e: EvaluacionResumen, accion: "ficha" | "seguimiento" | "evidencia" | "valoracion" | "anular" | "reasignar" | "autoridad") {
  const enSeguimiento = e.estado === "EN_SEGUIMIENTO"
  switch (accion) {
    case "ficha":
      return "La entidad territorial no abre la ficha: no ve el contenido de la evaluación."
    case "seguimiento":
      return enSeguimiento ? "No hay seguimientos por registrar." : "Los seguimientos se registran con la evaluación En seguimiento."
    case "evidencia":
      return e.funcion === "SUPERIOR" ? "El superior jerárquico no aporta evidencias." : "Las evidencias se aportan con la evaluación En seguimiento."
    case "valoracion":
      if (e.funcion !== "EVALUADOR") return "La valoración la registra el evaluador."
      if (e.conSolicitud) return "Hay una solicitud sobre el evaluador sin decidir."
      return "La evaluación ya tiene su valoración final."
    case "anular":
      if (e.funcion === "APOYO") return "El apoyo del evaluador no anula evaluaciones."
      return e.funcion === "SUPERIOR"
        ? "El superior jerárquico anula después de la notificación y antes de que quede En firme."
        : "El evaluador anula antes de notificar; después, el superior jerárquico."
    case "reasignar":
      return "Solo se reasigna el evaluador de una evaluación en curso."
    case "autoridad":
      return "Solo se anula por decisión de autoridad una evaluación En firme."
  }
}

/**
 * Evaluaciones (D.2.LIS; informe, Sección 10). Cada persona ve las evaluaciones donde es evaluador, apoyo o superior
 * jerárquico, con las acciones que su función permite en cada estado; el Administrador territorial ve las de su
 * alcance, sin abrir la ficha, para reasignar al evaluador y anular por decisión de autoridad (D.2.LIS.5 y 6, D.2.FIC.9);
 * si además es superior jerárquico o evaluador del caso, tiene también las acciones de esa función.
 * Nunca calificaciones (Regla 3).
 */
export function EvaluacionesPage() {
  return (
    <NoticeProvider>
      <TableScreen>
        <SelectorFuncionMock />
        <EvaluacionesContent />
      </TableScreen>
    </NoticeProvider>
  )
}

function EvaluacionesContent() {
  const contexto = useContextoDesempenoQuery()
  if (!contexto.data) {
    return (
      <>
        <TableScreenHeader>
          <TableScreenTitle>Evaluaciones</TableScreenTitle>
        </TableScreenHeader>
        <TableScreenBody>{contexto.isError ? <ErrorNoticeBanner error={contexto.error} /> : <Skeleton className="h-96 w-full" />}</TableScreenBody>
      </>
    )
  }
  const territorial = contexto.data.nivel === "TERRITORIAL" && contexto.data.puedeGestionarCiclos
  return <ListadoEvaluaciones territorial={territorial} esEvaluador={contexto.data.esEvaluador} />
}

function ListadoEvaluaciones({ territorial, esEvaluador }: { territorial: boolean; esEvaluador: boolean }) {
  const { notify } = useNotify()
  const navigate = useNavigate()
  const search = desempenoEvaluacionesRoute.useSearch()
  const navegar = desempenoEvaluacionesRoute.useNavigate()
  const estados = useLista("ED_ESTADO_EVALUACION")
  const tipos = useLista("ED_TIPO_EVALUADO")
  const [modal, setModal] = useState<Modal | null>(null)
  const params: EvaluacionesParams = {
    buscar: search.buscar ?? "",
    ciclo: search.ciclo ?? null,
    estado: search.estado ?? "",
    tipoEvaluado: search.tipo ?? "",
    conPendientes: search.pendientes ? search.pendientes === "S" : null,
    page: search.page,
    pageSize: search.pageSize,
  }
  const q = useEvaluacionesQuery(params)
  const paginar = (p: { page?: number; pageSize?: number }) => navegar({ search: (prev) => ({ ...prev, ...p }), replace: true })
  const abrirFicha = (e: EvaluacionResumen, pestana?: "valoracion") =>
    navigate({ to: paths.app.desempenoEvaluacionDetalle.getHref(e.id), search: pestana ? { pestana } : {} })

  const accionesEvaluador = (e: EvaluacionResumen): AccionFila[] => [
    {
      id: "ficha",
      label: "Abrir ficha",
      icon: <EyeIcon />,
      disabled: !e.puede.abrirFicha,
      motivo: e.puede.abrirFicha ? null : motivo(e, "ficha"),
      onSelect: () => abrirFicha(e),
    },
    {
      id: "seguimiento",
      label: "Registrar seguimiento",
      icon: <ClipboardTextIcon />,
      disabled: !e.puede.registrarSeguimiento,
      motivo: e.puede.registrarSeguimiento ? null : motivo(e, "seguimiento"),
      onSelect: () => setModal({ tipo: "seguimiento", e }),
    },
    {
      id: "evidencia",
      label: "Aportar evidencia",
      icon: <PaperclipIcon />,
      disabled: !e.puede.aportarEvidencia,
      motivo: e.puede.aportarEvidencia ? null : motivo(e, "evidencia"),
      onSelect: () => setModal({ tipo: "evidencia", e }),
    },
    {
      id: "valoracion",
      label: "Registrar valoración final",
      icon: <StarIcon />,
      disabled: !e.puede.registrarValoracion,
      motivo: e.puede.registrarValoracion ? null : motivo(e, "valoracion"),
      onSelect: () => abrirFicha(e, "valoracion"),
    },
    {
      id: "anular",
      label: "Anular evaluación",
      icon: <ProhibitIcon />,
      destructiva: true,
      disabled: !e.puede.anular,
      motivo: e.puede.anular ? null : motivo(e, "anular"),
      onSelect: () => setModal({ tipo: "anular", e }),
    },
  ]

  const accionesTerritorial = (e: EvaluacionResumen): AccionFila[] => [
    ...accionesEvaluador(e),
    {
      id: "reasignar",
      label: "Reasignar al evaluador",
      icon: <UserSwitchIcon />,
      disabled: !e.puede.reasignarEvaluador,
      motivo: e.puede.reasignarEvaluador ? null : motivo(e, "reasignar"),
      onSelect: () => setModal({ tipo: "reasignar", e }),
    },
    {
      id: "autoridad",
      label: "Anular por decisión de autoridad",
      icon: <ProhibitIcon />,
      destructiva: true,
      disabled: !e.puede.anularAutoridad,
      motivo: e.puede.anularAutoridad ? null : motivo(e, "autoridad"),
      onSelect: () => setModal({ tipo: "autoridad", e }),
    },
  ]
  const idsTerritorial = (e: EvaluacionResumen): string[] => accionesFilaTerritorial(e.funcion)
  const maxAcciones = territorial ? Math.max(3, ...(q.data?.rows ?? []).map((e) => idsTerritorial(e).length)) : 5

  const centrado = (texto: string) => <span className="block text-center">{texto}</span>
  const columnas: ColumnDef<EvaluacionResumen>[] = [
    {
      id: "funcionario",
      accessorFn: (e) => e.funcionario.nombre,
      header: "Funcionario",
      meta: { label: "Funcionario" },
      enableSorting: false,
      cell: ({ row }) => (
        <div className="flex flex-col">
          <span className="whitespace-normal [overflow-wrap:anywhere]">{row.original.funcionario.nombre}</span>
          {/* Marca, no estado (PLAN): va debajo del nombre como las demás marcas de fila. */}
          {row.original.conSolicitud ? <span className="text-xs font-medium text-orange">Con solicitud sobre el evaluador</span> : null}
        </div>
      ),
    },
    ...(territorial
      ? [
          {
            id: "establecimiento",
            accessorKey: "establecimiento",
            header: "Establecimiento",
            meta: { label: "Establecimiento" },
            enableSorting: false,
          } satisfies ColumnDef<EvaluacionResumen>,
        ]
      : []),
    {
      id: "tipoEvaluado",
      accessorKey: "tipoEvaluado",
      header: "Tipo de evaluado",
      meta: { label: "Tipo de evaluado" },
      enableSorting: false,
      cell: ({ row }) => tipos.etiqueta(row.original.tipoEvaluado),
    },
    {
      id: "ciclo",
      accessorKey: "ciclo",
      header: () => centrado("Ciclo"),
      meta: { label: "Ciclo" },
      enableSorting: false,
      cell: ({ row }) => <span className="block text-center tabular-nums">{row.original.ciclo}</span>,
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
      id: "etapaActual",
      accessorFn: (e) => e.etapaActual ?? "",
      header: "Etapa actual",
      meta: { label: "Etapa actual" },
      enableSorting: false,
      cell: ({ row }) => row.original.etapaActual ?? "—",
    },
    ...(territorial
      ? [
          {
            id: "enFirmeDesde",
            accessorFn: (e: EvaluacionResumen) => e.enFirmeDesde ?? "",
            header: "En firme desde",
            meta: { label: "En firme desde" },
            enableSorting: false,
            cell: ({ row }) => <span className="tabular-nums">{fecha(row.original.enFirmeDesde)}</span>,
          } satisfies ColumnDef<EvaluacionResumen>,
        ]
      : [
          {
            id: "limite",
            accessorFn: (e: EvaluacionResumen) => e.limite ?? "",
            header: "Fecha límite",
            meta: { label: "Fecha límite" },
            enableSorting: false,
            cell: ({ row }) => <span className="tabular-nums">{fecha(row.original.limite)}</span>,
          } satisfies ColumnDef<EvaluacionResumen>,
          {
            id: "pendientes",
            accessorKey: "pendientes",
            header: () => centrado("Pendientes"),
            meta: { label: "Pendientes" },
            enableSorting: false,
            cell: ({ row }) => <span className="block text-center tabular-nums">{row.original.pendientes}</span>,
          } satisfies ColumnDef<EvaluacionResumen>,
        ]),
    {
      id: "actions",
      header: () => <span className="sr-only">Acciones</span>,
      enableSorting: false,
      enableHiding: false,
      size: anchoAccionesFila(maxAcciones),
      cell: ({ row }) => (
        <AccionesFila
          etiqueta={`Acciones de la evaluación de ${row.original.funcionario.nombre}`}
          acciones={territorial ? accionesTerritorial(row.original).filter((a) => idsTerritorial(row.original).includes(a.id)) : accionesEvaluador(row.original)}
        />
      ),
    },
  ]

  const { table } = useDataTable({
    columns: columnas,
    data: q.data?.rows ?? [],
    pageCount: q.data?.pageCount ?? 1,
    getRowId: (r) => String(r.id),
    pageIndex: params.page,
    pageSize: params.pageSize,
    goToPage: (page) => paginar({ page }),
    setPageSize: (pageSize) => paginar({ pageSize, page: 0 }),
    sorting: [],
    setSorting: () => {},
    columnVisibilityStorageKey: territorial ? "desempeno-evaluaciones-territorial-column-visibility" : "desempeno-evaluaciones-column-visibility",
  })

  const hayFiltros = Boolean(params.buscar || params.ciclo || params.estado || params.tipoEvaluado || params.conPendientes != null)
  const hecho = (texto: string) => {
    setModal(null)
    notify(texto, { variant: "success" })
  }

  return (
    <>
      <TableScreenHeader>
        <TableScreenTitle>Evaluaciones</TableScreenTitle>
        <TableScreenToolbar>
          <BuscadorFiltros
            id="desempeno-evaluaciones-buscar"
            label="Buscar por nombre o documento"
            buscar={params.buscar}
            filtros={[
              { clave: "ciclo", label: "Ciclo", opciones: opcionesCiclo() },
              { clave: "estado", label: "Estado", opciones: estados.opciones },
              { clave: "tipo", label: "Tipo de evaluado", opciones: tipos.opciones },
              ...(territorial ? [] : [{ clave: "pendientes", label: "Con pendientes", opciones: SI_NO }]),
            ]}
            valores={{
              ciclo: params.ciclo ? String(params.ciclo) : "",
              estado: params.estado,
              tipo: params.tipoEvaluado,
              pendientes: search.pendientes ?? "",
            }}
            onCambiar={({ buscar, valores }) =>
              navegar({
                search: (prev) => ({
                  ...prev,
                  buscar: buscar || undefined,
                  ciclo: valores.ciclo ? Number(valores.ciclo) : undefined,
                  estado: (valores.estado || undefined) as EstadoEvaluacion | undefined,
                  tipo: (valores.tipo || undefined) as TipoEvaluado | undefined,
                  pendientes: (valores.pendientes || undefined) as "S" | "N" | undefined,
                  page: 0,
                }),
                replace: true,
              })
            }
          />
          <TableScreenActions>
            {territorial ? null : (
              <Button size="sm" variant="outline" color="neutral" disabled={!esEvaluador} onClick={() => setModal({ tipo: "recordar" })}>
                <BellIcon data-icon="inline-start" />
                Recordar compromisos
              </Button>
            )}
            <ExportDialog
              label="Exportar evaluaciones"
              description="Exporta las evaluaciones con los filtros aplicados: funcionario, estado y etapa, sin calificaciones."
              texto="Exportar"
              onExport={(format) =>
                downloadReport("ed-evaluaciones", {
                  format,
                  filters: toEvaluacionesBody({ ...params, page: 0 }),
                  columns: ["funcionario", "estado", "etapa"],
                })
              }
            />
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
          isRowMuted={(row) => row.original.estado === "EXCLUIDA" || row.original.estado === "ANULADA"}
          emptyMessage={hayFiltros ? "No hay evaluaciones para los filtros aplicados." : "No tiene evaluaciones a su cargo."}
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

      {modal?.tipo === "seguimiento" && (
        <ConFicha id={modal.e.id} onClose={() => setModal(null)}>
          {(ficha) => (
            <DialogRegistrarSeguimiento
              ficha={ficha}
              onClose={() => setModal(null)}
              onHecho={() => hecho(ficha.funcion === "APOYO" ? "Observaciones del apoyo registradas." : "Seguimiento registrado.")}
            />
          )}
        </ConFicha>
      )}
      {modal?.tipo === "evidencia" && (
        <ConFicha id={modal.e.id} onClose={() => setModal(null)}>
          {(ficha) => <DialogAportarEvidencia ficha={ficha} onClose={() => setModal(null)} onHecho={() => hecho("Evidencia aportada a la carpeta.")} />}
        </ConFicha>
      )}
      {modal?.tipo === "anular" && (
        <DialogAnularEvaluacion
          evaluacion={modal.e}
          onClose={() => setModal(null)}
          onHecho={() => hecho(`Se anuló la evaluación de ${modal.e.funcionario.nombre}.`)}
        />
      )}
      {modal?.tipo === "autoridad" && (
        <DialogAnularPorAutoridad
          evaluacion={modal.e}
          onClose={() => setModal(null)}
          onHecho={() => hecho(`Se anuló la evaluación de ${modal.e.funcionario.nombre} por decisión de autoridad.`)}
        />
      )}
      {modal?.tipo === "reasignar" && (
        <DialogReasignarEvaluador
          evaluacion={modal.e}
          onClose={() => setModal(null)}
          onHecho={(nombre) => hecho(`${nombre} es ahora el evaluador de ${modal.e.funcionario.nombre}.`)}
        />
      )}
      {modal?.tipo === "recordar" && (
        <DialogRecordarCompromisos
          onClose={() => setModal(null)}
          onHecho={(n) => hecho(n ? `Se envió el recordatorio de compromisos a ${n} ${n === 1 ? "persona" : "personas"}.` : "No hay recordatorios por enviar: no quedan compromisos pendientes o ya se enviaron hoy.")}
        />
      )}
    </>
  )
}
