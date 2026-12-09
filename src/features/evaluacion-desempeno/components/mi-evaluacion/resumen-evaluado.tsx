import { useState } from "react"

import { FichaDatos } from "@/components/ficha-datos"
import { MarcoOpciones } from "@/components/marco-opciones"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { useNotify } from "@/components/notice/notice-context"
import { Badge } from "@/components/ui/badge"
import { ChatTextIcon, CheckIcon, GavelIcon, PaperclipIcon, PaperPlaneTiltIcon, PersonRemoveIcon } from "@/components/ui/icons"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { getErrorMessage } from "@/lib/api-client"

import { useAutorizarNotificacionElectronica } from "@/features/evaluacion-desempeno/api/mutations/mi-evaluacion"
import { useCompromisosQuery, useSeguimientosQuery } from "@/features/evaluacion-desempeno/api/query/use-evaluaciones-query"
import { useMiEvaluacionQuery } from "@/features/evaluacion-desempeno/api/query/use-mi-evaluacion-query"
import type { Compromiso, FichaEvaluacion, MiEvaluacion, Seguimiento } from "@/features/evaluacion-desempeno/api/types"
import { BarraPestana, BotonConMotivo } from "@/features/evaluacion-desempeno/components/ficha/barra-pestana"
import { BotonPdf } from "@/features/evaluacion-desempeno/components/ficha/boton-pdf"
import { DialogDecidirCompromiso } from "@/features/evaluacion-desempeno/components/ficha/dialogos-compromiso"
import { DialogAportarEvidencia } from "@/features/evaluacion-desempeno/components/ficha/dialogos-evidencia"
import {
  DialogObservacionesEvaluado,
  DialogPresentarRecurso,
  DialogRecusar,
  DialogSolicitarEvaluacion,
} from "@/features/evaluacion-desempeno/components/mi-evaluacion/dialogos-mi-evaluacion"
import { useLista } from "@/features/evaluacion-desempeno/hooks/use-lista"
import { enumerar } from "@/features/evaluacion-desempeno/lib/ficha"
import { decimales, fecha, fechaHora } from "@/features/evaluacion-desempeno/lib/formato"

type Modal =
  | { tipo: "aportar" | "recurso" | "recusar" | "solicitar" }
  | { tipo: "observaciones"; s: Seguimiento }
  | { tipo: "decidir"; c: Compromiso }

const TEXTO_ELECTRONICA =
  "Recibirá por correo un enlace, sin calificaciones. La evaluación pasa a Notificada cuando abra el enlace. Puede apagarlo cuando quiera."

/**
 * Resumen de Mi evaluación (D.6.MIE.1, 2 y 5): lo que la ficha le muestra al evaluado. En seguimiento, el evaluador, los
 * seguimientos y los compromisos, los atajos (aportar evidencia, registrar observaciones, aceptar o devolver un
 * compromiso), el interruptor de la notificación electrónica y, si venció la valoración sin hacerse, «Solicitar la
 * evaluación». Desde Notificada, la calificación final, el nivel y los promedios (Regla 18: antes no llegan), el
 * recurso, la solicitud sobre el evaluador y el protocolo en PDF.
 */
export function ResumenEvaluado({ ficha }: { ficha: FichaEvaluacion }) {
  const q = useMiEvaluacionQuery()
  if (q.isError) return <ErrorNoticeBanner error={q.error} />
  if (!q.data) return <Skeleton className="h-48 w-full" />
  return <Resumen ficha={ficha} mi={q.data} />
}

function Resumen({ ficha, mi }: { ficha: FichaEvaluacion; mi: MiEvaluacion }) {
  const { notify } = useNotify()
  const seguimientos = useSeguimientosQuery(ficha.id)
  const compromisos = useCompromisosQuery(ficha.id)
  const [modal, setModal] = useState<Modal | null>(null)
  const porObservar = seguimientos.data?.find((s) => s.puedeObservarEvaluado)
  const porDecidir = compromisos.data?.find((c) => c.puedeDecidir)
  const notificada = mi.resultado != null

  const aportar = (
    <BotonConMotivo
      variant="outline"
      color="neutral"
      icono={<PaperclipIcon data-icon="inline-start" />}
      disabled={!ficha.puede.aportarEvidencia}
      motivo="Las evidencias se aportan con la evaluación En seguimiento."
      onClick={() => setModal({ tipo: "aportar" })}
    >
      Aportar evidencia
    </BotonConMotivo>
  )
  const recusar = (
    <BotonConMotivo
      variant="outline"
      color="neutral"
      icono={<PersonRemoveIcon data-icon="inline-start" />}
      disabled={!mi.puede.recusar}
      motivo={mi.motivos.recusar}
      onClick={() => setModal({ tipo: "recusar" })}
    >
      Presentar solicitud sobre el evaluador
    </BotonConMotivo>
  )

  // Acciones del Resumen en una sola línea, arriba a la derecha y con el primario al final (CLAUDE.md §13), como las
  // demás pestañas de la ficha (BarraPestana).
  const solicitar =
    mi.puede.solicitarEvaluacion || mi.evaluacionSolicitadaEl ? (
      <BotonConMotivo
        icono={<PaperPlaneTiltIcon data-icon="inline-start" />}
        disabled={!mi.puede.solicitarEvaluacion}
        motivo={mi.motivos.solicitarEvaluacion}
        onClick={() => setModal({ tipo: "solicitar" })}
      >
        Solicitar la evaluación
      </BotonConMotivo>
    ) : null

  return (
    <div className="flex flex-col gap-5">
      <BarraPestana>
        {notificada ? (
          <>
            {recusar}
            {aportar}
            {ficha.puede.descargarProtocolo ? (
              <BotonPdf clave="ed-protocolo" filtros={{ FK_EVALUACION: ficha.id }}>
                Ver protocolo (PDF)
              </BotonPdf>
            ) : null}
            <BotonConMotivo
              icono={<GavelIcon data-icon="inline-start" />}
              disabled={!mi.puede.presentarRecurso}
              motivo={mi.motivos.presentarRecurso}
              onClick={() => setModal({ tipo: "recurso" })}
            >
              Presentar recurso
            </BotonConMotivo>
          </>
        ) : (
          <>
            {aportar}
            <BotonConMotivo
              variant="outline"
              color="neutral"
              icono={<ChatTextIcon data-icon="inline-start" />}
              disabled={!porObservar}
              motivo="No hay seguimientos abiertos a sus observaciones: se registran una vez, hasta el cierre de la etapa del seguimiento."
              onClick={() => porObservar && setModal({ tipo: "observaciones", s: porObservar })}
            >
              Registrar observaciones
            </BotonConMotivo>
            <BotonConMotivo
              variant="outline"
              color="neutral"
              icono={<CheckIcon data-icon="inline-start" />}
              disabled={!porDecidir}
              motivo="No hay compromisos propuestos por el evaluador que esperen su respuesta."
              onClick={() => porDecidir && setModal({ tipo: "decidir", c: porDecidir })}
            >
              Aceptar o devolver un compromiso
            </BotonConMotivo>
            {recusar}
            {solicitar}
          </>
        )}
      </BarraPestana>

      {mi.resultado ? <Resultado ficha={ficha} mi={mi} /> : <DatosSeguimiento ficha={ficha} mi={mi} />}

      {mi.puede.autorizarNotificacion ? <AutorizacionElectronica mi={mi} /> : null}

      {modal?.tipo === "aportar" ? (
        <DialogAportarEvidencia
          ficha={ficha}
          onClose={() => setModal(null)}
          onHecho={() => {
            setModal(null)
            notify("Evidencia aportada a la carpeta.", { variant: "success" })
          }}
        />
      ) : null}
      {modal?.tipo === "observaciones" ? (
        <DialogObservacionesEvaluado
          seguimiento={modal.s}
          onClose={() => setModal(null)}
          onHecho={() => {
            setModal(null)
            notify("Observaciones registradas.", { variant: "success" })
          }}
        />
      ) : null}
      {modal?.tipo === "decidir" ? (
        <DialogDecidirCompromiso
          compromiso={modal.c}
          decision=""
          onClose={() => setModal(null)}
          onHecho={(d) => {
            setModal(null)
            notify(d === "ACEPTAR" ? "Compromiso aceptado: quedó Concertado." : "Compromiso devuelto con observaciones.", { variant: "success" })
          }}
        />
      ) : null}
      {modal?.tipo === "recurso" ? (
        <DialogPresentarRecurso
          mi={mi}
          onClose={() => setModal(null)}
          onHecho={(plazo) => {
            setModal(null)
            notify(`Recurso presentado: la evaluación quedó En recurso. ${plazo}`, { variant: "success" })
          }}
        />
      ) : null}
      {modal?.tipo === "recusar" ? (
        <DialogRecusar
          onClose={() => setModal(null)}
          onHecho={() => {
            setModal(null)
            notify("Solicitud sobre el evaluador presentada. Queda por decidir.", { variant: "success" })
          }}
        />
      ) : null}
      {modal?.tipo === "solicitar" ? (
        <DialogSolicitarEvaluacion
          mi={mi}
          onClose={() => setModal(null)}
          onHecho={(avisados) => {
            setModal(null)
            notify(`Evaluación solicitada. Se avisó a ${enumerar(avisados)}.`, { variant: "success" })
          }}
        />
      ) : null}
    </div>
  )
}

/** Evaluador, seguimientos y compromisos (D.6.MIE.1), con las marcas de recurso y solicitud sobre el evaluador. */
function DatosSeguimiento({ ficha, mi }: { ficha: FichaEvaluacion; mi: MiEvaluacion }) {
  return (
    <div className="flex flex-col gap-3">
      <FichaDatos
        datos={[
          { etiqueta: "Evaluador", valor: ficha.evaluador ? `${ficha.evaluador.nombre} (${ficha.evaluador.cargo})` : "Sin asignar" },
          { etiqueta: "Seguimientos", valor: mi.resumenSeguimientos },
          { etiqueta: "Compromisos", valor: mi.resumenCompromisos },
          ...(mi.solicitudPresentadaEl ? [{ etiqueta: "Solicitud sobre el evaluador", valor: `Presentada el ${fecha(mi.solicitudPresentadaEl)}, por decidir` }] : []),
        ]}
      />
      {ficha.conSolicitud ? (
        <div>
          <Badge variant="soft" color="warning">
            Con solicitud sobre el evaluador
          </Badge>
        </div>
      ) : null}
    </div>
  )
}

/**
 * Calificación final, nivel y promedios (D.6.MIE.2): solo desde Notificada, como los manda el back. En `FichaDatos`
 * (CLAUDE.md §13), con el evaluador.
 */
function Resultado({ ficha, mi }: { ficha: FichaEvaluacion; mi: MiEvaluacion }) {
  const niveles = useLista("ED_NIVEL_DESEMPENO")
  const r = mi.resultado!
  return (
    <FichaDatos
      datos={[
        { etiqueta: "Calificación final", valor: r.calificacionFinal == null ? "—" : <span className="font-semibold tabular-nums">{r.calificacionFinal}</span> },
        { etiqueta: "Nivel de desempeño", valor: niveles.etiqueta(r.nivel) },
        { etiqueta: "Promedio funcional", valor: decimales(r.promedioFuncional) },
        { etiqueta: "Promedio comportamental", valor: decimales(r.promedioComportamental) },
        { etiqueta: "Evaluador", valor: ficha.evaluador ? `${ficha.evaluador.nombre} (${ficha.evaluador.cargo})` : "Sin asignar", ancho: true },
      ]}
    />
  )
}

/** «Autorizar la notificación electrónica» (D.6.MIE.1): interruptor que se puede apagar, antes de notificar. */
function AutorizacionElectronica({ mi }: { mi: MiEvaluacion }) {
  const { notify } = useNotify()
  const autorizar = useAutorizarNotificacionElectronica()
  const activa = autorizar.isPending ? Boolean(autorizar.variables) : mi.autorizaNotificacionElectronica
  const detalle = mi.autorizaNotificacionElectronica && mi.autorizadaEl ? ` Autorizada el ${fechaHora(mi.autorizadaEl)}${mi.correo ? ` para ${mi.correo}` : ""}.` : ""
  return (
    <MarcoOpciones id="mi-evaluacion-electronica" label="Autorizar la notificación electrónica" descripcion={`${TEXTO_ELECTRONICA}${detalle}`} className="md:w-1/2">
      <label htmlFor="mi-evaluacion-electronica-switch" className="flex cursor-pointer items-center gap-2">
        <Switch
          id="mi-evaluacion-electronica-switch"
          size="sm"
          round
          checked={activa}
          disabled={autorizar.isPending}
          onCheckedChange={(v) =>
            autorizar.mutate(v, {
              onSuccess: () => notify(v ? "Autorizó la notificación electrónica." : "Apagó la notificación electrónica.", { variant: "success" }),
              onError: (e) => notify(getErrorMessage(e), { variant: "error" }),
            })
          }
        />
        <span className={activa ? undefined : "text-muted-foreground"}>{activa ? "Sí" : "No"}</span>
      </label>
    </MarcoOpciones>
  )
}
