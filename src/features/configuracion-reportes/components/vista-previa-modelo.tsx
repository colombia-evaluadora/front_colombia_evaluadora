import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { Skeleton } from "@/components/ui/skeleton"

import { useEncabezadoQuery } from "@/features/configuracion-reportes/api/query/use-encabezado-query"
import { VistaPreviaEncabezado } from "@/features/configuracion-reportes/components/vista-previa-encabezado"
import { borradorEncabezadoInicial } from "@/features/configuracion-reportes/lib/encabezado"

/** Vista previa del modelo (R.1.PRE.1): la hoja con el encabezado y el pie del establecimiento y la imagen del modelo, si tiene. */
export function VistaPreviaModelo({ establecimiento, imagen }: { establecimiento: number | null; imagen: number | null }) {
  const q = useEncabezadoQuery({ establecimiento }, true)

  if (!q.data) {
    return q.isError ? (
      <ErrorNoticeBanner error={q.error} action={{ label: "Reintentar", onClick: () => void q.refetch() }} />
    ) : (
      <Skeleton className="h-64 w-full" />
    )
  }

  return (
    <VistaPreviaEncabezado
      titulo="Vista previa del modelo"
      borrador={borradorEncabezadoInicial(q.data)}
      datos={q.data.establecimiento}
      imagen={imagen}
    />
  )
}
