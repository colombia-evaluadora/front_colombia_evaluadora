import { Link } from "@tanstack/react-router"

import { TableScreenTabs, TableScreenTitle } from "@/components/layout/table-screen"
import { Button } from "@/components/ui/button"
import { ControlPointIcon } from "@/components/ui/icons"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { paths } from "@/config/paths"
import { establishmentsRoute } from "@/router"

import {
  PESTANAS_ESTABLECIMIENTOS,
  type PestanaEstablecimientos,
} from "@/features/establishment/institution/api/schema"
import { usePuedeGestionarEstablecimientosQuery } from "@/features/establishment/institution/api/query/use-puede-gestionar-establecimientos"
import { useOrientacionesPendientesQuery } from "@/features/establishment/institution/api/query/use-orientaciones-recibidas"
import { OrientacionesTab } from "@/features/establishment/institution/components/orientaciones/orientaciones-tab"
import { HerramientasTab } from "@/features/establishment/institution/components/herramientas/herramientas-tab"
import { VinculosTab } from "@/features/establishment/institution/components/vinculos/vinculos-tab"
import { EstablishmentsDataTable } from "@/features/establishment/institution/components/table/table-establishments"
import { useAccesoGestion } from "@/features/establishment/institution/hooks/use-acceso-gestion"
import { useMenuPermission } from "@/features/navigation/api/use-menu-permission"

/**
 * Vista Establecimientos con sus pestañas (informe, 2, 2.3, 2.4 y 2.5). Orientaciones, Vínculos de participación
 * y Herramientas externas solo para el Administrador y el Gestor administrativo del establecimiento y el Superadministrador.
 */
export function EstablishmentsPage() {
  const search = establishmentsRoute.useSearch()
  const navigate = establishmentsRoute.useNavigate()
  const acceso = useAccesoGestion()
  // Un EE nace con su rector: crearlo es del Superadministrador o del nivel territorial con Eliminar.
  const { puedeEliminar } = useMenuPermission("ESTABLECIMIENTO", { onlineOnlyWrites: true })
  const { data: puedeGestionarDirectivos } = usePuedeGestionarEstablecimientosQuery()

  const tab: PestanaEstablecimientos | undefined = acceso.visible ? search.tab : undefined
  // El Superadministrador ve el número del establecimiento que eligió.
  const eligio = !acceso.esSuperAdmin || search.ee != null
  const { data: pendientes = 0 } = useOrientacionesPendientesQuery(
    acceso.esSuperAdmin ? search.ee : undefined,
    acceso.visible && eligio,
  )

  const cambiarPestana = (value: string) =>
    navigate({
      // La paginación y el orden son de cada tabla: al cambiar de pestaña vuelven al inicio.
      search: (prev) => ({
        ...prev,
        tab: PESTANAS_ESTABLECIMIENTOS.find((p) => p === value),
        page: 0,
        sortBy: undefined,
        sortDir: undefined,
        orientacion: undefined,
        vinculo: undefined,
      }),
    })

  const encabezado = (
    <>
      <TableScreenTitle>Establecimientos</TableScreenTitle>
      <TableScreenTabs>
        <Tabs
          value={tab ?? "establecimientos"}
          onValueChange={(value) => cambiarPestana(String(value))}
        >
          <TabsList className="border-b-0">
            <TabsTrigger value="establecimientos">Establecimientos</TabsTrigger>
            {acceso.visible ? (
              <TabsTrigger value="orientaciones">
                {pendientes > 0 ? `Orientaciones (${pendientes})` : "Orientaciones"}
              </TabsTrigger>
            ) : null}
            {acceso.visible ? (
              <TabsTrigger value="vinculos">Vínculos de participación</TabsTrigger>
            ) : null}
            {acceso.visible ? (
              <TabsTrigger value="herramientas">Herramientas externas</TabsTrigger>
            ) : null}
          </TabsList>
        </Tabs>
      </TableScreenTabs>
    </>
  )

  if (tab === "orientaciones") return <OrientacionesTab encabezado={encabezado} acceso={acceso} />
  if (tab === "vinculos") return <VinculosTab encabezado={encabezado} acceso={acceso} />
  if (tab === "herramientas") return <HerramientasTab encabezado={encabezado} acceso={acceso} />

  return (
    <EstablishmentsDataTable
      encabezado={encabezado}
      action={
        puedeEliminar && puedeGestionarDirectivos ? (
          <Button
            render={<Link to={paths.app.establishments.add.getHref()} />}
            variant="fill"
            color="primary"
            size="sm"
            nativeButton={false}
          >
            <ControlPointIcon data-icon="inline-start" />
            Nuevo establecimiento
          </Button>
        ) : undefined
      }
    />
  )
}
