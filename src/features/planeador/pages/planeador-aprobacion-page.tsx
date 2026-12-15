import { useRef, type ReactNode } from "react"

import { NotFoundPage } from "@/components/layout/not-found-page"
import { TableScreen, TableScreenBody, TableScreenHeader, TableScreenTitle } from "@/components/layout/table-screen"
import { NoticeOutlet, NoticeProvider } from "@/components/notice/notice-context"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { CheckIcon, ChecksIcon, InfoIcon, SpinnerIcon, XIcon } from "@/components/ui/icons"
import { Skeleton } from "@/components/ui/skeleton"
import { getErrorMessage } from "@/lib/api-client"

import { AprobacionCabecera } from "@/features/planeador/components/aprobaciones/aprobacion-cabecera"
import { AvisoLoteCuestionario } from "@/features/planeador/components/aprobaciones/aviso-lote-cuestionario"
import { DescripcionRechazo } from "@/features/planeador/components/aprobaciones/descripcion-rechazo"
import { DialogAprobarNotas } from "@/features/planeador/components/aprobaciones/dialog-aprobar-notas"
import { DialogRechazarSolicitud } from "@/features/planeador/components/aprobaciones/dialog-rechazar-solicitud"
import { TablaCuestionario, TablaDecisionCuestionario } from "@/features/planeador/components/aprobaciones/tabla-cuestionario"
import {
  contextoCuestionario,
  placeholderRechazoCuestionario,
  textoAprobarCuestionario,
  textoRechazarCuestionario,
  tituloAprobacionCuestionario,
  tituloDecisionCuestionario,
} from "@/features/planeador/lib/aprobacion-cuestionario"
import { TablaCorreccionObservacion } from "@/features/planeador/components/aprobaciones/tabla-correccion-observacion"
import { TablaCorreccionResultado } from "@/features/planeador/components/aprobaciones/tabla-correccion-resultado"
import { TablaNotasDecision } from "@/features/planeador/components/aprobaciones/tabla-notas-decision"
import { TablaRecuperacion } from "@/features/planeador/components/aprobaciones/tabla-recuperacion"
import { useResolverSolicitud } from "@/features/planeador/hooks/use-resolver-solicitud"
import { useSolicitudRevision } from "@/features/planeador/hooks/use-solicitud-revision"
import { tituloDecisionNotas } from "@/features/planeador/lib/aprobacion-recuperacion"
import { placeholderRechazo, tituloRechazo } from "@/features/planeador/lib/aprobacion-textos"
import { tipoCabecera, TIPO_CORRECCION_OBSERVACION } from "@/features/planeador/lib/solicitudes-pendientes"

/** A.2.APR.1 / A.2.APR.4: revisión en solo lectura de una corrección o de una recuperación pendiente de aprobación. */
export function PlaneadorAprobacionPage() {
  return (
    <NoticeProvider>
      <AprobacionContent />
    </NoticeProvider>
  )
}

function AprobacionContent() {
  const revision = useSolicitudRevision()
  const tablaRef = useRef<HTMLDivElement>(null)
  const decision = useResolverSolicitud(revision.porResolver, revision.cuestionario)
  const { solicitud, recuperacion, cuestionario, porLote, esRefuerzo, porResolver, puedeResolver } = revision
  const { rechazo, ocupado, tooltip, pendiente } = decision
  const rechazados = rechazo?.modo === "fila" ? [rechazo.solicitud] : porResolver

  if (revision.noEncontrada) return <NotFoundPage />

  return (
    <TableScreen>
      <TableScreenHeader>
        <TableScreenTitle
          ruta="Registrar resultados"
          onVolver={decision.volver}
          action={
            revision.puedeDecidir ? (
              <Acciones
                recuperacion={porLote}
                ocupado={ocupado}
                pendiente={pendiente}
                tooltip={tooltip}
                onRechazar={() => decision.abrirRechazo({ modo: porLote ? "todo" : "correccion" })}
                onAprobar={() => (porLote ? decision.abrirAprobarTodo() : void decision.aprobarCorreccion())}
              />
            ) : undefined
          }
        >
          {cuestionario && solicitud ? `${tituloAprobacionCuestionario(solicitud)} › Aprobación` : revision.titulo}
        </TableScreenTitle>
        {revision.chip && (
          <div className="px-(--screen-spacing) pt-4">
            <Badge variant="soft" color="info" className="text-xs normal-case tracking-normal">
              <span>{revision.chip}</span>
            </Badge>
          </div>
        )}
        <NoticeOutlet className="mx-(--screen-spacing) my-4" />
      </TableScreenHeader>
      <TableScreenBody>
        {revision.isPending ? (
          <Skeleton className="h-80 w-full" />
        ) : revision.fallo || !solicitud ? (
          <p className="text-sm text-red">{getErrorMessage(revision.error)}</p>
        ) : (
          <div className="flex flex-col gap-4">
            {cuestionario && (
              <AvisoLoteCuestionario solicitud={solicitud} onRevisar={() => tablaRef.current?.scrollIntoView({ behavior: "smooth" })} />
            )}
            <AprobacionCabecera
              solicitud={solicitud}
              tipo={cuestionario ? contextoCuestionario(solicitud) : tipoCabecera(solicitud.tipo, solicitud.tipoNombre)}
              esRecuperacion={porLote}
            />
            {porLote ? (
              revision.textoModo && <AvisoInfo>{revision.textoModo}</AvisoInfo>
            ) : (
              <AvisoInfo>
                {solicitud.periodo} · {solicitud.periodoCalificable ? "" : "No calificable. "}Los cambios por aprobar están resaltados, con el valor
                nuevo arriba y el anterior tachado debajo, y el motivo de la corrección.
              </AvisoInfo>
            )}
            {cuestionario ? (
              <div ref={tablaRef}>
                <TablaCuestionario
                  solicitudes={solicitud.solicitudes}
                  puedeDecidir={puedeResolver}
                  ocupado={ocupado}
                  tooltip={tooltip}
                  onAprobar={(s) => void decision.aprobarNota(s)}
                  onRechazar={(s) => decision.abrirRechazo({ modo: "fila", solicitud: s })}
                />
              </div>
            ) : recuperacion ? (
              <TablaRecuperacion
                solicitudes={solicitud.solicitudes}
                esRefuerzo={esRefuerzo}
                puedeDecidir={puedeResolver}
                ocupado={ocupado}
                tooltip={tooltip}
                onAprobar={(s) => void decision.aprobarNota(s)}
                onRechazar={(s) => decision.abrirRechazo({ modo: "fila", solicitud: s })}
              />
            ) : solicitud.tipo === TIPO_CORRECCION_OBSERVACION ? (
              <TablaCorreccionObservacion solicitudes={solicitud.solicitudes} />
            ) : (
              <TablaCorreccionResultado solicitudes={solicitud.solicitudes} planilla={revision.planilla} columnas={revision.columnas} />
            )}
          </div>
        )}
      </TableScreenBody>
      {solicitud && (
        <>
          <DialogRechazarSolicitud
            open={rechazo !== null}
            onOpenChange={(open) => !open && decision.cerrarRechazo()}
            titulo={cuestionario ? tituloDecisionCuestionario("rechazar", rechazados.length) : tituloRechazo(rechazo, porResolver.length)}
            descripcion={
              cuestionario ? (
                textoRechazarCuestionario(rechazados.length)
              ) : (
                <DescripcionRechazo rechazo={rechazo} solicitud={solicitud} porResolver={porResolver} columnas={revision.columnas} />
              )
            }
            placeholder={cuestionario ? placeholderRechazoCuestionario(rechazados.length) : placeholderRechazo(rechazo)}
            textoBoton={
              cuestionario
                ? tituloDecisionCuestionario("rechazar", rechazados.length)
                : rechazo?.modo === "todo"
                  ? tituloDecisionNotas("rechazar", porResolver.length)
                  : "Rechazar"
            }
            conAlerta={cuestionario || rechazo?.modo === "todo"}
            marcaAlInicio={cuestionario}
            pendiente={pendiente}
            onRechazar={(motivo) => void decision.rechazar(motivo)}
          >
            {cuestionario ? (
              <TablaDecisionCuestionario solicitudes={rechazados} />
            ) : (
              rechazo?.modo === "todo" && <TablaNotasDecision solicitudes={porResolver} esRefuerzo={esRefuerzo} />
            )}
          </DialogRechazarSolicitud>
          <DialogAprobarNotas
            open={decision.aprobandoTodo}
            onOpenChange={(open) => !open && decision.cerrarAprobarTodo()}
            solicitudes={porResolver}
            aprobadas={revision.aprobadas}
            esRefuerzo={esRefuerzo}
            pendiente={pendiente}
            onAprobar={() => void decision.aprobarTodo()}
            titulo={cuestionario ? tituloDecisionCuestionario("aprobar", porResolver.length) : undefined}
            descripcion={cuestionario ? textoAprobarCuestionario(porResolver.length) : undefined}
            tabla={cuestionario ? <TablaDecisionCuestionario solicitudes={porResolver} /> : undefined}
          />
        </>
      )}
    </TableScreen>
  )
}

function AvisoInfo({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-start gap-2 rounded-md border border-blue-stroke bg-blue-22 px-4 py-3 text-sm">
      <InfoIcon className="mt-0.5 size-4 shrink-0 text-blue" />
      <span>{children}</span>
    </p>
  )
}

interface AccionesProps {
  recuperacion: boolean
  ocupado: boolean
  pendiente: boolean
  tooltip: string | undefined
  onRechazar: () => void
  onAprobar: () => void
}

function Acciones({ recuperacion, ocupado, pendiente, tooltip, onRechazar, onAprobar }: AccionesProps) {
  return (
    <div className="flex items-center gap-2">
      <Button variant="outline" color="destructive" size="sm" title={tooltip} disabled={ocupado} onClick={onRechazar}>
        <XIcon data-icon="inline-start" />
        {recuperacion ? "Rechazar todo" : "Rechazar"}
      </Button>
      <Button color="primary" size="sm" title={tooltip} disabled={ocupado} onClick={onAprobar}>
        {pendiente && !recuperacion ? (
          <SpinnerIcon data-icon="inline-start" className="animate-spin" />
        ) : recuperacion ? (
          <ChecksIcon data-icon="inline-start" />
        ) : (
          <CheckIcon data-icon="inline-start" />
        )}
        {recuperacion ? "Aprobar todo" : "Aprobar"}
      </Button>
    </div>
  )
}
