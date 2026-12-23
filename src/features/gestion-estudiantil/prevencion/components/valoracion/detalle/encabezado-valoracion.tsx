import { TableScreenHeader, TableScreenTitle } from "@/components/layout/table-screen"
import { NoticeOutlet } from "@/components/notice/notice-context"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { CheckCircleIcon, ControlPointIcon, EyeIcon, ProhibitIcon, XCircleIcon } from "@/components/ui/icons"
import { paths } from "@/config/paths"

import { useRegreso } from "@/features/gestion-estudiantil/commons/hooks/use-regreso"
import { AccionesFila } from "@/features/gestion-estudiantil/commons/components/acciones-fila"
import type { ValoracionDetalle } from "@/features/gestion-estudiantil/prevencion/api/types"
import { NIVEL_COLOR } from "@/features/gestion-estudiantil/prevencion/api/ui-mappings"
import type { useValoracionDetalle } from "@/features/gestion-estudiantil/prevencion/hooks/use-valoracion-detalle"

interface Props {
  valoracion: ValoracionDetalle
  d: ReturnType<typeof useValoracionDetalle>
}

/** Encabezado de la valoración: título con nivel y estado, Ver plan y el ⋮ con Anular valoración. */
export function EncabezadoValoracion({ valoracion: v, d }: Props) {
  const regreso = useRegreso({ ruta: "Prevención", to: paths.app.prevencionRetencion.getHref() })
  return (
    <TableScreenHeader>
      <TableScreenTitle
        ruta={regreso.ruta}
        action={
          <div className="flex shrink-0 items-center gap-2">
            {v.fk_tprevencion_plan != null && (
              <Button size="sm" type="button" variant="outline" color="neutral" onClick={d.verPlan}>
                <EyeIcon data-icon="inline-start" />
                Ver plan
              </Button>
            )}
            <AccionesFila
              modo="menu"
              etiqueta={`Acciones de la valoración de ${v.estudiante_nombre}`}
              acciones={[
                // G.8.VAL.3a: solo con la alternativa acordada y sin iniciar; la bandera es del backend, no del rol.
                ...(d.alternativa?.puede_iniciar
                  ? [
                      {
                        id: "iniciar-alternativa",
                        label: "Confirmar inicio de la alternativa",
                        icon: <CheckCircleIcon />,
                        disabled: v.anulada,
                        onSelect: () => d.accionAlternativa("iniciar-alternativa"),
                      },
                      {
                        id: "cancelar-alternativa",
                        label: "Cancelar la alternativa",
                        icon: <XCircleIcon />,
                        disabled: v.anulada,
                        onSelect: () => d.accionAlternativa("cancelar-alternativa"),
                      },
                    ]
                  : []),
                ...(d.alternativa?.puede_acordar
                  ? [{ id: "acordar-alternativa", label: "Acordar otra alternativa", icon: <ControlPointIcon />, disabled: v.anulada, onSelect: d.acordarAlternativa }]
                  : []),
                { id: "anular", label: "Anular valoración", icon: <ProhibitIcon />, disabled: v.anulada, onSelect: d.anular },
              ]}
            />
          </div>
        }
        onVolver={regreso.volver}
      >
        <span className="inline-flex flex-wrap items-center gap-2">
          Valoración · {v.estudiante_nombre} · {v.grado_grupo}
          <Badge variant="soft" color={NIVEL_COLOR[v.nivel_valor]}>
            <span>{v.nivel_nombre}</span>
          </Badge>
          {v.anulada && (
            <Badge variant="soft" color="muted">
              <span>Anulada</span>
            </Badge>
          )}
        </span>
      </TableScreenTitle>
      <NoticeOutlet className="mx-(--screen-spacing) my-4" />
    </TableScreenHeader>
  )
}
