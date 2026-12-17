import { useNotify } from "@/components/notice/notice-context"
import { CheckIcon, CopyIcon, InfoIcon, PowerIcon, TrashIcon, WarningIcon } from "@/components/ui/icons"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

import {
  useActivarReporteExterno,
  useEliminarReporteExterno,
  useInactivarReporteExterno,
  useNuevaVersionReporteExterno,
} from "@/features/configuracion-reportes/api/mutations/reportes-externos"
import type { ReporteResumen } from "@/features/configuracion-reportes/api/types-reportes-externos"
import { textoActivar, tituloActivar, vistaPreviaActivar } from "@/features/configuracion-reportes/lib/reportes-externos"
import { DialogoConfirmar } from "@/features/evaluacion-desempeno/components/dialogo-confirmar"

export type TipoAccionReporte = "activar" | "nueva-version" | "inactivar" | "eliminar"

export interface AccionReporte {
  tipo: TipoAccionReporte
  reporte: ReporteResumen
}

interface Props {
  accion: AccionReporte
  onClose: () => void
  /** `nuevoId` solo en Nueva versión: el Borrador recién creado. */
  onHecho?: (tipo: TipoAccionReporte, nuevoId?: number) => void
}

/** Confirmaciones de Activar, Nueva versión, Inactivar y Eliminar (R.3.CFG.5 y 6); el error del back se ve en el mismo diálogo. */
export function DialogosReporteExterno({ accion, onClose, onHecho }: Props) {
  const { reporte } = accion
  const { notify } = useNotify()
  const activar = useActivarReporteExterno()
  const nuevaVersion = useNuevaVersionReporteExterno()
  const inactivar = useInactivarReporteExterno()
  const eliminar = useEliminarReporteExterno()
  const etiqueta = `${reporte.nombre} · ${reporte.version}`
  const terminar = (mensaje: string, nuevoId?: number) => {
    notify(mensaje, { variant: "success" })
    onHecho?.(accion.tipo, nuevoId)
    onClose()
  }

  if (accion.tipo === "activar") {
    return (
      <DialogoConfirmar
        titulo={tituloActivar(reporte)}
        iconoTitulo={<WarningIcon aria-hidden className="size-5 shrink-0 text-yellow" />}
        accion="Activar"
        icono={<CheckIcon data-icon="inline-start" />}
        pendiente={activar.isPending}
        error={activar.error}
        onClose={onClose}
        onConfirmar={() => activar.mutate(reporte.id, { onSuccess: (r) => terminar(`Se activó la versión ${r.activada.version}${r.inactivada ? ` y la ${r.inactivada.version} pasó a Inactivo` : ""}.`) })}
      >
        <p>{textoActivar(reporte)}</p>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Versión</TableHead>
              <TableHead>Ahora</TableHead>
              <TableHead>Después</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {vistaPreviaActivar(reporte).map((f) => (
              <TableRow key={f.version}>
                <TableCell>{f.version}</TableCell>
                <TableCell>{f.ahora}</TableCell>
                <TableCell>{f.despues}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DialogoConfirmar>
    )
  }

  if (accion.tipo === "nueva-version") {
    return (
      <DialogoConfirmar
        titulo={`Nueva versión de ${etiqueta}`}
        iconoTitulo={<InfoIcon aria-hidden className="size-5 shrink-0 text-primary" />}
        accion="Crear nueva versión"
        icono={<CopyIcon data-icon="inline-start" />}
        pendiente={nuevaVersion.isPending}
        error={nuevaVersion.error}
        onClose={onClose}
        onConfirmar={() =>
          nuevaVersion.mutate(reporte.id, { onSuccess: (c) => terminar(`Se creó la versión ${c.version} en Borrador.`, c.id) })
        }
      >
        <p>
          Se copiará el reporte{" "}
          <strong>
            {reporte.nombre} · versión {reporte.version}
          </strong>{" "}
          <strong>(Activo)</strong> en un reporte en Borrador, que podrá modificar. <strong>Se creará la versión {reporte.siguienteVersion}</strong>. La
          versión {reporte.version} sigue Activa hasta que active la nueva; entonces pasará a Inactivo.
        </p>
      </DialogoConfirmar>
    )
  }

  if (accion.tipo === "inactivar") {
    return (
      <DialogoConfirmar
        titulo={`Inactivar ${etiqueta}`}
        accion="Inactivar"
        icono={<PowerIcon data-icon="inline-start" />}
        destructiva
        pendiente={inactivar.isPending}
        error={inactivar.error}
        onClose={onClose}
        onConfirmar={() => inactivar.mutate(reporte.id, { onSuccess: () => terminar(`La versión ${reporte.version} quedó Inactiva.`) })}
      >
        <p>
          <strong>{etiqueta}</strong> dejará de ofrecerse para generar en Cobertura Educativa. Los archivos ya generados se conservan.
        </p>
      </DialogoConfirmar>
    )
  }

  return (
    <DialogoConfirmar
      titulo={`Eliminar ${etiqueta}`}
      accion="Eliminar"
      icono={<TrashIcon data-icon="inline-start" />}
      destructiva
      pendiente={eliminar.isPending}
      error={eliminar.error}
      onClose={onClose}
      onConfirmar={() => eliminar.mutate(reporte.id, { onSuccess: () => terminar(`«${etiqueta}» se eliminó.`) })}
    >
      <p>
        <strong>{etiqueta}</strong> se eliminará con sus columnas y equivalencias. Solo se elimina un reporte que nunca se generó.
      </p>
    </DialogoConfirmar>
  )
}
