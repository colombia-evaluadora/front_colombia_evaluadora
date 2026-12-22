import { useState } from "react"
import { Link, useParams } from "@tanstack/react-router"
import type { ColumnDef } from "@tanstack/react-table"

import { TableScreen, TableScreenBody, TableScreenHeader, TableScreenTitle } from "@/components/layout/table-screen"
import { NoticeOutlet, NoticeProvider } from "@/components/notice/notice-context"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ControlPointIcon } from "@/components/ui/icons"
import { Skeleton } from "@/components/ui/skeleton"
import { paths } from "@/config/paths"

import { useRegreso } from "@/features/gestion-estudiantil/commons/hooks/use-regreso"
import { formatFecha } from "@/features/gestion-estudiantil/commons/utils/formatos"
import { useMenuPermission } from "@/features/navigation/api/use-menu-permission"
import { useEjecutarPiar } from "@/features/gestion-estudiantil/inclusion/piar/api/mutations/piar"
import { useEscalamientoFuncionariosQuery, useEscalamientoQuery } from "@/features/gestion-estudiantil/inclusion/piar/api/query/use-piar-query"
import type { AtencionEscalamiento, Escalamiento } from "@/features/gestion-estudiantil/inclusion/piar/api/types"
import { FormDialogPiar } from "@/features/gestion-estudiantil/inclusion/piar/components/form-dialog-piar"
import { TablaDatos } from "@/features/gestion-estudiantil/inclusion/piar/components/tabla-datos"
import { AvisoPiar, ListaDatos, Par } from "@/features/gestion-estudiantil/inclusion/piar/components/ui-piar"
import { mensajePiar } from "@/features/gestion-estudiantil/inclusion/piar/utils/errores-piar"

const columnas: ColumnDef<AtencionEscalamiento>[] = [
  { id: "fecha", accessorFn: (a) => formatFecha(a.fecha), header: "Fecha" },
  { id: "accion", accessorKey: "accion", header: "Acción realizada", cell: ({ row }) => <span className="whitespace-normal [overflow-wrap:anywhere]">{row.original.accion}</span> },
  { id: "responsable", accessorFn: (a) => a.responsable ?? "—", header: "Responsable" },
]

/** AJU.7: registra una atención; el gate y las fechas válidas los decide el backend y se muestran tal cual. */
function DialogoAtencion({ e, onClose }: { e: Escalamiento; onClose: () => void }) {
  const ejecutar = useEjecutarPiar()
  const { data: funcionarios = [] } = useEscalamientoFuncionariosQuery(e.fk_tpiar_ajuste, true)
  return (
    <FormDialogPiar
      abierto
      onClose={onClose}
      titulo={`Registrar atención del escalamiento — ${e.estudiante}`}
      descripcion={`${e.area} · escalado el ${formatFecha(e.escalado_en)}`}
      confirmar="Guardar"
      campos={[
        { name: "accion", label: "Acción realizada", kind: "area", required: true, min: 10, max: 1000 },
        { name: "responsable", label: "Responsable", kind: "select", required: true, options: funcionarios },
        { name: "fecha", label: "Fecha", kind: "fecha", required: true },
      ]}
      onSubmit={(v) =>
        ejecutar("post", `/ajustes/${e.fk_tpiar_ajuste}/atenciones-escalamiento`, {
          ACCION: v.accion,
          FECHA: v.fecha,
          FK_FUNCIONARIO: Number(v.responsable),
        })
      }
    />
  )
}

function Contenido({ ajusteId }: { ajusteId: number }) {
  const regreso = useRegreso({ ruta: "Inclusión y orientación", to: paths.app.inclusionOrientacion.getHref() })
  const { data: e, isPending, error, refetch } = useEscalamientoQuery(ajusteId)
  const permiso = useMenuPermission("INCLUSION_ESCALAMIENTO")
  const [abierto, setAbierto] = useState(false)
  if (isPending) return <div className="grid gap-3 p-6"><Skeleton className="h-10 w-1/2" /><Skeleton className="h-64 w-full" /></div>
  if (error || !e)
    return (
      <div className="grid justify-items-start gap-3 p-6">
        <AvisoPiar tipo="error">{mensajePiar(error)}</AvisoPiar>
        <Button size="sm" variant="outline" color="neutral" onClick={() => refetch()}>Reintentar</Button>
      </div>
    )
  return (
    <>
      <TableScreenHeader>
        <TableScreenTitle
          ruta={regreso.ruta}
          onVolver={regreso.volver}
        >
          <span className="flex flex-wrap items-center gap-2">
            PIAR · {e.estudiante} · {e.grado_grupo}
            <Badge variant="soft" color="muted"><span>{e.estado_piar}</span></Badge>
          </span>
        </TableScreenTitle>
        <NoticeOutlet className="px-(--screen-spacing) pt-3" />
      </TableScreenHeader>
      <TableScreenBody contentClassName="flex flex-col gap-4">
        <AvisoPiar tipo="info">
          Ajuste escalado el {formatFecha(e.escalado_en)}{e.escalado_por ? ` por ${e.escalado_por}` : ""}.
          {e.abierto
            ? " Puede registrar atenciones del escalamiento; el ajuste no se modifica desde aquí."
            : " Un seguimiento posterior (Mantener o Modificar) ya cerró la alerta."}
        </AvisoPiar>
        <ListaDatos>
          <Par label="Ajuste">{e.area} · {e.ajuste}</Par>
          <Par label="Período de evaluación">{e.periodo_evaluacion}</Par>
          <Par label="Avance">{e.avance}</Par>
          <Par label="Resultado del ajuste">{e.resultado ? <Badge variant="soft" color="info"><span>{e.resultado}</span></Badge> : "—"}</Par>
          <Par label="Decisión">{e.decision ? <Badge variant="soft" color="warning"><span>{e.decision}</span></Badge> : "—"}</Par>
        </ListaDatos>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-medium">Atenciones del escalamiento</h2>
          <Button size="sm" disabled={!permiso.puedeCrear || !e.abierto} onClick={() => setAbierto(true)}>
            <ControlPointIcon data-icon="inline-start" />
            Registrar atención del escalamiento
          </Button>
        </div>
        <TablaDatos id="piar-atenciones-escalamiento" columns={columnas} rows={e.atenciones} rowId={(a) => String(a.id)} emptyMessage="Aún no hay atenciones registradas." growColumnId="accion" />
        <p className="text-xs text-muted-foreground">
          La atención no cierra la alerta ni cambia el ajuste.{" "}
          <Link className="text-primary hover:underline" to={paths.app.piarFicha.getHref(e.fk_tpiar)}>Ver el PIAR</Link>
        </p>
      </TableScreenBody>
      {abierto && <DialogoAtencion e={e} onClose={() => setAbierto(false)} />}
    </>
  )
}

/** G.4.PIA.FIC.7: vista del Supervisor de sede, solo lectura, con las atenciones del escalamiento. */
export function PiarEscalamientoPage() {
  const { ajusteId } = useParams({ strict: false }) as { ajusteId: string }
  return (
    <NoticeProvider>
      <TableScreen>
        <Contenido ajusteId={Number(ajusteId)} />
      </TableScreen>
    </NoticeProvider>
  )
}
