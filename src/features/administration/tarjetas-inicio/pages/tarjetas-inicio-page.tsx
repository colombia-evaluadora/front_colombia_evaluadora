"use no memo"

import { useState } from "react"
import type { ColumnDef } from "@tanstack/react-table"
import { useNavigate } from "@tanstack/react-router"

import { AccionesFila, anchoAccionesFila, type AccionFila } from "@/components/acciones-fila"
import { DataTable, DataTableColumnHeader, DataTableViewOptions } from "@/components/data-table"
import {
  TableScreen,
  TableScreenActions,
  TableScreenBody,
  TableScreenHeader,
  TableScreenTitle,
  TableScreenToolbar,
} from "@/components/layout/table-screen"
import { NoticeProvider, useNotify } from "@/components/notice/notice-context"
import { Pagination } from "@/components/pagination"
import { Badge } from "@/components/ui/badge"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { Button } from "@/components/ui/button"
import {
  ArchiveIcon,
  ControlPointIcon,
  CopyIcon,
  EyeIcon,
  MegaphoneIcon,
  PencilIcon,
  TrashIcon,
  UnarchiveIcon,
  UsersIcon,
  WarningIcon,
} from "@/components/ui/icons"
import { paths } from "@/config/paths"
import { useDataTable } from "@/hooks/use-data-table"
import { useTablePagination } from "@/hooks/use-table-pagination"
import { getErrorMessage } from "@/lib/api-client"
import { useMenuPermission } from "@/features/navigation/api/use-menu-permission"
import { paginarLocal } from "@/features/administration/conservacion-datos/lib/paginar-local"

import {
  useCatalogosTarjetaQuery,
  useDuplicarTarjeta,
  useEliminarTarjeta,
  useEstadoTarjeta,
  useTarjetasQuery,
} from "@/features/administration/tarjetas-inicio/api/queries"
import {
  BLOQUE_LABELS,
  ESTADO_LABELS,
  MENSAJES,
  ORIGEN_LABELS,
  QUE_MIDE_LABELS,
  graficaEtiqueta,
  type EstadoTarjeta,
  type Tarjeta,
} from "@/features/administration/tarjetas-inicio/api/types"
import { DialogAsignarRoles } from "@/features/administration/tarjetas-inicio/components/dialog-asignar-roles"
import { DialogConfirmar } from "@/features/administration/tarjetas-inicio/components/dialog-confirmar"
import {
  EMPTY_TARJETAS_FILTERS,
  SearchTarjetas,
  type TarjetasFilters,
} from "@/features/administration/tarjetas-inicio/components/search-tarjetas"
import { motivoNoPublicable } from "@/features/administration/tarjetas-inicio/lib/publicable"

const ESTADO_COLOR: Record<EstadoTarjeta, "success" | "warning" | "neutral"> = {
  PUBLICADA: "success",
  BORRADOR: "warning",
  ARCHIVADA: "neutral",
}

const normalizar = (t: string) => t.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase()
const personas = new Intl.NumberFormat("es-CO")

type Confirmacion = { tipo: "publicar" | "archivar" | "eliminar"; tarjeta: Tarjeta }

export function TarjetasInicioPage() {
  return (
    <NoticeProvider>
      <TarjetasInicioContent />
    </NoticeProvider>
  )
}

/**
 * S.14.LIS.1 (Sección 4.5, Regla 52): catálogo de tarjetas del Inicio de toda la instalación, base y propias.
 * Solo el Superadministrador. Una base solo se ve y se asigna a roles; una propia sigue Borrador → Publicada ⇄
 * Archivada y solo un borrador que nunca se publicó se elimina (Regla 55).
 */
function TarjetasInicioContent() {
  const navigate = useNavigate()
  const { notify } = useNotify()
  const permisos = useMenuPermission("TARJETAS_INICIO")
  const paginacion = useTablePagination()
  const [filters, setFilters] = useState<TarjetasFilters>(EMPTY_TARJETAS_FILTERS)
  const [asignando, setAsignando] = useState<Tarjeta | null>(null)
  const [confirmacion, setConfirmacion] = useState<Confirmacion | null>(null)
  const { data = [], isPending, isError, error, refetch } = useTarjetasQuery()
  const { data: catalogos } = useCatalogosTarjetaQuery()
  const roles = catalogos?.roles ?? []
  const listados = catalogos?.listados ?? []

  const onError = (err: unknown) => notify(getErrorMessage(err), { variant: "error" })
  const estado = useEstadoTarjeta({ mutationConfig: { onError } })
  const eliminar = useEliminarTarjeta({ mutationConfig: { onError } })
  const duplicar = useDuplicarTarjeta({
    mutationConfig: { onSuccess: () => notify(MENSAJES.duplicada), onError },
  })

  const editar = permisos.puedeEditar

  function acciones(t: Tarjeta): AccionFila[] {
    const ver: AccionFila = {
      id: "ver",
      label: "Ver detalle",
      icon: <EyeIcon />,
      onSelect: () => navigate({ to: paths.app.tarjetasInicioDetalle.getHref(t.pkTarjeta) }),
    }
    const asignar: AccionFila = {
      id: "roles",
      label: "Asignar a roles",
      icon: <UsersIcon />,
      disabled: !editar || t.estado === "ARCHIVADA",
      onSelect: () => setAsignando(t),
    }
    if (t.origen === "BASE") return [ver, asignar]
    const lista: AccionFila[] = [
      ver,
      {
        id: "modificar",
        label: "Modificar",
        icon: <PencilIcon />,
        disabled: !editar || t.estado === "ARCHIVADA",
        onSelect: () => navigate({ to: paths.app.tarjetasInicioEditar.getHref(t.pkTarjeta) }),
      },
      asignar,
      {
        id: "duplicar",
        label: "Duplicar",
        icon: <CopyIcon />,
        disabled: !permisos.puedeCrear || duplicar.isPending,
        onSelect: () => duplicar.mutate(t.pkTarjeta),
      },
    ]
    if (t.estado === "BORRADOR") {
      const motivo = motivoNoPublicable(t, listados)
      lista.push(
        {
          id: "publicar",
          label: "Publicar",
          icon: <MegaphoneIcon />,
          disabled: !editar || motivo != null,
          motivo,
          onSelect: () => setConfirmacion({ tipo: "publicar", tarjeta: t }),
        },
        {
          id: "eliminar",
          label: "Eliminar",
          icon: <TrashIcon />,
          destructiva: true,
          disabled: !permisos.puedeEliminar || t.publicadaAlgunaVez,
          motivo: t.publicadaAlgunaVez ? "Una tarjeta publicada alguna vez no se elimina: se archiva." : null,
          onSelect: () => setConfirmacion({ tipo: "eliminar", tarjeta: t }),
        },
      )
    } else if (t.estado === "PUBLICADA") {
      lista.push({
        id: "archivar",
        label: "Archivar",
        icon: <ArchiveIcon />,
        disabled: !editar,
        onSelect: () => setConfirmacion({ tipo: "archivar", tarjeta: t }),
      })
    } else {
      lista.push({
        id: "desarchivar",
        label: "Desarchivar",
        icon: <UnarchiveIcon />,
        disabled: !editar || estado.isPending,
        onSelect: () =>
          estado.mutate(
            { id: t.pkTarjeta, estado: "PUBLICADA" },
            { onSuccess: () => notify(MENSAJES.desarchivada) },
          ),
      })
    }
    return lista
  }

  const columns: ColumnDef<Tarjeta>[] = [
    {
      id: "titulo",
      accessorKey: "titulo",
      meta: { label: "Título", className: "min-w-48 whitespace-normal" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Título" />,
      cell: ({ row }) => <span className="font-medium">{row.original.titulo}</span>,
    },
    {
      id: "origen",
      accessorFn: (t) => ORIGEN_LABELS[t.origen],
      meta: { label: "Origen" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Origen" />,
    },
    {
      id: "queMide",
      accessorFn: (t) => QUE_MIDE_LABELS[t.queMide],
      meta: { label: "Qué mide" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Qué mide" />,
    },
    {
      id: "bloque",
      accessorFn: (t) => BLOQUE_LABELS[t.bloque],
      meta: { label: "Bloque" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Bloque" />,
    },
    {
      id: "grafica",
      accessorFn: (t) => graficaEtiqueta(t),
      meta: { label: "Gráfica" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Gráfica" />,
    },
    {
      id: "roles",
      accessorFn: (t) => t.roles.length,
      meta: { label: "Roles", className: "text-center tabular-nums" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Roles" className="justify-center" />,
      cell: ({ row }) => (
        <span title={`${personas.format(row.original.personas)} personas`}>{row.original.roles.length}</span>
      ),
    },
    {
      id: "estado",
      accessorFn: (t) => ESTADO_LABELS[t.estado],
      meta: { label: "Estado" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Estado" />,
      cell: ({ row }) => (
        <span className="inline-flex items-center gap-1.5">
          <Badge variant="soft" color={ESTADO_COLOR[row.original.estado]}>
            {ESTADO_LABELS[row.original.estado]}
          </Badge>
          {/* Publicada antes de poder calcularse: nadie la ve en su Inicio. */}
          {row.original.estado === "PUBLICADA" && row.original.noPublicable && (
            <Tooltip>
              <TooltipTrigger
                render={<span tabIndex={0} className="rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" />}
              >
                <WarningIcon className="size-4 text-yellow" aria-label="No se muestra en el Inicio" />
              </TooltipTrigger>
              <TooltipContent className="max-w-xs">No se muestra en el Inicio. {row.original.noPublicable}</TooltipContent>
            </Tooltip>
          )}
        </span>
      ),
    },
    {
      id: "actions",
      header: () => <span className="sr-only">Acciones</span>,
      cell: ({ row }) => (
        <AccionesFila etiqueta={`Acciones de la tarjeta ${row.original.titulo}`} acciones={acciones(row.original)} />
      ),
      enableSorting: false,
      enableHiding: false,
      size: anchoAccionesFila(6),
    },
  ]

  // La lista es corta (el catálogo de la instalación): búsqueda, filtros, orden y página en el navegador.
  const q = normalizar(filters.q.trim())
  const filtradas = data.filter(
    (t) =>
      (!q || normalizar(t.titulo).includes(q)) &&
      (!filters.origen || t.origen === filters.origen) &&
      (!filters.estado || t.estado === filters.estado) &&
      (!filters.bloque || t.bloque === filters.bloque) &&
      (!filters.queMide || t.queMide === filters.queMide) &&
      (!filters.rol || t.roles.includes(Number(filters.rol))),
  )
  const ordenPorTitulo = paginacion.sorting.length ? paginacion : { ...paginacion, sorting: [{ id: "titulo", desc: false }] }
  const { pagina, pageCount, pageIndex } = paginarLocal(filtradas, ordenPorTitulo, (t, col) =>
    col === "roles" ? t.roles.length : col === "grafica" ? graficaEtiqueta(t) : String(t[col as keyof Tarjeta] ?? ""),
  )
  const { table } = useDataTable({
    columns,
    data: pagina,
    pageCount,
    getRowId: (t) => String(t.pkTarjeta),
    ...paginacion,
    pageIndex,
    columnVisibilityStorageKey: "tarjetas-inicio-column-visibility",
  })

  const propias = data.filter((t) => t.origen === "PROPIA").length
  const conFiltros = Object.values(filters).some(Boolean)

  async function confirmar() {
    if (!confirmacion) return
    const { tipo, tarjeta } = confirmacion
    try {
      if (tipo === "eliminar") {
        await eliminar.mutateAsync(tarjeta.pkTarjeta)
        notify(MENSAJES.eliminada)
      } else {
        await estado.mutateAsync({ id: tarjeta.pkTarjeta, estado: tipo === "publicar" ? "PUBLICADA" : "ARCHIVADA" })
        notify(tipo === "publicar" ? MENSAJES.publicada : MENSAJES.archivada)
      }
      setConfirmacion(null)
    } catch {
      // El aviso de error ya lo puso la mutación; el modal se cierra para que se vea.
      setConfirmacion(null)
    }
  }

  const t = confirmacion?.tarjeta
  const nRoles = t?.roles.length ?? 0

  return (
    <TableScreen>
      <TableScreenHeader>
        <TableScreenTitle>Tarjetas del Inicio</TableScreenTitle>
        <TableScreenToolbar>
          <SearchTarjetas
            filters={filters}
            roles={roles}
            applyFilters={(f) => {
              setFilters(f)
              paginacion.goToPage(0)
            }}
          />
          {permisos.puedeCrear ? (
            <TableScreenActions>
              <Button color="primary" size="sm" onClick={() => navigate({ to: paths.app.tarjetasInicioNueva.getHref() })}>
                <ControlPointIcon data-icon="inline-start" />
                Nueva tarjeta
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
          isRowMuted={(row) => row.original.estado === "ARCHIVADA"}
          emptyMessage={
            conFiltros ? "Ninguna tarjeta coincide con la búsqueda." : "Aún no hay tarjetas del Inicio."
          }
        />
        {!isPending && !conFiltros && propias === 0 ? (
          <div className="flex items-center justify-between gap-4 rounded-md border border-dashed border-border px-4 py-3 text-sm text-muted-foreground">
            Aún no hay tarjetas propias. Use + Nueva tarjeta para crear la primera.
            {permisos.puedeCrear ? (
              <Button color="primary" size="sm" onClick={() => navigate({ to: paths.app.tarjetasInicioNueva.getHref() })}>
                <ControlPointIcon data-icon="inline-start" />
                Nueva tarjeta
              </Button>
            ) : null}
          </div>
        ) : null}
        <Pagination
          viewOptions={<DataTableViewOptions table={table} />}
          pageIndex={pageIndex}
          pageCount={pageCount}
          canPrev={pageIndex > 0}
          canNext={pageIndex < pageCount - 1}
          onPageChange={paginacion.goToPage}
          totalCount={filtradas.length}
          pageSize={paginacion.pageSize}
          onPageSizeChange={paginacion.setPageSize}
        />
      </TableScreenBody>

      {asignando ? (
        <DialogAsignarRoles
          tarjeta={asignando}
          roles={roles}
          onClose={() => setAsignando(null)}
          onGuardado={() => {
            setAsignando(null)
            notify(MENSAJES.roles)
          }}
        />
      ) : null}

      <DialogConfirmar
        open={confirmacion?.tipo === "publicar"}
        titulo={`Publicar «${t?.titulo ?? ""}»`}
        texto={`La verán, como Nueva, sin activar, las personas de ${nRoles} ${nRoles === 1 ? "rol" : "roles"} que tengan Acceso a ${t?.vistaOrigen || "su vista de origen"}.`}
        accion="Publicar"
        icono={<MegaphoneIcon data-icon="inline-start" />}
        pendiente={estado.isPending}
        onConfirmar={confirmar}
        onClose={() => setConfirmacion(null)}
      />
      <DialogConfirmar
        open={confirmacion?.tipo === "archivar"}
        titulo={`Archivar «${t?.titulo ?? ""}»`}
        texto={`Dejará de verse en el Inicio de las personas de ${nRoles} ${nRoles === 1 ? "rol" : "roles"}. Podrá desarchivarla.`}
        accion="Archivar"
        icono={<ArchiveIcon data-icon="inline-start" />}
        pendiente={estado.isPending}
        onConfirmar={confirmar}
        onClose={() => setConfirmacion(null)}
      />
      <DialogConfirmar
        open={confirmacion?.tipo === "eliminar"}
        titulo={`Eliminar «${t?.titulo ?? ""}»`}
        accion="Eliminar"
        icono={<TrashIcon data-icon="inline-start" />}
        destructiva
        pendiente={eliminar.isPending}
        onConfirmar={confirmar}
        onClose={() => setConfirmacion(null)}
      />
    </TableScreen>
  )
}

