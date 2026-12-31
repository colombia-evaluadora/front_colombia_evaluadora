import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { FloppyDiskIcon, InfoIcon, XIcon } from "@/components/ui/icons"
import { Skeleton } from "@/components/ui/skeleton"
import { TableScreen, TableScreenBody, TableScreenHeader, TableScreenTitle } from "@/components/layout/table-screen"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { NoticeOutlet, NoticeProvider } from "@/components/notice/notice-context"

import { IconoCarga } from "@/features/gestion-estudiantil/commons/components/icono-carga"
import type { ComiteDetalle, PeriodoComite, SesionDetalle } from "@/features/gestion-estudiantil/convivencia/api/comite-types"
import { useComiteQuery, usePeriodosComiteQuery, useSesionQuery } from "@/features/gestion-estudiantil/convivencia/api/query/use-comite-query"
import { useConvivenciaAccess } from "@/features/gestion-estudiantil/convivencia/api/use-convivencia-access"
import { SeccionAsistentes } from "@/features/gestion-estudiantil/convivencia/components/comite/sesion/seccion-asistentes"
import { SeccionCasosTratados } from "@/features/gestion-estudiantil/convivencia/components/comite/sesion/seccion-casos-tratados"
import { SeccionDatosSesion } from "@/features/gestion-estudiantil/convivencia/components/comite/sesion/seccion-datos-sesion"
import { SeccionActaAdjuntos } from "@/features/gestion-estudiantil/convivencia/components/comite/sesion/seccion-acta"
import { SeccionEleccion } from "@/features/gestion-estudiantil/convivencia/components/comite/sesion/seccion-eleccion"
import { SeccionInvitados } from "@/features/gestion-estudiantil/convivencia/components/comite/sesion/seccion-invitados"
import { TextoLargo } from "@/features/gestion-estudiantil/commons/components/texto-largo"
import { useSesionForm } from "@/features/gestion-estudiantil/convivencia/hooks/use-sesion-form"
import { LIM, periodoPorDefecto, rotuloPeriodo } from "@/features/gestion-estudiantil/convivencia/utils/comite"

interface FormProps {
  periodo: PeriodoComite
  periodos: PeriodoComite[]
  comite: ComiteDetalle
  sesion?: SesionDetalle
  /** Convocatoria que se registra como sesión (G.2.COM.SES.3c). */
  convocatoria?: SesionDetalle
}

function SesionForm({ periodo, periodos, comite, sesion, convocatoria }: FormProps) {
  const form = useSesionForm({ periodo: periodo.fk_periodo, comite, sesion, convocatoria })
  const { v, set, errores } = form

  return (
    <>
      <TableScreenHeader>
        <TableScreenTitle
          ruta="Convivencia › Comité"
          action={
            <div className="flex gap-2">
              <Button size="sm" variant="outline" color="neutral" onClick={form.volver} disabled={form.guardando}>
                <XIcon data-icon="inline-start" />
                Cancelar
              </Button>
              <Button size="sm" onClick={form.guardar} disabled={form.guardando}>
                <IconoCarga cargando={form.guardando}><FloppyDiskIcon data-icon="inline-start" /></IconoCarga>
                Guardar
              </Button>
            </div>
          }
        >
          {sesion ? `Modificar — Sesión ${sesion.numero}` : "Nueva sesión"}
        </TableScreenTitle>
        <NoticeOutlet className="mx-(--screen-spacing) my-4" />
      </TableScreenHeader>

      <TableScreenBody>
        <div className="flex flex-col gap-5 pb-6">
          {form.desdeConvocatoria && (
            <Alert variant="info">
              <InfoIcon aria-hidden="true" />
              <AlertDescription>
                Desde la convocatoria: el tipo de sesión, la hora, el lugar, el objetivo, el orden del día y los casos a tratar vienen de ella. Al
                guardar, pasa a Realizada.
              </AlertDescription>
            </Alert>
          )}
          <SeccionDatosSesion
            form={form}
            periodoRotulo={rotuloPeriodo(periodo, periodos)}
            inicio={periodo.fecha_inicio.slice(0, 10)}
            fin={periodo.fecha_fin.slice(0, 10)}
          />
          <SeccionAsistentes form={form} />
          <SeccionInvitados form={form} />
          {form.conformacion && <SeccionEleccion form={form} />}
          {form.conformacion ? (
            <p className="text-sm text-muted-foreground">Una sesión de Conformación no exige casos tratados.</p>
          ) : (
            <SeccionCasosTratados form={form} comite={comite.fk_comite as number} periodo={periodo.fk_periodo} />
          )}
          <TextoLargo
            id="sesion-otros"
            label="Otros temas tratados"
            rows={4}
            max={LIM.otros}
            value={v.otros}
            error={errores.otros}
            onChange={(otros) => set({ otros })}
          />
          <SeccionActaAdjuntos form={form} />
          <p className="text-xs text-muted-foreground">Los campos marcados con * son obligatorios</p>
        </div>
      </TableScreenBody>
    </>
  )
}

/** Nueva sesión, Modificar o Registrar una convocatoria (G.2.COM.SES.3 y 3c). El período, la sesión o la convocatoria llegan por props desde router.tsx. */
export function SesionFormPage({ periodo, sesionId, convocatoriaId }: { periodo?: number; sesionId?: number; convocatoriaId?: number }) {
  const { puedeGestionarComite } = useConvivenciaAccess()
  const periodos = usePeriodosComiteQuery()
  const sesion = useSesionQuery(sesionId ?? null)
  const convocatoria = useSesionQuery(convocatoriaId ?? null)
  const lista = periodos.data ?? []
  // Al modificar o registrar una convocatoria, el período es el del Comité de esa sesión.
  const deSesion = sesionId != null ? sesion : convocatoriaId != null ? convocatoria : null
  const actual = deSesion
    ? lista.find((p) => p.fk_comite != null && p.fk_comite === deSesion.data?.fk_comite)
    : (lista.find((p) => p.fk_periodo === periodo) ?? periodoPorDefecto(lista))
  const comite = useComiteQuery(actual?.fk_periodo ?? null)

  const cargando =
    periodos.isPending || (sesionId != null && sesion.isPending) || (convocatoriaId != null && convocatoria.isPending) || (actual != null && comite.isPending)
  const error = periodos.error ?? sesion.error ?? convocatoria.error ?? comite.error
  // Solo una convocatoria Convocada se puede registrar.
  const noConvocada = convocatoria.data != null && convocatoria.data.estado !== "CONVOCADA"

  return (
    <NoticeProvider>
      <TableScreen>
        {!puedeGestionarComite ? (
          <Alert variant="info" className="m-6 w-auto">
            <InfoIcon aria-hidden="true" />
            <AlertDescription>No tiene permiso para registrar sesiones del comité.</AlertDescription>
          </Alert>
        ) : cargando ? (
          <Skeleton className="m-6 h-96" />
        ) : noConvocada ? (
          <Alert variant="info" className="m-6 w-auto">
            <InfoIcon aria-hidden="true" />
            <AlertDescription>Solo una convocatoria en estado Convocada se puede registrar como sesión.</AlertDescription>
          </Alert>
        ) : error || !actual || !comite.data || (sesionId != null && !sesion.data) || (convocatoriaId != null && !convocatoria.data) ? (
          <ErrorNoticeBanner error={error ?? true} fallback="No se encontró el comité de este período." className="m-6" />
        ) : comite.data.fk_comite == null ? (
          <Alert variant="info" className="m-6 w-auto">
            <InfoIcon aria-hidden="true" />
            <AlertDescription>Este período aún no tiene comité: registre primero a sus integrantes.</AlertDescription>
          </Alert>
        ) : (
          <SesionForm
            key={sesion.data?.id ?? (convocatoria.data ? `conv-${convocatoria.data.id}` : "nueva")}
            periodo={actual}
            periodos={lista}
            comite={comite.data}
            sesion={sesion.data ?? undefined}
            convocatoria={convocatoria.data ?? undefined}
          />
        )}
      </TableScreen>
    </NoticeProvider>
  )
}
