import { useNavigate } from "@tanstack/react-router"

import { TableScreen, TableScreenBody, TableScreenHeader, TableScreenTitle } from "@/components/layout/table-screen"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { NoticeProvider } from "@/components/notice/notice-context"
import { Skeleton } from "@/components/ui/skeleton"
import { paths } from "@/config/paths"
import { configuracionReportesDocumentoConfigurarRoute } from "@/router"

import { useDocumentoQuery } from "@/features/configuracion-reportes/api/query/use-documento-query"
import { DocumentoConfigurarContenido } from "@/features/configuracion-reportes/components/documento-configurar-contenido"

/**
 * Configurar un documento (R.1.TEX, FIR, ACC): el documento con sus pestañas. El detalle trae el valor efectivo de cada
 * una; el Superadministrador (solo lectura) lo ve sin controles de edición y elige el establecimiento desde el listado.
 */
export function DocumentoConfigurarPage() {
  return (
    <NoticeProvider>
      <TableScreen>
        <Pantalla />
      </TableScreen>
    </NoticeProvider>
  )
}

function Pantalla() {
  const navigate = useNavigate()
  const { id } = configuracionReportesDocumentoConfigurarRoute.useParams()
  const { nombre, establecimiento, lista } = configuracionReportesDocumentoConfigurarRoute.useSearch()
  const documento = { id: Number(id), establecimiento: establecimiento ?? null }
  const q = useDocumentoQuery(documento)
  const volver = () =>
    navigate({
      to: paths.app.configuracionReportesDocumentos.getHref(),
      search: { ...lista, ...(establecimiento != null ? { establecimiento } : {}) },
    })

  if (!q.data) {
    return (
      <>
        <TableScreenHeader>
          <TableScreenTitle ruta="Documentos" onVolver={volver}>
            {nombre || "Configurar documento"}
          </TableScreenTitle>
        </TableScreenHeader>
        <TableScreenBody>{q.isError ? <ErrorNoticeBanner error={q.error} /> : <Skeleton className="h-96 w-full" />}</TableScreenBody>
      </>
    )
  }

  // Al guardar o restablecer cambia la fecha de modificación: el formulario se vuelve a armar con lo guardado.
  return <DocumentoConfigurarContenido key={`${q.data.estado}|${q.data.ultimaModificacion}`} detalle={q.data} documento={documento} onVolver={volver} />
}
