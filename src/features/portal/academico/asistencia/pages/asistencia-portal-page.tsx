import { useState } from "react"

import { SelectOpciones } from "@/components/select-opciones"
import { Button } from "@/components/ui/button"
import { PaperPlaneTiltIcon } from "@/components/ui/icons"
import { Skeleton } from "@/components/ui/skeleton"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { getErrorMessage } from "@/lib/api-client"
import { Aviso } from "@/features/coverage/inscripcion-reservas/components/reserva-ui"
import {
  useAsistenciaPortalQuery,
  useAusenciasPorInformarQuery,
} from "@/features/portal/academico/api/query/use-asistencia-queries"
import type { ContextoAcademico } from "@/features/portal/academico/api/types"
import { DialogInformarAusencia } from "@/features/portal/academico/asistencia/components/dialog-informar-ausencia"
import { TablaPorAsignatura } from "@/features/portal/academico/asistencia/components/tabla-por-asignatura"
import { TablaPorFecha } from "@/features/portal/academico/asistencia/components/tabla-por-fecha"
import { TarjetaCifra } from "@/features/portal/academico/asistencia/components/tarjeta-cifra"
import { EstudianteAcademico } from "@/features/portal/academico/components/estudiante-academico"
import { PantallaAcademico } from "@/features/portal/academico/components/pantalla-academico"
import { resumirAsistencia, textoJustificadas } from "@/features/portal/academico/utils/asistencia"
import { rotuloPeriodo } from "@/features/portal/academico/utils/fechas"
import { pluralizarRotulo } from "@/features/academic-management/commons/utils/rotulos"
import { periodoInicial } from "@/features/portal/academico/utils/periodos"
import { portalAsistenciaRoute } from "@/router"

/** Portal › Académico › Asistencia (W.2.LIS.1, 1a, 1b): fallas y retrasos del período y los avisos del acudiente. */
export function AsistenciaPortalPage() {
  return (
    <EstudianteAcademico titulo="Asistencia">
      {({ matriculaId, contexto, subtitulo, esAcudiente }) => (
        <AsistenciaEstudiante matriculaId={matriculaId} contexto={contexto} subtitulo={subtitulo} esAcudiente={esAcudiente} />
      )}
    </EstudianteAcademico>
  )
}

function AsistenciaEstudiante({
  matriculaId,
  contexto,
  subtitulo,
  esAcudiente,
}: {
  matriculaId: number
  contexto: ContextoAcademico
  subtitulo: string
  esAcudiente: boolean
}) {
  const { periodo } = portalAsistenciaRoute.useSearch()
  const navigate = portalAsistenciaRoute.useNavigate()
  const [informando, setInformando] = useState(false)
  const periodoId = periodoInicial(contexto.periodos, periodo)
  const asistencia = useAsistenciaPortalQuery(matriculaId, periodoId)
  const porInformar = useAusenciasPorInformarQuery(matriculaId, esAcudiente)

  const filas = asistencia.data ?? []
  const resumen = resumirAsistencia(filas)
  const ausencias = porInformar.data ?? []
  const todoDiario = filas.length > 0 && filas.every((f) => f.asignatura == null)
  const opcionesPeriodo = contexto.periodos.map((p) => ({ value: String(p.id), label: rotuloPeriodo(p) }))

  const botonInformar = (
    <Button disabled={ausencias.length === 0} onClick={() => setInformando(true)}>
      <PaperPlaneTiltIcon data-icon="inline-start" />
      Informar una ausencia
    </Button>
  )

  return (
    <PantallaAcademico
      titulo="Asistencia"
      subtitulo={subtitulo}
      selector={
        <div className="w-72">
          <SelectOpciones
            variant="outlined"
            aria-label="Período"
            opciones={opcionesPeriodo}
            value={periodoId != null ? String(periodoId) : ""}
            onValueChange={(v) => navigate({ search: { periodo: Number(v) }, replace: true })}
          />
        </div>
      }
      acciones={
        esAcudiente &&
        (ausencias.length === 0 ? (
          <Tooltip>
            <TooltipTrigger render={<span tabIndex={0} className="inline-flex" />}>{botonInformar}</TooltipTrigger>
            <TooltipContent>No tiene ausencias por informar.</TooltipContent>
          </Tooltip>
        ) : (
          botonInformar
        ))
      }
    >
      {asistencia.isPending ? (
        <Skeleton className="h-48 w-full" />
      ) : asistencia.error ? (
        <Aviso tono="warning">{getErrorMessage(asistencia.error)}</Aviso>
      ) : filas.length === 0 ? (
        <p className="text-muted-foreground text-sm">No tiene fallas ni retrasos en este período.</p>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <TarjetaCifra rotulo="Fallas" cifra={resumen.fallas} detalle={textoJustificadas(resumen.fallasJustificadas, "f")} />
            <TarjetaCifra rotulo="Retrasos" cifra={resumen.retrasos} detalle={textoJustificadas(resumen.retrasosJustificados, "m")} />
            {!todoDiario && (
              <TarjetaCifra
                rotulo={`${pluralizarRotulo(contexto.rotuloArea)} con fallas`}
                cifra={resumen.asignaturasConFallas}
                detalle={`De ${contexto.asignaturasPlan} ${pluralizarRotulo(contexto.rotuloArea).toLowerCase()}`}
              />
            )}
          </div>
          {!todoDiario && (
            <section className="flex flex-col gap-2">
              <h2 className="text-base font-semibold">{`Por ${contexto.rotuloArea.toLowerCase()}`}</h2>
              <TablaPorAsignatura filas={resumen.porAsignatura} rotuloArea={contexto.rotuloArea} />
            </section>
          )}
          <section className="flex flex-col gap-2">
            <h2 className="text-base font-semibold">Por fecha</h2>
            <TablaPorFecha filas={filas} rotuloArea={contexto.rotuloArea} />
          </section>
        </>
      )}
      {esAcudiente && (
        <DialogInformarAusencia
          open={informando}
          onOpenChange={setInformando}
          matriculaId={matriculaId}
          ausencias={ausencias}
        />
      )}
    </PantallaAcademico>
  )
}
