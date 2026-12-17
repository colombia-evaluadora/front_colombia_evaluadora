import { useState } from "react"
import { useNavigate } from "@tanstack/react-router"

import { ConfirmDiscardDialog } from "@/components/confirm-discard-dialog"
import { TableScreenBody, TableScreenHeader, TableScreenTitle } from "@/components/layout/table-screen"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { NoticeOutlet, useNotify } from "@/components/notice/notice-context"
import { Button } from "@/components/ui/button"
import { CheckIcon, ControlPointIcon, CopyIcon, FloppyDiskIcon, PowerIcon, SpinnerIcon, TrashIcon, XIcon } from "@/components/ui/icons"
import { paths } from "@/config/paths"

import { useEliminarColumnaReporte, useGuardarReporteExterno } from "@/features/configuracion-reportes/api/mutations/reportes-externos"
import { useDatosOpcionesQuery } from "@/features/configuracion-reportes/api/query/use-reportes-externos-query"
import type { ColumnaReporte, ReporteDetalle } from "@/features/configuracion-reportes/api/types-reportes-externos"
import { CamposCabeceraReporte } from "@/features/configuracion-reportes/components/campos-cabecera-reporte"
import { DialogColumna } from "@/features/configuracion-reportes/components/dialog-columna"
import { DialogEquivalencias } from "@/features/configuracion-reportes/components/dialog-equivalencias"
import { DialogosReporteExterno, type AccionReporte, type TipoAccionReporte } from "@/features/configuracion-reportes/components/dialogos-reporte-externo"
import { EstadoReporteBadge } from "@/features/configuracion-reportes/components/estado-reporte-badge"
import { TablaColumnasReporte } from "@/features/configuracion-reportes/components/tabla-columnas-reporte"
import { useCabeceraReporteForm } from "@/features/configuracion-reportes/hooks/use-cabecera-reporte-form"
import { cabeceraGuardada, resumenDeDetalle } from "@/features/configuracion-reportes/lib/reportes-externos"
import { DialogoConfirmar } from "@/features/evaluacion-desempeno/components/dialogo-confirmar"

type Dialogo = { tipo: "equivalencias"; columna: ColumnaReporte } | { tipo: "columna" } | { tipo: "eliminar-columna"; columna: ColumnaReporte } | { tipo: "salir" } | null

/**
 * Configurar o consultar una versión de reporte (R.3.CFG.1 a 6): cabecera editable y columnas. Solo un Borrador se modifica; un
 * Activo o Inactivo se ve sin controles de edición y ofrece Nueva versión o Inactivar.
 */
export function ReporteExternoConfigurarContenido({ detalle }: { detalle: ReporteDetalle }) {
  const navigate = useNavigate()
  const { notify } = useNotify()
  const guardar = useGuardarReporteExterno()
  const eliminarColumna = useEliminarColumnaReporte()
  const datos = useDatosOpcionesQuery(detalle.unidadId)
  const resumen = resumenDeDetalle(detalle)
  const [dialogo, setDialogo] = useState<Dialogo>(null)
  const [accion, setAccion] = useState<AccionReporte | null>(null)
  const soloLectura = !detalle.puedeModificar

  const { form, hayCambios } = useCabeceraReporteForm({
    inicial: cabeceraGuardada(detalle),
    onGuardar: (valores) =>
      guardar.mutate({ id: detalle.id, valores }, { onSuccess: () => notify("Los cambios del reporte se guardaron.", { variant: "success" }) }),
  })

  const volver = () => void navigate({ to: paths.app.configuracionReportesExternos.getHref() })
  const salir = () => (hayCambios ? setDialogo({ tipo: "salir" }) : volver())
  const pedir = (tipo: TipoAccionReporte) => setAccion({ tipo, reporte: resumen })
  const alHacer = (tipo: TipoAccionReporte, nuevoId?: number) => {
    if (tipo === "eliminar") volver()
    if (tipo === "nueva-version" && nuevoId != null) {
      void navigate({ to: paths.app.configuracionReportesExternoConfigurar.getHref(nuevoId), search: { nombre: detalle.nombre } })
    }
  }

  return (
    <>
      <TableScreenHeader>
        <TableScreenTitle
          ruta="Reportes externos"
          onVolver={salir}
          action={
            <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
              {detalle.estado === "BORRADOR" && (
                <>
                  <Button type="button" size="sm" variant="outline" color="neutral" disabled={!resumen.puedeEliminar} onClick={() => pedir("eliminar")}>
                    <TrashIcon data-icon="inline-start" />
                    Eliminar
                  </Button>
                  <Button type="button" size="sm" variant="outline" color="neutral" disabled={!resumen.puedeActivar || hayCambios} onClick={() => pedir("activar")}>
                    <CheckIcon data-icon="inline-start" />
                    Activar
                  </Button>
                </>
              )}
              {detalle.estado === "ACTIVO" && (
                <>
                  <Button type="button" size="sm" variant="outline" color="neutral" disabled={!resumen.puedeInactivar} onClick={() => pedir("inactivar")}>
                    <PowerIcon data-icon="inline-start" />
                    Inactivar
                  </Button>
                  <Button type="button" size="sm" variant="outline" color="neutral" disabled={!resumen.puedeNuevaVersion} onClick={() => pedir("nueva-version")}>
                    <CopyIcon data-icon="inline-start" />
                    Nueva versión
                  </Button>
                </>
              )}
              {!soloLectura && (
                <>
                  <Button type="button" size="sm" variant="outline" color="neutral" disabled={guardar.isPending} onClick={hayCambios ? () => form.reset() : salir}>
                    <XIcon data-icon="inline-start" />
                    {hayCambios ? "Cancelar" : "Cerrar"}
                  </Button>
                  <Button type="button" size="sm" disabled={!hayCambios || guardar.isPending} onClick={() => void form.handleSubmit()}>
                    {guardar.isPending ? <SpinnerIcon data-icon="inline-start" className="animate-spin" /> : <FloppyDiskIcon data-icon="inline-start" />}
                    Guardar
                  </Button>
                </>
              )}
            </div>
          }
        >
          <span className="inline-flex flex-wrap items-center gap-2">
            {detalle.nombre}
            <EstadoReporteBadge estado={detalle.estado} />
          </span>
        </TableScreenTitle>
      </TableScreenHeader>
      <NoticeOutlet className="mx-(--screen-spacing) my-4" />
      <TableScreenBody>
        <ErrorNoticeBanner error={guardar.error} />
        <form
          noValidate
          className="grid gap-x-4 gap-y-5 sm:grid-cols-2 lg:grid-cols-3"
          onSubmit={(e) => {
            e.preventDefault()
            if (!guardar.isPending) void form.handleSubmit()
          }}
        >
          <CamposCabeceraReporte form={form} version={detalle.version} soloLectura={soloLectura} />
        </form>
        {!soloLectura && <p className="text-xs text-muted-foreground">Los campos marcados con * son obligatorios</p>}
        <div className="mt-6 flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold">Columnas ({detalle.columnas.length})</h2>
          <Button
            type="button"
            size="sm"
            disabled={soloLectura || !datos.data || detalle.columnas.length >= 40}
            onClick={() => setDialogo({ tipo: "columna" })}
          >
            <ControlPointIcon data-icon="inline-start" />
            Agregar columna
          </Button>
        </div>
        <TablaColumnasReporte
          reporteId={detalle.id}
          columnas={detalle.columnas}
          datos={datos.data ?? []}
          puedeModificar={!soloLectura}
          onEquivalencias={(columna) => setDialogo({ tipo: "equivalencias", columna })}
          onEliminar={(columna) => setDialogo({ tipo: "eliminar-columna", columna })}
        />
      </TableScreenBody>
      {dialogo?.tipo === "equivalencias" && (
        <DialogEquivalencias
          reporteId={detalle.id}
          sistemaDestino={detalle.sistemaDestino}
          columna={dialogo.columna}
          soloLectura={soloLectura}
          onClose={() => setDialogo(null)}
        />
      )}
      {dialogo?.tipo === "columna" && (
        <DialogColumna reporteId={detalle.id} columnas={detalle.columnas} datos={datos.data ?? []} onClose={() => setDialogo(null)} />
      )}
      {dialogo?.tipo === "eliminar-columna" && (
        <DialogoConfirmar
          titulo="Eliminar columna"
          accion="Eliminar"
          icono={<TrashIcon data-icon="inline-start" />}
          destructiva
          pendiente={eliminarColumna.isPending}
          error={eliminarColumna.error}
          onClose={() => {
            eliminarColumna.reset()
            setDialogo(null)
          }}
          onConfirmar={() =>
            eliminarColumna.mutate(
              { id: detalle.id, columna: dialogo.columna.id },
              {
                onSuccess: () => {
                  notify(`La columna «${dialogo.columna.encabezado}» se eliminó.`, { variant: "success" })
                  setDialogo(null)
                },
              },
            )
          }
        >
          <p>
            La columna <strong>{dialogo.columna.encabezado}</strong> se eliminará con sus equivalencias.
          </p>
        </DialogoConfirmar>
      )}
      {accion && <DialogosReporteExterno accion={accion} onClose={() => setAccion(null)} onHecho={alHacer} />}
      <ConfirmDiscardDialog open={dialogo?.tipo === "salir"} onOpenChange={(abierto) => !abierto && setDialogo(null)} onConfirm={volver} />
    </>
  )
}
