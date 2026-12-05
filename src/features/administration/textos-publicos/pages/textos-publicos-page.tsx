"use no memo"

import { useState } from "react"
import type { ColumnDef } from "@tanstack/react-table"
import { useNavigate } from "@tanstack/react-router"

import { AccionesFila, anchoAccionesFila } from "@/components/acciones-fila"
import { DataTable, DataTableColumnHeader, DataTableViewOptions } from "@/components/data-table"
import {
  TableScreen,
  TableScreenActions,
  TableScreenBody,
  TableScreenHeader,
  TableScreenTabs,
  TableScreenTitle,
  TableScreenToolbar,
} from "@/components/layout/table-screen"
import { NoticeProvider, useNotify } from "@/components/notice/notice-context"
import { Pagination } from "@/components/pagination"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ControlPointIcon, CopyIcon, EyeIcon, MegaphoneIcon, PencilIcon } from "@/components/ui/icons"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { paths } from "@/config/paths"
import { useDataTable } from "@/hooks/use-data-table"
import { useTablePagination } from "@/hooks/use-table-pagination"
import { getErrorMessage } from "@/lib/api-client"
import { textosPublicosRoute } from "@/router"
import { useMenuPermission } from "@/features/navigation/api/use-menu-permission"
import { paginarLocal } from "@/features/administration/conservacion-datos/lib/paginar-local"

import { useVersionesQuery } from "@/features/administration/textos-publicos/api/queries"
import {
  ESTADO_VERSION_LABELS,
  MENSAJES,
  PAGINA_PUBLICA,
  TEXTOS,
  TEXTO_LABELS,
  type EstadoVersion,
  type TextoPublico,
  type VersionTexto,
} from "@/features/administration/textos-publicos/api/types"
import { DialogPublicar } from "@/features/administration/textos-publicos/components/dialog-publicar"
import { fechaCorta } from "@/features/administration/textos-publicos/lib/texto"

const ESTADO_COLOR: Record<EstadoVersion, "success" | "warning" | "info" | "neutral"> = {
  VIGENTE: "success",
  BORRADOR: "warning",
  PROGRAMADA: "info",
  ANTERIOR: "neutral",
}

export function TextosPublicosPage() {
  return (
    <NoticeProvider>
      <TextosPublicosContent />
    </NoticeProvider>
  )
}

/**
 * S.13.TXT.1 y 1a (Sección 13.9): los dos textos de las páginas públicas, cada uno en su pestaña con la versión
 * vigente y el historial. Solo el Superadministrador (acceso y guardado). Una versión vigente o anterior no se
 * modifica ni se elimina; cada texto tiene a lo sumo un borrador.
 */
function TextosPublicosContent() {
  const navigate = useNavigate()
  const { notify } = useNotify()
  const search = textosPublicosRoute.useSearch()
  const texto: TextoPublico = search.tab ?? "politica"
  const permisos = useMenuPermission("TEXTOS_PUBLICOS")
  const paginacion = useTablePagination()
  const [publicando, setPublicando] = useState<VersionTexto | null>(null)
  const { data = [], isPending, isError, error, refetch } = useVersionesQuery(texto)

  const vigente = data.find((v) => v.estado === "VIGENTE")
  const borrador = data.find((v) => v.estado === "BORRADOR")
  const puedeEditar = permisos.puedeEditar

  const irANueva = (desde?: number) =>
    navigate({
      to: paths.app.textosPublicosNueva.getHref(texto),
      search: desde ? { desde } : {},
    })

  const columns: ColumnDef<VersionTexto>[] = [
    {
      id: "version",
      accessorKey: "version",
      meta: { label: "Versión", className: "text-center tabular-nums" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Versión" className="justify-center" />,
    },
    {
      id: "estado",
      accessorFn: (v) => ESTADO_VERSION_LABELS[v.estado],
      meta: { label: "Estado" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Estado" />,
      cell: ({ row }) => (
        <Badge variant="soft" color={ESTADO_COLOR[row.original.estado]}>
          {ESTADO_VERSION_LABELS[row.original.estado]}
        </Badge>
      ),
    },
    {
      id: "vigenteDesde",
      accessorFn: (v) => v.vigenteDesde ?? "",
      meta: { label: "Vigente desde", className: "tabular-nums" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Vigente desde" />,
      cell: ({ row }) => fechaCorta(row.original.vigenteDesde),
    },
    {
      id: "requiereAceptacion",
      accessorFn: (v) => (v.requiereAceptacion == null ? "" : v.requiereAceptacion ? "Sí" : "No"),
      meta: { label: "Requiere nueva aceptación" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Requiere nueva aceptación" />,
      // Sin publicar todavía no se decidió; una anterior ya no pide nada (como el prototipo).
      cell: ({ row }) =>
        row.original.estado === "ANTERIOR" ? "—" : row.original.requiereAceptacion ? "Sí" : "No",
    },
    {
      id: "modificadoPor",
      accessorKey: "modificadoPor",
      meta: { label: "Última modificación por" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Última modificación por" />,
    },
    {
      id: "actions",
      header: () => <span className="sr-only">Acciones</span>,
      cell: ({ row }) => {
        const v = row.original
        const esBorrador = v.estado === "BORRADOR"
        return (
          <AccionesFila
            etiqueta={`Acciones de la versión ${v.version}`}
            acciones={[
              {
                id: "ver",
                label: "Ver",
                icon: <EyeIcon />,
                onSelect: () => navigate({ to: paths.app.textosPublicosDetalle.getHref(texto, v.pkVersion) }),
              },
              {
                id: "modificar",
                label: "Modificar",
                icon: <PencilIcon />,
                disabled: !puedeEditar || !esBorrador,
                motivo: esBorrador ? null : "Una versión publicada no se modifica ni se elimina.",
                onSelect: () => navigate({ to: paths.app.textosPublicosEditar.getHref(texto, v.pkVersion) }),
              },
              {
                id: "publicar",
                label: "Publicar",
                icon: <MegaphoneIcon />,
                disabled: !puedeEditar || !esBorrador,
                motivo: esBorrador ? null : "Solo se publica un borrador.",
                onSelect: () => setPublicando(v),
              },
              {
                id: "desde",
                label: "Nueva versión desde esta",
                icon: <CopyIcon />,
                disabled: !puedeEditar || borrador != null,
                motivo: borrador ? MENSAJES.unBorrador : null,
                onSelect: () => irANueva(v.pkVersion),
              },
            ]}
          />
        )
      },
      enableSorting: false,
      enableHiding: false,
      size: anchoAccionesFila(4),
    },
  ]

  const ordenPorVersion = paginacion.sorting.length
    ? paginacion
    : { ...paginacion, sorting: [{ id: "version", desc: true }] }
  const { pagina, pageCount, pageIndex } = paginarLocal(data, ordenPorVersion, (v, col) =>
    col === "version" ? v.version : String(v[col as keyof VersionTexto] ?? ""),
  )
  const { table } = useDataTable({
    columns,
    data: pagina,
    pageCount,
    getRowId: (v) => String(v.pkVersion),
    ...paginacion,
    pageIndex,
    columnVisibilityStorageKey: "textos-publicos-column-visibility",
  })

  return (
    <TableScreen>
      <TableScreenHeader>
        <TableScreenTitle>Textos públicos</TableScreenTitle>
        <TableScreenTabs>
          <Tabs
            value={texto}
            onValueChange={(t) =>
              navigate({ to: paths.app.textosPublicos.getHref(), search: t === "politica" ? {} : { tab: t as TextoPublico } })
            }
            aria-label="Textos públicos"
          >
            <TabsList className="border-b-0">
              {TEXTOS.map((t) => (
                <TabsTrigger key={t} value={t}>
                  {TEXTO_LABELS[t]}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </TableScreenTabs>
        <TableScreenToolbar>
          <p className="text-sm text-muted-foreground">
            {vigente
              ? `Versión vigente: ${vigente.version}, desde el ${fechaCorta(vigente.vigenteDesde)}. La página pública ${PAGINA_PUBLICA[texto]} muestra esta versión.`
              : `Aún no hay una versión vigente: la página pública ${PAGINA_PUBLICA[texto]} muestra un texto indicativo.`}
          </p>
          {puedeEditar ? (
            <TableScreenActions>
              <Button
                color="primary"
                size="sm"
                disabled={borrador != null}
                title={borrador ? MENSAJES.unBorrador : undefined}
                onClick={() => irANueva(vigente?.pkVersion)}
              >
                <ControlPointIcon data-icon="inline-start" />
                Nueva versión
              </Button>
            </TableScreenActions>
          ) : null}
        </TableScreenToolbar>
      </TableScreenHeader>
      <TableScreenBody>
        <DataTable
          table={table}
          isPending={isPending}
          isError={isError}
          onRetry={refetch}
          errorMessage={error ? getErrorMessage(error) : undefined}
          isRowMuted={(row) => row.original.estado === "ANTERIOR"}
          // La fila Vigente se resalta (Sección 13.9).
          isRowHighlighted={(row) => row.original.estado === "VIGENTE"}
          emptyMessage="Aún no hay versiones de este texto."
        />
        <Pagination
          viewOptions={<DataTableViewOptions table={table} />}
          pageIndex={pageIndex}
          pageCount={pageCount}
          canPrev={pageIndex > 0}
          canNext={pageIndex < pageCount - 1}
          onPageChange={paginacion.goToPage}
          totalCount={data.length}
          pageSize={paginacion.pageSize}
          onPageSizeChange={paginacion.setPageSize}
        />
      </TableScreenBody>
      {publicando ? (
        <DialogPublicar
          borrador={publicando}
          vigente={vigente}
          onClose={() => setPublicando(null)}
          onPublicada={(v) => {
            setPublicando(null)
            notify(v.estado === "VIGENTE" ? MENSAJES.publicada : MENSAJES.programada(fechaCorta(v.vigenteDesde)))
          }}
        />
      ) : null}
    </TableScreen>
  )
}
