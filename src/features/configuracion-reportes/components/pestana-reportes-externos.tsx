import { useMemo, useState } from "react"
import { useNavigate } from "@tanstack/react-router"

import { TableScreenActions, TableScreenBody } from "@/components/layout/table-screen"
import { Button } from "@/components/ui/button"
import { ControlPointIcon } from "@/components/ui/icons"
import { paths } from "@/config/paths"
import { useMenuPermission } from "@/features/navigation/api/use-menu-permission"

import { useListaPkQuery, useReportesExternosQuery } from "@/features/configuracion-reportes/api/query/use-reportes-externos-query"
import { esOrdenReporte } from "@/features/configuracion-reportes/api/schema-reportes-externos"
import {
  ESTADOS_REPORTE,
  ETIQUETA_ESTADO_REPORTE,
  type ReporteResumen,
  type ReportesParams,
} from "@/features/configuracion-reportes/api/types-reportes-externos"
import { CabeceraReportesExternos } from "@/features/configuracion-reportes/components/cabecera-reportes-externos"
import { DialogReporteExterno } from "@/features/configuracion-reportes/components/dialog-reporte-externo"
import { DialogosReporteExterno, type AccionReporte } from "@/features/configuracion-reportes/components/dialogos-reporte-externo"
import { TablaReportesExternos } from "@/features/configuracion-reportes/components/tabla-reportes-externos"
import { useReportesExternosFiltros } from "@/features/configuracion-reportes/hooks/use-reportes-externos-filtros"
import { BuscadorFiltros } from "@/features/evaluacion-desempeno/components/buscador-filtros"

const OPCIONES_ESTADO = ESTADOS_REPORTE.map((e) => ({ value: e, label: ETIQUETA_ESTADO_REPORTE[e] }))

/** Pestaña «Reportes externos» (R.3.REP.1 a 3, 4): el listado con sus filtros, las acciones por fila y el alta. */
export function PestanaReportesExternos() {
  const navigate = useNavigate()
  const permiso = useMenuPermission("CONFIG_REPORTES_EXTERNOS")
  const { search, filtrar, elegirPestana } = useReportesExternosFiltros()
  const unidades = useListaPkQuery("UNIDAD_REPORTE")
  const [creando, setCreando] = useState(false)
  const [accion, setAccion] = useState<AccionReporte | null>(null)

  const params: ReportesParams = {
    buscar: search.buscar ?? "",
    estado: search.estado ?? "",
    unidad: search.unidad ?? null,
    orden: esOrdenReporte(search.sortBy) ? search.sortBy : "",
    desc: search.sortDir === "desc",
    page: search.page,
    pageSize: search.pageSize,
  }
  const q = useReportesExternosQuery(params)
  const opcionesUnidad = useMemo(() => (unidades.data ?? []).map((u) => ({ value: String(u.id), label: u.nombre })), [unidades.data])

  const irAConfigurar = (id: number, nombre: string) =>
    void navigate({ to: paths.app.configuracionReportesExternoConfigurar.getHref(id), search: { nombre } })
  const pedir = (tipo: AccionReporte["tipo"]) => (reporte: ReporteResumen) => setAccion({ tipo, reporte })

  return (
    <>
      <CabeceraReportesExternos pestana="REPORTES" onPestana={elegirPestana}>
        <BuscadorFiltros
          id="reportes-externos-buscar"
          label="Buscar reporte externo"
          buscar={params.buscar}
          filtros={[
            { clave: "estado", label: "Estado", opciones: OPCIONES_ESTADO },
            { clave: "unidad", label: "Unidad", opciones: opcionesUnidad },
          ]}
          valores={{ estado: params.estado, unidad: params.unidad != null ? String(params.unidad) : "" }}
          onCambiar={filtrar}
        />
        <TableScreenActions>
          <Button size="sm" disabled={!permiso.puedeCrear} onClick={() => setCreando(true)}>
            <ControlPointIcon data-icon="inline-start" />
            Nuevo reporte externo
          </Button>
        </TableScreenActions>
      </CabeceraReportesExternos>
      <TableScreenBody>
        <TablaReportesExternos
          datos={q.data}
          isPending={q.isPending}
          error={q.error}
          onRetry={() => void q.refetch()}
          hayFiltros={Boolean(params.buscar || params.estado || params.unidad != null)}
          acciones={{
            onVer: (r) => irAConfigurar(r.id, r.nombre),
            onActivar: pedir("activar"),
            onNuevaVersion: pedir("nueva-version"),
            onInactivar: pedir("inactivar"),
            onEliminar: pedir("eliminar"),
          }}
        />
      </TableScreenBody>
      {creando && <DialogReporteExterno onClose={() => setCreando(false)} onCreado={irAConfigurar} />}
      {accion && (
        <DialogosReporteExterno
          accion={accion}
          onClose={() => setAccion(null)}
          onHecho={(tipo, nuevoId) => {
            if (tipo === "nueva-version" && nuevoId != null) irAConfigurar(nuevoId, accion.reporte.nombre)
          }}
        />
      )}
    </>
  )
}
