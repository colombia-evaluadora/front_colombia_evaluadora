import { NoticeOutlet, NoticeProvider } from "@/components/notice/notice-context"
import { TableScreen, TableScreenBody, TableScreenHeader, TableScreenTabs, TableScreenTitle } from "@/components/layout/table-screen"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { TableSort } from "@/components/table-sort-header"
import { useComunicadosGestionQuery } from "@/features/comunicaciones/comunicados/api/comunicados-gestion"
import { DetalleComunicado } from "@/features/portal/comunicaciones/comunicados/components/detalle-comunicado"
import { ListaComunicados } from "@/features/portal/comunicaciones/comunicados/components/lista-comunicados"
import { portalComunicadosRoute } from "@/router"

export function ComunicadosPortalPage() {
  return (
    <NoticeProvider>
      <ComunicadosPortalContent />
    </NoticeProvider>
  )
}

const VACIO = {
  RECIBIDOS: "No tiene comunicados recibidos.",
  ANTERIORES: "No hay comunicados anteriores.",
}

/** W.16.ACU.1 / W.16.EST.1: comunicados institucionales del estudiante y del acudiente, Recibidos y Anteriores. */
function ComunicadosPortalContent() {
  const search = portalComunicadosRoute.useSearch()
  const navigate = portalComunicadosRoute.useNavigate()
  const pestana = search.pestana ?? "RECIBIDOS"
  const sort: TableSort<"fecha" | "titulo" | "publicadoPor"> = search.sortBy
    ? { key: search.sortBy, dir: search.sortDir ?? "asc" }
    : null
  const lista = useComunicadosGestionQuery({
    pestana,
    page: search.page,
    pageSize: search.pageSize,
    sortBy: search.sortBy,
    sortDir: search.sortDir,
  })
  const actualizar = (cambios: Partial<typeof search>) =>
    void navigate({ search: (prev) => ({ ...prev, ...cambios }), replace: true })

  return (
    <TableScreen>
      <TableScreenHeader>
        <TableScreenTitle>Comunicados institucionales</TableScreenTitle>
        <TableScreenTabs className="pt-2">
          <Tabs
            value={pestana}
            onValueChange={(v) =>
              actualizar({ pestana: v as typeof pestana, comunicado: undefined, page: 0 })
            }
          >
            <TabsList>
              <TabsTrigger value="RECIBIDOS">Recibidos</TabsTrigger>
              <TabsTrigger value="ANTERIORES">Anteriores</TabsTrigger>
            </TabsList>
          </Tabs>
        </TableScreenTabs>
        <NoticeOutlet className="mx-(--screen-spacing) my-4" />
      </TableScreenHeader>
      <TableScreenBody>
        <div className="grid gap-4 lg:grid-cols-2">
          <ListaComunicados
            pagina={lista.data}
            isPending={lista.isPending}
            error={lista.error}
            onRetry={() => void lista.refetch()}
            vacio={VACIO[pestana]}
            seleccionado={search.comunicado}
            onSeleccionar={(id) => actualizar({ comunicado: id })}
            sort={sort}
            onSort={(s) => actualizar({ sortBy: s?.key, sortDir: s?.dir, page: 0 })}
            pageIndex={search.page}
            pageSize={search.pageSize}
            onPage={(page) => actualizar({ page })}
            onPageSize={(pageSize) => actualizar({ pageSize, page: 0 })}
          />
          <DetalleComunicado id={search.comunicado} />
        </div>
      </TableScreenBody>
    </TableScreen>
  )
}
