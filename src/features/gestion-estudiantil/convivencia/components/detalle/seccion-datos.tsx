import { Link } from "@tanstack/react-router"

import { FichaDatos } from "@/components/ficha-datos"
import { Badge } from "@/components/ui/badge"
import { paths } from "@/config/paths"

import { nombreDe, useCatalogo } from "@/features/gestion-estudiantil/commons/api/use-catalogo"
import { COLOR_ESTADO_PROCESO } from "@/features/gestion-estudiantil/convivencia/api/procesos-ui"
import type { EstadoProcesoCodigo } from "@/features/gestion-estudiantil/convivencia/api/procesos-types"
import { fechaHechosTexto } from "@/features/gestion-estudiantil/convivencia/api/ui-mappings"
import { formatFecha } from "@/features/gestion-estudiantil/commons/utils/formatos"
import type { CasoDetalle } from "@/features/gestion-estudiantil/convivencia/api/types"
import { SeccionPlegable } from "@/features/gestion-estudiantil/commons/components/seccion-plegable"

/** «Datos del caso»: fechas, catálogos, reporte, gestor, anotaciones de origen y descripción. */
export function SeccionDatosCasoDetalle({ caso }: { caso: CasoDetalle }) {
  const manifestaciones = useCatalogo("MANIFESTACION_SITUACION")
  const lugares = useCatalogo("LUGAR_SITUACION")
  const resultados = useCatalogo("RESULTADO_SEGUIMIENTO")
  const { fecha, hora } = fechaHechosTexto(caso)
  return (
    <SeccionPlegable encuadrada comoSeccion titulo="Datos del caso" contentClassName="flex flex-col gap-3 px-4 py-4">
      <FichaDatos
        datos={[
          { etiqueta: "Fecha de los hechos", valor: hora ? `${fecha} · ${hora}` : fecha },
          { etiqueta: "Fecha de conocimiento", valor: formatFecha(caso.fecha_conocimiento) },
          { etiqueta: "Manifestación", valor: caso.manifestacion_nombre ?? nombreDe(manifestaciones, caso.fk_tlv_manifestacion) },
          { etiqueta: "Lugar", valor: caso.lugar_nombre ?? nombreDe(lugares, caso.fk_tlv_lugar) },
          { etiqueta: "Reportado por", valor: caso.reporta_nombre },
          {
            etiqueta: "Gestor",
            valor: caso.fk_funcionario_gestor ? (
              caso.gestor_nombre
            ) : (
              <Badge variant="soft" color="warning">
                Sin gestor
              </Badge>
            ),
          },
          // El backend da el código (SUPERADA, PERSISTE…): se muestra su nombre del catálogo.
          {
            etiqueta: "Último seguimiento",
            valor: resultados.find((r) => r.codigo === caso.ultimo_seguimiento)?.label ?? caso.ultimo_seguimiento,
          },
          {
            etiqueta: "Registro vinculado",
            valor: caso.registro_vinculado ? (
              // F24: el registro de origen, con la etiqueta que da el backend y enlace a su detalle.
              <Link
                to={
                  caso.registro_vinculado.tipo === "CASO_REINTEGRACION"
                    ? paths.app.reintegracionCaso.getHref(caso.registro_vinculado.id)
                    : paths.app.prevencionPlanDetalle.getHref(caso.registro_vinculado.id)
                }
                className="text-primary hover:underline"
              >
                {[
                  caso.registro_vinculado.tipo_nombre,
                  caso.registro_vinculado.estudiante_nombre,
                  caso.registro_vinculado.fecha && formatFecha(caso.registro_vinculado.fecha),
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </Link>
            ) : caso.registro_vinculado_tipo ? (
              `${caso.registro_vinculado_tipo} #${caso.registro_vinculado_id ?? ""}`
            ) : (
              ""
            ),
          },
          {
            etiqueta: "Anotaciones de origen",
            ancho: true,
            valor: caso.anotaciones_origen?.length ? (
              <ul className="flex flex-col gap-1">
                {caso.anotaciones_origen.map((a) => (
                  <li key={a.id} className="flex flex-wrap items-center gap-2">
                    <span className="text-muted-foreground">{formatFecha(a.fecha)}</span>
                    <span>
                      <span className="font-semibold">{a.codigo}</span> · {a.descripcion}
                    </span>
                    <span className="text-muted-foreground">
                      — {[a.estudiante, a.registrador_nombre].filter(Boolean).join(" · ")}
                    </span>
                    {a.anulada && (
                      <Badge variant="soft" color="muted">
                        Anulada
                      </Badge>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              ""
            ),
          },
          // F31: los procesos abiertos desde este caso, con su estado.
          ...(caso.procesos_disciplinarios?.length
            ? [
                {
                  etiqueta: "Procesos disciplinarios",
                  ancho: true,
                  valor: (
                    <ul className="flex flex-col gap-1">
                      {caso.procesos_disciplinarios.map((p) => (
                        <li key={p.id} className="flex flex-wrap items-center gap-2">
                          <Link to={paths.app.convivenciaProceso.getHref(p.id)} className="text-primary hover:underline">
                            {[p.numero, p.estudiante].filter(Boolean).join(" · ")}
                          </Link>
                          {p.estado_nombre && (
                            <Badge
                              variant="soft"
                              color={COLOR_ESTADO_PROCESO[p.estado_codigo as EstadoProcesoCodigo] ?? "muted"}
                            >
                              {p.estado_nombre}
                            </Badge>
                          )}
                        </li>
                      ))}
                    </ul>
                  ),
                },
              ]
            : []),
          {
            etiqueta: "Descripción de los hechos",
            ancho: true,
            valor: <span className="whitespace-pre-wrap">{caso.descripcion}</span>,
          },
        ]}
      />
    </SeccionPlegable>
  )
}
