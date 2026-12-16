import { TableScreenBody, TableScreenHeader, TableScreenTitle } from "@/components/layout/table-screen"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { Skeleton } from "@/components/ui/skeleton"

/** Cabecera con el regreso mientras carga un documento o un aviso de la base, o su error. */
export function CargaPlantilla({ ruta, titulo, error, onVolver }: { ruta: string; titulo: string; error: unknown; onVolver: () => void }) {
  return (
    <>
      <TableScreenHeader>
        <TableScreenTitle ruta={ruta} onVolver={onVolver}>
          {titulo}
        </TableScreenTitle>
      </TableScreenHeader>
      <TableScreenBody>{error ? <ErrorNoticeBanner error={error} /> : <Skeleton className="h-96 w-full" />}</TableScreenBody>
    </>
  )
}
