import { useNavigate } from "@tanstack/react-router"

import { Button } from "@/components/ui/button"
import { FilePdfIcon } from "@/components/ui/icons"
import { TituloConAyuda } from "@/components/titulo-con-ayuda"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { paths } from "@/config/paths"
import { getErrorMessage } from "@/lib/api-client"
import {
  useAgendaProximasQuery,
  useAgendaResultadosQuery,
} from "@/features/portal/academico/api/query/use-agenda-queries"
import type { ContextoAcademico } from "@/features/portal/academico/api/types"
import { CalendarioAgenda } from "@/features/portal/academico/agenda/components/calendario-agenda"
import { DialogActividad } from "@/features/portal/academico/agenda/components/dialog-actividad"
import { ListaProximas } from "@/features/portal/academico/agenda/components/lista-proximas"
import { TablaResultados } from "@/features/portal/academico/agenda/components/tabla-resultados"
import { EstudianteAcademico } from "@/features/portal/academico/components/estudiante-academico"
import { PantallaAcademico } from "@/features/portal/academico/components/pantalla-academico"
import { portalAgendaRoute } from "@/router"

type Pestana = "calendario" | "proximas" | "resultados"

const ayudaResultados = (ejecucion: string) => `Resultado de cada ${ejecucion.toLowerCase()} cuando el docente lo registra.`

/** Portal › Académico › Agenda (W.1.AGE.1, PRO.1, RES.1 y RES.2): calendario, próximas y resultados del estudiante. */
export function AgendaPage() {
  return (
    <EstudianteAcademico titulo="Agenda">
      {({ matriculaId, contexto, subtitulo }) => (
        <AgendaEstudiante matriculaId={matriculaId} contexto={contexto} subtitulo={subtitulo} />
      )}
    </EstudianteAcademico>
  )
}

function AgendaEstudiante({
  matriculaId,
  contexto,
  subtitulo,
}: {
  matriculaId: number
  contexto: ContextoAcademico
  subtitulo: string
}) {
  const { tab = "calendario", actividad } = portalAgendaRoute.useSearch()
  const navigateAgenda = portalAgendaRoute.useNavigate()
  const navigate = useNavigate()
  const proximas = useAgendaProximasQuery(matriculaId)
  const resultados = useAgendaResultadosQuery(matriculaId)

  const abrir = (id: number) => navigateAgenda({ search: (prev) => ({ ...prev, actividad: String(id) }), replace: true })
  const cerrar = () => navigateAgenda({ search: (prev) => ({ ...prev, actividad: undefined }), replace: true })
  const cantidadProximas = proximas.data?.length

  return (
    <PantallaAcademico
      titulo="Agenda"
      subtitulo={subtitulo}
      acciones={
        tab === "resultados" ? (
          <Button variant="outline" color="neutral" onClick={() => navigate({ to: paths.app.portalInformes.getHref() })}>
            <FilePdfIcon data-icon="inline-start" />
            Informes de período
          </Button>
        ) : undefined
      }
    >
      <Tabs
        value={tab}
        onValueChange={(v) => navigateAgenda({ search: (prev) => ({ ...prev, tab: v as Pestana }), replace: true })}
      >
        <TabsList>
          <TabsTrigger value="calendario">Calendario</TabsTrigger>
          <TabsTrigger value="proximas">
            {cantidadProximas != null ? `Próximas (${cantidadProximas})` : "Próximas"}
          </TabsTrigger>
          <TabsTrigger value="resultados">
            <TituloConAyuda titulo="Resultados" ayuda={ayudaResultados(contexto.rotuloEjecucion)} />
          </TabsTrigger>
        </TabsList>
        <TabsContent value="calendario" className="pt-4">
          <CalendarioAgenda matriculaId={matriculaId} contexto={contexto} onAbrir={abrir} />
        </TabsContent>
        <TabsContent value="proximas" className="pt-4">
          {proximas.error ? (
            <p role="alert" className="text-sm">{getErrorMessage(proximas.error)}</p>
          ) : (
            <ListaProximas actividades={proximas.data ?? []} isPending={proximas.isPending} onAbrir={abrir} />
          )}
        </TabsContent>
        <TabsContent value="resultados" className="pt-4">
          <TablaResultados
            rotulos={{ area: contexto.rotuloArea, ejecucion: contexto.rotuloEjecucion }}
            resultados={resultados.data ?? []}
            formativo={contexto.formativo}
            decimales={contexto.decimales}
            isPending={resultados.isPending}
            error={resultados.error ? getErrorMessage(resultados.error) : undefined}
            onRetry={() => resultados.refetch()}
            onAbrir={abrir}
          />
        </TabsContent>
      </Tabs>
      <DialogActividad matriculaId={matriculaId} actividadId={actividad ? Number(actividad) : undefined} contexto={contexto} onCerrar={cerrar} />
    </PantallaAcademico>
  )
}
