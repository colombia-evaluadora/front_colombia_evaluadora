import { useState } from "react"
import { Link, useParams } from "@tanstack/react-router"

import { TableScreen, TableScreenBody, TableScreenHeader, TableScreenTitle } from "@/components/layout/table-screen"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { NoticeProvider } from "@/components/notice/notice-context"
import { Badge } from "@/components/ui/badge"
import { CheckCircleIcon, EyeIcon, PaperPlaneTiltIcon, PersonCheckIcon } from "@/components/ui/icons"
import { Skeleton } from "@/components/ui/skeleton"
import { paths } from "@/config/paths"

import { AccionesFila } from "@/features/gestion-estudiantil/commons/components/acciones-fila"
import { formatFecha } from "@/features/gestion-estudiantil/commons/utils/formatos"
import { TEXTO_FALTANTE } from "@/features/gestion-estudiantil/inclusion/historia/api/types"
import { useHistoriaQuery } from "@/features/gestion-estudiantil/inclusion/historia/api/use-historia-query"
import { ContenidoHistoria } from "@/features/gestion-estudiantil/inclusion/historia/components/contenido-historia"
import { DialogosHistoria, type DialogoHistoria } from "@/features/gestion-estudiantil/inclusion/historia/components/dialogos-historia"
import { AvisoPiar, ListaDatos, Par } from "@/features/gestion-estudiantil/inclusion/piar/components/ui-piar"
import { COLOR_ESTADO, nombreEstado } from "@/features/gestion-estudiantil/inclusion/piar/utils/piar"
import type { EstadoPiar } from "@/features/gestion-estudiantil/inclusion/piar/api/types"
import { mensajePiar } from "@/features/gestion-estudiantil/inclusion/piar/utils/errores-piar"

function Seccion({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-3 text-sm">
      <h2 className="text-lg font-semibold">{titulo}</h2>
      {children}
    </section>
  )
}

/** G.4.HIS.2: cabecera, faltantes y contenido de la historia escolar. */
export function HistoriaDetallePage() {
  const { historiaId } = useParams({ strict: false }) as { historiaId: string }
  const id = Number(historiaId)
  const { data, isPending, error, refetch } = useHistoriaQuery(id)
  const [dialogo, setDialogo] = useState<DialogoHistoria | null>(null)
  const ruta = (
    <Link className="hover:underline" to={paths.app.inclusionOrientacion.getHref()} search={{ tab: "historia" }}>
      Historia escolar
    </Link>
  )
  const objetivo = { id, estudiante: data?.estudiante.nombre ?? "" }

  return (
    <NoticeProvider>
      <TableScreen>
        <TableScreenHeader>
          <TableScreenTitle
            ruta={ruta}
            action={
              data && (
                <AccionesFila
                  modo="menu"
                  etiqueta={`Acciones de la historia escolar de ${data.estudiante.nombre}`}
                  acciones={[
                    { id: "ver", label: "Ver historia", icon: <EyeIcon />, disabled: true, onSelect: () => {} },
                    { id: "custodia", label: "Cambiar responsable de custodia", icon: <PersonCheckIcon />, disabled: !data.acciones.cambiar_custodia, onSelect: () => setDialogo({ tipo: "custodia", objetivo, actual: data.custodia.fk_tfuncionario }) },
                    { id: "recepcion", label: "Confirmar recepción de la historia escolar", icon: <CheckCircleIcon />, disabled: !data.acciones.confirmar_recepcion, onSelect: () => setDialogo({ tipo: "recepcion", objetivo }) },
                    { id: "entrega", label: "Registrar entrega de la historia escolar a la familia", icon: <PaperPlaneTiltIcon />, disabled: !data.acciones.registrar_entrega, onSelect: () => setDialogo({ tipo: "entrega", objetivo }) },
                  ].filter((a) => a.id !== "ver")}
                />
              )
            }
          >
            {data?.estudiante.nombre ?? "Historia escolar"}
          </TableScreenTitle>
        </TableScreenHeader>
        <TableScreenBody>
          <div className="grid gap-6 p-(--screen-spacing)">
            {error ? (
              <ErrorNoticeBanner error={new Error(mensajePiar(error, "historia escolar"))} action={{ label: "Reintentar", onClick: () => refetch() }} />
            ) : isPending || !data ? (
              <Skeleton className="h-48 w-full" />
            ) : (
              <>
                {data.solo_lectura && <AvisoPiar tipo="info">Esta historia está en consulta, solo lectura.</AvisoPiar>}
                {data.recepcion && !data.recepcion.confirmada_en && (
                  <AvisoPiar>Historia enviada por {data.recepcion.establecimiento_origen} el {formatFecha(data.recepcion.enviada_en)}. Recepción pendiente de confirmar.</AvisoPiar>
                )}
                <Seccion titulo="Datos generales">
                  <ListaDatos>
                    <Par label="Estudiante">{data.estudiante.nombre}</Par>
                    <Par label="Grado/Grupo">{data.estudiante.grado_grupo ?? "—"}</Par>
                    <Par label="PIAR">
                      {data.piar ? (
                        <Link className="text-primary hover:underline" to={paths.app.piarFicha.getHref(data.piar.id)}>
                          <Badge variant="soft" color={COLOR_ESTADO[data.piar.estado_codigo as EstadoPiar] ?? "muted"}>
                            <span>{data.contenido?.piares.find((p) => p.id === data.piar?.id)?.estado_nombre ?? nombreEstado(data.piar.estado_codigo)}</span>
                          </Badge>
                        </Link>
                      ) : (
                        "—"
                      )}
                    </Par>
                    <Par label="Responsable de custodia">{data.custodia.nombre ?? "—"}</Par>
                    <Par label="Última actualización">{data.ultima_actualizacion ? formatFecha(data.ultima_actualizacion) : "—"}</Par>
                  </ListaDatos>
                </Seccion>
                <Seccion titulo="Faltantes">
                  {data.faltantes.length ? (
                    <ul className="grid gap-1">
                      {data.faltantes.map((f) => (
                        <li key={f}>{TEXTO_FALTANTE[f] ?? f}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-muted-foreground">Sin faltantes.</p>
                  )}
                </Seccion>
                {data.contenido && <ContenidoHistoria contenido={data.contenido} />}
                {data.contenido_origen && data.recepcion && (
                  <section className="grid gap-6 border-t pt-6">
                    <div className="grid gap-1">
                      <h2 className="text-lg font-semibold">Historia recibida de {data.recepcion.establecimiento_origen}</h2>
                      <p className="text-sm text-muted-foreground">
                        En consulta, solo lectura. Los archivos sin enlace se conservan en el establecimiento de origen.
                      </p>
                    </div>
                    <ContenidoHistoria contenido={data.contenido_origen} />
                  </section>
                )}
                {data.recepcion?.confirmada_en && (
                  <Seccion titulo="Recepción">
                    <ListaDatos>
                      <Par label="Enviada por">{data.recepcion.establecimiento_origen}</Par>
                      <Par label="Enviada el">{formatFecha(data.recepcion.enviada_en)}</Par>
                      <Par label="Confirmada el">{formatFecha(data.recepcion.confirmada_en)}</Par>
                      <Par label="Observación">{data.recepcion.observacion ?? "—"}</Par>
                    </ListaDatos>
                  </Seccion>
                )}
                {data.entrega && (
                  <Seccion titulo="Entrega a la familia">
                    <ListaDatos>
                      <Par label="Fecha de entrega">{formatFecha(data.entrega.fecha_entrega)}</Par>
                      <Par label="Medio de entrega">{data.entrega.otro_medio ? `${data.entrega.medio}: ${data.entrega.otro_medio}` : data.entrega.medio}</Par>
                    </ListaDatos>
                  </Seccion>
                )}
              </>
            )}
          </div>
        </TableScreenBody>
        <DialogosHistoria dialogo={dialogo} onClose={() => setDialogo(null)} />
      </TableScreen>
    </NoticeProvider>
  )
}
