import { ExportDialog } from "@/components/export-dialog"
import {
  TableScreen,
  TableScreenActions,
  TableScreenBody,
  TableScreenHeader,
  TableScreenTitle,
  TableScreenToolbar,
} from "@/components/layout/table-screen"
import { NoticeProvider } from "@/components/notice/notice-context"
import { SearchQueryBar } from "@/components/search/search-query-bar"
import { paths } from "@/config/paths"
import { getErrorMessage } from "@/lib/api-client"

import { exportarEstudiantesDesglose } from "@/features/inicio/api/mutations/exportar-desglose"
import { useOpcionesDesgloseQuery } from "@/features/inicio/api/query/use-desglose-query"
import { useEstudiantesDesgloseQuery } from "@/features/inicio/api/query/use-estudiantes-desglose-query"
import { TablaDesglose } from "@/features/inicio/components/desglose/tabla-desglose"
import { useBusquedaDiferida } from "@/features/inicio/hooks/use-busqueda-diferida"
import { estudiantesDesgloseRoute } from "@/router"

/**
 * Estudiantes de una celda del desglose (H.1.IND.3): p. ej. los que faltan por matricular en el cupo contratado de
 * un oferente. Se llega con el ojo de la fila del desglose y se vuelve con la miga «← Desglose», a la misma
 * agrupación y filtros. Buscar por nombre o documento y Exportar la lista, como el prototipo.
 */
export function EstudiantesDesglosePage() {
  return (
    <NoticeProvider>
      <EstudiantesDesgloseContent />
    </NoticeProvider>
  )
}

function EstudiantesDesgloseContent() {
  const { codigo } = estudiantesDesgloseRoute.useParams()
  const search = estudiantesDesgloseRoute.useSearch()
  const navigate = estudiantesDesgloseRoute.useNavigate()
  const opciones = useOpcionesDesgloseQuery(codigo)
  const params = {
    clave: search.clave ?? 0,
    agruparPor: search.desglose?.agrupar ?? null,
    filtros: search.desglose?.filtros ?? {},
    texto: search.q ?? "",
    page: search.page,
    pageSize: search.pageSize,
  }
  const lista = useEstudiantesDesgloseQuery(codigo, params, { enabled: search.clave != null })
  const d = lista.data
  const { texto, buscar } = useBusquedaDiferida(params.texto, (q) =>
    navigate({ search: (prev) => ({ ...prev, q: q || undefined, page: 0 }), replace: true }),
  )

  const volver = () =>
    navigate({
      to: paths.app.inicioDesglose.getHref(codigo),
      search: { ...search.desglose, page: search.desglose?.page ?? 0, pageSize: search.desglose?.pageSize ?? 50 },
    })

  return (
    <TableScreen>
      <TableScreenHeader>
        <TableScreenTitle
          ruta="Desglose"
          onVolver={volver}
          description={d ? [d.titulo, d.descripcion].filter(Boolean).join(" · ") : undefined}
        >
          {opciones.data ? `${opciones.data.titulo} › Estudiantes` : "Estudiantes"}
        </TableScreenTitle>
        <TableScreenToolbar>
          <SearchQueryBar
            id="estudiantes-desglose-buscar"
            label="Buscar por nombre o documento"
            placeholder="Buscar"
            value={texto}
            onValueChange={buscar}
            onClearAll={() => buscar("")}
            activeFilterCount={0}
          />
          <TableScreenActions>
            <ExportDialog
              texto="Exportar"
              label="Exportar"
              description="La lista de estudiantes con lo buscado."
              disabled={!d || d.filas.length === 0}
              onExport={(format) =>
                exportarEstudiantesDesglose(format, codigo, params, d?.columnas ?? [], [d?.titulo, params.texto && `Buscar: ${params.texto}`].filter(Boolean).join(" · "))
              }
            />
          </TableScreenActions>
        </TableScreenToolbar>
      </TableScreenHeader>
      <TableScreenBody>
        <TablaDesglose
          lista
          desglose={d}
          isPending={!d && !lista.isError}
          isError={lista.isError || search.clave == null}
          onRetry={() => void lista.refetch()}
          errorMessage={search.clave == null ? "Falta la fila del desglose." : lista.error ? getErrorMessage(lista.error) : undefined}
          pageIndex={params.page}
          pageSize={params.pageSize}
          onPageChange={(page) => navigate({ search: (prev) => ({ ...prev, page }), replace: true })}
          onPageSizeChange={(pageSize) => navigate({ search: (prev) => ({ ...prev, pageSize, page: 0 }), replace: true })}
        />
      </TableScreenBody>
    </TableScreen>
  )
}
