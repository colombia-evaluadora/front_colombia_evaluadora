import { TableScreenHeader, TableScreenTitle } from "@/components/layout/table-screen"
import { NoticeOutlet } from "@/components/notice/notice-context"
import { Button } from "@/components/ui/button"
import { FloppyDiskIcon, XIcon } from "@/components/ui/icons"
import { paths } from "@/config/paths"

import { useRegreso } from "@/features/gestion-estudiantil/commons/hooks/use-regreso"
import { AccionesFila } from "@/features/gestion-estudiantil/commons/components/acciones-fila"
import { IconoCarga } from "@/features/gestion-estudiantil/commons/components/icono-carga"
import type { SenalSMDetalle } from "@/features/gestion-estudiantil/prevencion/api/types"
import { BadgeEstadoSenal } from "@/features/gestion-estudiantil/prevencion/components/salud-mental/badges-senal"
import { accionesSenal } from "@/features/gestion-estudiantil/prevencion/components/salud-mental/acciones-senal"
import type { useSenalDetalle } from "@/features/gestion-estudiantil/prevencion/hooks/use-senal-detalle"

interface Props {
  senal: SenalSMDetalle
  d: ReturnType<typeof useSenalDetalle>
}

/**
 * Encabezado de la señal (G.8.SAL.4-6): título con estado; Cancelar/Guardar mientras se puede valorar y, ya
 * valorada, el ⋮ con Registrar atención y Cerrar.
 */
export function EncabezadoSenal({ senal: s, d }: Props) {
  const regreso = useRegreso({ ruta: "Prevención", to: paths.app.prevencionRetencion.getHref() })
  const menu = accionesSenal(s, `Acciones de la señal de ${s.estudiante_nombre}`, (accion) => {
    if (accion === "atencion") d.abrirAtencion()
    else if (accion === "cerrar") d.abrirCierre()
  })
  const acciones = menu.acciones.filter((a) => a.id === "atencion" || a.id === "cerrar")

  return (
    <TableScreenHeader>
      <TableScreenTitle
        ruta={regreso.ruta}
        action={
          <div className="flex shrink-0 items-center gap-2">
            {s.puede_valorar && (
              <>
                <Button size="sm" type="button" variant="outline" color="neutral" disabled={d.pending} onClick={regreso.volver}>
                  <XIcon data-icon="inline-start" />
                  Cancelar
                </Button>
                <Button size="sm" type="button" disabled={d.pending} onClick={d.guardar}>
                  <IconoCarga cargando={d.pending}>
                    <FloppyDiskIcon data-icon="inline-start" />
                  </IconoCarga>
                  Guardar
                </Button>
              </>
            )}
            {s.ve_sensible && s.estado !== "POR_VALORAR" && (
              <AccionesFila modo="menu" etiqueta={menu.etiqueta} acciones={acciones} />
            )}
          </div>
        }
        onVolver={regreso.volver}
      >
        <span className="inline-flex flex-wrap items-center gap-2">
          Señal de salud mental · {s.estudiante_nombre} · {s.grado_grupo}
          <BadgeEstadoSenal estado={s.estado} nombre={s.estado_nombre} />
        </span>
      </TableScreenTitle>
      <NoticeOutlet className="mx-(--screen-spacing) my-4" />
    </TableScreenHeader>
  )
}
