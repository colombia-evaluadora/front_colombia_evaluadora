import { useNavigate } from "@tanstack/react-router"

import { Skeleton } from "@/components/ui/skeleton"
import { SelectOpciones } from "@/components/select-opciones"
import { TituloConAyuda } from "@/components/titulo-con-ayuda"
import { paths } from "@/config/paths"
import { getErrorMessage } from "@/lib/api-client"
import { Aviso } from "@/features/coverage/inscripcion-reservas/components/reserva-ui"
import { usePerfilPortalQuery } from "@/features/portal/academico/api/query/use-informes-queries"
import type { ContextoAcademico } from "@/features/portal/academico/api/types"
import { EstudianteAcademico } from "@/features/portal/academico/components/estudiante-academico"
import { PantallaAcademico } from "@/features/portal/academico/components/pantalla-academico"
import { RadarTipos } from "@/features/portal/academico/informes/components/radar-tipos"
import { TablaPerfil } from "@/features/portal/academico/informes/components/tabla-perfil"
import { rotuloPeriodo } from "@/features/portal/academico/utils/fechas"
import { periodoInicial } from "@/features/portal/academico/utils/periodos"
import { MIN_TIPOS_PERFIL } from "@/features/portal/academico/utils/perfil"
import { portalInformesPerfilRoute } from "@/router"

const AYUDA = "Promedio del estudiante en cada tipo de actividad del período, sobre la nota máxima del establecimiento."

const Titulo = () => <TituloConAyuda titulo="Perfil por tipo de actividad" ayuda={AYUDA} />

/** Portal › Informes de período › Perfil por tipo de actividad (W.4.PER.1 y PER.1a); solo Evaluativo. */
export function PerfilPage() {
  const navigate = useNavigate()
  return (
    <EstudianteAcademico
      titulo={<Titulo />}
      ruta="Informes de período"
      onVolver={() => navigate({ to: paths.app.portalInformes.getHref() })}
    >
      {({ matriculaId, contexto, subtitulo }) => (
        <PerfilEstudiante matriculaId={matriculaId} contexto={contexto} subtitulo={subtitulo} />
      )}
    </EstudianteAcademico>
  )
}

function PerfilEstudiante({
  matriculaId,
  contexto,
  subtitulo,
}: {
  matriculaId: number
  contexto: ContextoAcademico
  subtitulo: string
}) {
  const navigate = useNavigate()
  const { periodo } = portalInformesPerfilRoute.useSearch()
  const navigatePerfil = portalInformesPerfilRoute.useNavigate()
  const periodoId = periodoInicial(contexto.periodos, periodo)
  const perfil = usePerfilPortalQuery(matriculaId, periodoId, !contexto.formativo)
  const opciones = contexto.periodos.map((p) => ({ value: String(p.id), label: rotuloPeriodo(p) }))
  const datos = perfil.data ?? []

  return (
    <PantallaAcademico
      titulo={<Titulo />}
      ruta="Informes de período"
      onVolver={() => navigate({ to: paths.app.portalInformes.getHref() })}
      subtitulo={subtitulo}
      selector={
        <div className="w-72">
          <SelectOpciones
            variant="outlined"
            aria-label="Período"
            opciones={opciones}
            value={periodoId != null ? String(periodoId) : ""}
            onValueChange={(v) => navigatePerfil({ search: { periodo: Number(v) }, replace: true })}
          />
        </div>
      }
    >
      {contexto.formativo ? (
        <Aviso tono="info">El perfil por tipo de actividad no aplica al enfoque formativo.</Aviso>
      ) : perfil.isPending && periodoId != null ? (
        <Skeleton className="h-80 w-full" />
      ) : perfil.error ? (
        <Aviso tono="warning">{getErrorMessage(perfil.error)}</Aviso>
      ) : datos.length < MIN_TIPOS_PERFIL ? (
        <p className="text-muted-foreground text-sm">Aún no hay datos de tres tipos de actividad.</p>
      ) : (
        <>
          <RadarTipos perfil={datos} notaMaxima={contexto.notaMaxima} />
          <TablaPerfil perfil={datos} decimales={contexto.decimales} />
        </>
      )}
    </PantallaAcademico>
  )
}
