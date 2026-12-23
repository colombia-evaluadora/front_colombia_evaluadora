import { useNavigate } from "@tanstack/react-router"

import { useNotify } from "@/components/notice/notice-context"
import { Button } from "@/components/ui/button"
import { ChartBarIcon } from "@/components/ui/icons"
import { TituloConAyuda } from "@/components/titulo-con-ayuda"
import { paths } from "@/config/paths"
import { downloadReport } from "@/lib/report-client"
import { useInformesPortalQuery } from "@/features/portal/academico/api/query/use-informes-queries"
import type { ContextoAcademico, InformePortal } from "@/features/portal/academico/api/types"
import { EstudianteAcademico } from "@/features/portal/academico/components/estudiante-academico"
import { PantallaAcademico } from "@/features/portal/academico/components/pantalla-academico"
import { TablaInformes } from "@/features/portal/academico/informes/components/tabla-informes"
import { argumentosInforme } from "@/features/portal/academico/utils/informes"

const AYUDA = "Los informes de cada período y el final del año escolar, en PDF, cuando el establecimiento los publica."

const Titulo = () => <TituloConAyuda titulo="Informes de período" ayuda={AYUDA} />

/** Portal › Académico › Informes de período (W.4.LIS.1). */
export function InformesPage() {
  return (
    <EstudianteAcademico titulo={<Titulo />}>
      {({ matriculaId, contexto, subtitulo }) => (
        <InformesEstudiante matriculaId={matriculaId} contexto={contexto} subtitulo={subtitulo} />
      )}
    </EstudianteAcademico>
  )
}

function InformesEstudiante({
  matriculaId,
  contexto,
  subtitulo,
}: {
  matriculaId: number
  contexto: ContextoAcademico
  subtitulo: string
}) {
  const navigate = useNavigate()
  const { notify } = useNotify()
  const informes = useInformesPortalQuery(matriculaId)

  const pedir = async (informe: InformePortal, abrir: boolean) => {
    const { key, params, filters } = argumentosInforme(informe, contexto, matriculaId)
    const resultado = await downloadReport(key, { format: "pdf", params, filters, abrir })
    if (resultado.status === "error") notify(resultado.message, { variant: "error" })
  }

  return (
    <PantallaAcademico
      titulo={<Titulo />}
      subtitulo={subtitulo}
      acciones={
        contexto.formativo ? undefined : (
          <Button
            variant="outline"
            color="neutral"
            onClick={() => navigate({ to: paths.app.portalInformesPerfil.getHref() })}
          >
            <ChartBarIcon data-icon="inline-start" />
            Perfil por tipo de actividad
          </Button>
        )
      }
    >
      <TablaInformes
        informes={informes.data ?? []}
        isPending={informes.isPending}
        error={informes.error}
        onRetry={() => informes.refetch()}
        formativo={contexto.formativo}
        onVer={(i) => pedir(i, true)}
        onDescargar={(i) => pedir(i, false)}
      />
    </PantallaAcademico>
  )
}
