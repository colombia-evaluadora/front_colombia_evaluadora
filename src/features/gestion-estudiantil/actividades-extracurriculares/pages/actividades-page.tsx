"use no memo"

import { useCallback, useState } from "react"
import { useNavigate } from "@tanstack/react-router"

import { ExportDialog } from "@/components/export-dialog"
import { NoticeProvider } from "@/components/notice/notice-context"
import { TableScreen, TableScreenTitle } from "@/components/layout/table-screen"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { ControlPointIcon } from "@/components/ui/icons"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { TablePaginationProvider } from "@/hooks/use-table-pagination"

import { useMenuPermission } from "@/features/navigation/api/use-menu-permission"
import { useCapacidadesGe } from "@/features/gestion-estudiantil/commons/api/use-capacidades-ge"
import type { OrdenServidor } from "@/features/gestion-estudiantil/commons/utils/orden-servidor"
import { useExportarActividades } from "@/features/gestion-estudiantil/actividades-extracurriculares/api/mutations/exportar"
import type {
  ActividadesQueryFilters,
  ServicioSocialQueryFilters,
} from "@/features/gestion-estudiantil/actividades-extracurriculares/api/types"
import { ListadoActividades } from "@/features/gestion-estudiantil/actividades-extracurriculares/components/listado-actividades"
import { DialogoActividad } from "@/features/gestion-estudiantil/actividades-extracurriculares/components/dialogos/dialogo-actividad"
import { ListadoServicioSocial } from "@/features/gestion-estudiantil/actividades-extracurriculares/components/listado-servicio-social"
import { useNavegacionActividades } from "@/features/gestion-estudiantil/actividades-extracurriculares/hooks/use-navegacion-actividades"
import { actividadesExtracurricularesRoute } from "@/router"

type Pestana = "actividades" | "servicio-social"

function ActividadesContent() {
  const { tab, nueva, modificar } = actividadesExtracurricularesRoute.useSearch()
  const navigate = useNavigate()
  const { irNueva, cerrarFormulario } = useNavegacionActividades()
  // Menú con crear y capacidad del backend; mientras cargan, deshabilitado (no oculto).
  const { puedeCrear } = useMenuPermission("ACTIVIDADES_EXTRACURRICULARES")
  const { data: cap } = useCapacidadesGe()
  const puedeCrearActividad = puedeCrear && Boolean(cap?.actividades_puede_crear)
  const pestana: Pestana = tab === "servicio-social" ? "servicio-social" : "actividades"
  // Filtros aplicados de la pestaña visible: cada listado los publica al montarse y al cambiarlos.
  const [aplicado, setAplicado] = useState<{ filters: ActividadesQueryFilters | ServicioSocialQueryFilters; orden: OrdenServidor | undefined } | null>(null)
  const setFiltros = useCallback((filters: ActividadesQueryFilters | ServicioSocialQueryFilters, orden: OrdenServidor | undefined) => setAplicado({ filters, orden }), [])
  const exportar = useExportarActividades()
  // En la línea del buscador, a la derecha, con el primario al final (CLAUDE.md §13), no en el título.
  const acciones = (
    <>
      <ExportDialog
        label="Exportar"
        texto="Exportar"
        description={
          pestana === "actividades"
            ? "Elige un formato para descargar las actividades con los filtros aplicados."
            : "Elige un formato para descargar el servicio social con los filtros aplicados."
        }
        disabled={aplicado == null}
        onExport={(format) => exportar.mutateAsync({ pestana, filters: aplicado!.filters, orden: aplicado!.orden, format })}
      />
      {/* «Nueva actividad» solo en la pestaña Actividades: Servicio social lista estudiantes, no actividades. */}
      {pestana === "actividades" && (
        <Button size="sm" type="button" disabled={!puedeCrearActividad} onClick={irNueva}>
          <ControlPointIcon data-icon="inline-start" />
          Nueva actividad
        </Button>
      )}
    </>
  )

  const encabezado = (
    <>
      <TableScreenTitle>Actividades extracurriculares</TableScreenTitle>
      <Tabs
        value={pestana}
        onValueChange={(v) =>
          navigate({
            to: ".",
            search: { tab: v === "servicio-social" ? "servicio-social" : undefined },
            replace: true,
          } as never)
        }
      >
        <TabsList>
          <TabsTrigger value="actividades">Actividades</TabsTrigger>
          <TabsTrigger value="servicio-social">Servicio social</TabsTrigger>
        </TabsList>
      </Tabs>
    </>
  )

  return (
    <>
      {/* Una paginación por pestaña: al cambiar de pestaña el estado vuelve a la primera página. */}
      <TablePaginationProvider key={pestana}>
        {pestana === "actividades" ? (
          <ListadoActividades onFiltersChange={setFiltros} encabezado={encabezado} acciones={acciones} />
        ) : (
          <ListadoServicioSocial onFiltersChange={setFiltros} encabezado={encabezado} acciones={acciones} />
        )}
      </TablePaginationProvider>
      {(nueva || modificar != null) && <DialogoActividad actividadId={modificar} onClose={cerrarFormulario} />}
    </>
  )
}

/** Actividades extracurriculares (Gestión Estudiantil §6): listado de actividades y de servicio social. */
export function ActividadesPage() {
  const { puedeVer, isLoading } = useMenuPermission("ACTIVIDADES_EXTRACURRICULARES")

  if (!isLoading && !puedeVer) {
    return (
      <Alert variant="destructive" className="m-4 w-auto">
        <AlertDescription>No tiene acceso a las actividades extracurriculares.</AlertDescription>
      </Alert>
    )
  }

  return (
    <NoticeProvider>
      <TableScreen>
        <ActividadesContent />
      </TableScreen>
    </NoticeProvider>
  )
}
