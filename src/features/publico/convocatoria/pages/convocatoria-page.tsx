import { useQuery } from "@tanstack/react-query"
import { useParams } from "@tanstack/react-router"

import { PublicBand, PublicResult } from "@/components/public/public-page"
import { Button } from "@/components/ui/button"
import { BallotIcon } from "@/components/ui/icons"
import { Spinner } from "@/components/ui/spinner"
import { convocatoriaQueryOptions } from "@/features/publico/convocatoria/api/convocatoria"
import { EleccionConvocada } from "@/features/publico/convocatoria/components/eleccion-convocada"

const BREADCRUMB = ["Convocatoria pública"]

export function ConvocatoriaPage() {
  const { procesoId } = useParams({ strict: false }) as { procesoId: string }
  const { data: elecciones = [], isPending, isError, isFetching, refetch } = useQuery(convocatoriaQueryOptions(procesoId))

  const subtitulo = elecciones.some((e) => e.resultados)
    ? "Resultados publicados de la elección."
    : elecciones.length > 0
      ? "Estado, calendario y candidaturas del proceso."
      : undefined

  return (
    <PublicBand icon={BallotIcon} title="Convocatoria pública" subtitle={subtitulo} breadcrumb={BREADCRUMB} width="xl" backToHome>
      {isPending ? (
        <div className="flex justify-center py-10">
          <Spinner />
        </div>
      ) : isError ? (
        <PublicResult
          icon={BallotIcon}
          tone="error"
          title="No pudimos cargar la convocatoria"
          actions={
            <Button onClick={() => void refetch()} disabled={isFetching}>
              Reintentar
            </Button>
          }
        >
          Revise su conexión e inténtelo de nuevo.
        </PublicResult>
      ) : elecciones.length === 0 ? (
        <PublicResult icon={BallotIcon} title="No encontramos esta convocatoria">
          El proceso no existe o todavía no está publicado.
        </PublicResult>
      ) : (
        <div className="flex flex-col gap-10 divide-y *:not-last:pb-10">
          {elecciones.map((e) => (
            <EleccionConvocada key={e.eleccion} convocatoria={e} />
          ))}
        </div>
      )}
    </PublicBand>
  )
}
