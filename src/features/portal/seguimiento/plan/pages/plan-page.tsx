import { Aviso } from "@/features/coverage/inscripcion-reservas/components/reserva-ui"
import { EstudianteAcademico } from "@/features/portal/academico/components/estudiante-academico"
import { PantallaAcademico } from "@/features/portal/academico/components/pantalla-academico"
import { CuerpoConsulta } from "@/features/portal/seguimiento/components/cuerpo-consulta"
import { useAcuerdosPiarQuery, usePlanPreventivoQuery } from "@/features/portal/seguimiento/plan/api/query/use-plan-queries"
import { TarjetaPiar } from "@/features/portal/seguimiento/plan/components/tarjeta-piar"
import { TarjetaPlan } from "@/features/portal/seguimiento/plan/components/tarjeta-plan"

const TITULO = "Plan de acompañamiento"

/** Portal › Seguimiento › Plan de acompañamiento (W.13.PLA.1 y PIA.1): solo el acudiente; plan preventivo y PIAR aparte. */
export function PlanPage() {
  return (
    <EstudianteAcademico titulo={TITULO}>
      {({ matriculaId, subtitulo }) => <PlanEstudiante matriculaId={matriculaId} subtitulo={subtitulo} />}
    </EstudianteAcademico>
  )
}

function PlanEstudiante({ matriculaId, subtitulo }: { matriculaId: number; subtitulo: string }) {
  const plan = usePlanPreventivoQuery(matriculaId)
  const piar = useAcuerdosPiarQuery(matriculaId)
  return (
    <PantallaAcademico titulo={TITULO} subtitulo={subtitulo}>
      <CuerpoConsulta query={plan}>
        {({ plan: p }) =>
          p ? (
            <TarjetaPlan plan={p} matriculaId={matriculaId} subtitulo={subtitulo} />
          ) : (
            <Aviso tono="info">Su estudiante no tiene un plan de acompañamiento.</Aviso>
          )
        }
      </CuerpoConsulta>
      <CuerpoConsulta query={piar}>{(acuerdos) => <TarjetaPiar acuerdos={acuerdos} />}</CuerpoConsulta>
    </PantallaAcademico>
  )
}
