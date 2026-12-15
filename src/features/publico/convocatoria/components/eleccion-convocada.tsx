import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { PaperclipIcon, SignInIcon } from "@/components/ui/icons"
import { paths } from "@/config/paths"
import type { ConvocatoriaPublica, EstadoConvocatoria, MetodoConvocatoria } from "@/features/publico/convocatoria/api/convocatoria"
import { CalendarioConvocatoria } from "@/features/publico/convocatoria/components/calendario-convocatoria"
import { CandidaturasHabilitadas } from "@/features/publico/convocatoria/components/candidaturas-habilitadas"
import { ResultadosPublicados } from "@/features/publico/convocatoria/components/resultados-publicados"

const ESTADO: Record<EstadoConvocatoria, { label: string; color: "success" | "warning" | "info" | "neutral" | "destructive" }> = {
  ABIERTA: { label: "Abierta", color: "success" },
  EN_ESCRUTINIO: { label: "En escrutinio", color: "info" },
  PROVISIONALES: { label: "Provisionales", color: "warning" },
  DEFINITIVOS: { label: "Definitivos", color: "info" },
  SUSPENDIDA: { label: "Suspendida", color: "warning" },
  ANULADA: { label: "Anulada", color: "destructive" },
}

const METODO: Record<MetodoConvocatoria, string> = {
  VOTACION: "Elección por votación secreta",
  SELECCION_MOTIVADA: "Selección motivada por responsable",
  VALORACION_COMITE: "Valoración por comité",
}

export function EleccionConvocada({ convocatoria: c }: { convocatoria: ConvocatoriaPublica }) {
  const estado = ESTADO[c.estado]
  const titulo = c.nombre === c.proceso ? c.proceso : `${c.proceso} · ${c.nombre}`
  const accion = c.puedeVotar ? "Iniciar sesión para votar" : c.puedeReclamar ? "Iniciar sesión para reclamar" : null

  return (
    <article className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-2xl font-bold">{titulo}</h2>
          <p className="text-muted-foreground text-sm">{[c.establecimiento, METODO[c.metodo]].filter(Boolean).join(" · ")}</p>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant="soft" color={estado.color}>
            {estado.label}
          </Badge>
          {c.reglamentoUrl && (
            <Button variant="outline" color="neutral" render={<a href={c.reglamentoUrl} target="_blank" rel="noreferrer" />}>
              <PaperclipIcon aria-hidden />
              Reglamento
            </Button>
          )}
        </div>
      </div>

      {c.resultados ? (
        <ResultadosPublicados resultados={c.resultados} />
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <CalendarioConvocatoria calendario={c.calendario} />
          <CandidaturasHabilitadas candidaturas={c.candidaturas} />
        </div>
      )}

      {accion && (
        <div>
          <Button render={<a href={paths.auth.login.getHref(paths.app.comunicacionesProcesos.getHref())} />}>
            <SignInIcon aria-hidden />
            {accion}
          </Button>
        </div>
      )}
    </article>
  )
}
