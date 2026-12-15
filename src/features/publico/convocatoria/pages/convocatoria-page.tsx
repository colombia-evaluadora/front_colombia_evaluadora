import { useQuery } from "@tanstack/react-query"
import { useParams } from "@tanstack/react-router"

import { PublicBand, PublicResult } from "@/components/public/public-page"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { BallotIcon, PaperclipIcon, SignInIcon } from "@/components/ui/icons"
import { Spinner } from "@/components/ui/spinner"
import { paths } from "@/config/paths"
import { convocatoriaQueryOptions, type EstadoConvocatoria } from "@/features/publico/convocatoria/api/convocatoria"
import { CalendarioConvocatoria } from "@/features/publico/convocatoria/components/calendario-convocatoria"
import { CandidaturasHabilitadas } from "@/features/publico/convocatoria/components/candidaturas-habilitadas"
import { ResultadosPublicados } from "@/features/publico/convocatoria/components/resultados-publicados"
import { plazoVigente } from "@/features/publico/convocatoria/lib/formato"

const ESTADO: Record<EstadoConvocatoria, { label: string; color: "success" | "warning" | "info" }> = {
  ABIERTA: { label: "Abierta", color: "success" },
  PROVISIONALES: { label: "Provisionales", color: "warning" },
  DEFINITIVOS: { label: "Definitivos", color: "info" },
}

const BREADCRUMB = ["Convocatoria pública"]

export function ConvocatoriaPage() {
  const { procesoId } = useParams({ strict: false }) as { procesoId: string }
  const { data, isPending } = useQuery(convocatoriaQueryOptions(procesoId))

  if (isPending) {
    return (
      <PublicBand icon={BallotIcon} title="Convocatoria pública" breadcrumb={BREADCRUMB} width="xl" backToHome>
        <div className="flex justify-center py-10">
          <Spinner />
        </div>
      </PublicBand>
    )
  }

  if (!data) {
    return (
      <PublicBand icon={BallotIcon} title="Convocatoria pública" breadcrumb={BREADCRUMB} width="xl" backToHome>
        <PublicResult icon={BallotIcon} title="No encontramos esta convocatoria">
          El proceso no existe o todavía no está publicado.
        </PublicResult>
      </PublicBand>
    )
  }

  const { resultados } = data
  const estado = ESTADO[data.estado] ?? ESTADO.ABIERTA
  const votacionEnCurso = data.calendario.etapas.some((e) => e.etapa === "Votación" && e.estado === "EN_CURSO")
  const reclamacionAbierta = resultados !== null && plazoVigente(resultados.reclamacionesHasta)
  const redirectTo = paths.publico.convocatoria.getHref(procesoId)

  return (
    <PublicBand
      icon={BallotIcon}
      title="Convocatoria pública"
      subtitle={resultados ? "Resultados publicados de la elección." : "Estado, calendario y candidaturas del proceso."}
      breadcrumb={BREADCRUMB}
      width="xl"
      backToHome
    >
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold">{data.nombre}</h2>
            <p className="text-muted-foreground text-sm">
              {data.establecimiento} · {data.modalidad}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Badge variant="soft" color={estado.color}>
              {estado.label}
            </Badge>
            {data.reglamentoUrl && (
              <Button variant="outline" color="neutral" render={<a href={data.reglamentoUrl} target="_blank" rel="noreferrer" />}>
                <PaperclipIcon aria-hidden />
                Reglamento
              </Button>
            )}
          </div>
        </div>

        {resultados ? (
          <ResultadosPublicados resultados={resultados} estado={data.estado} />
        ) : (
          <div className="grid gap-8 md:grid-cols-2">
            <CalendarioConvocatoria calendario={data.calendario} />
            <CandidaturasHabilitadas candidaturas={data.candidaturas} />
          </div>
        )}

        {(votacionEnCurso && !resultados) || reclamacionAbierta ? (
          <div>
            <Button render={<a href={paths.auth.login.getHref(redirectTo)} />}>
              <SignInIcon aria-hidden />
              {resultados ? "Iniciar sesión para reclamar" : "Iniciar sesión para votar"}
            </Button>
          </div>
        ) : null}
      </div>
    </PublicBand>
  )
}
