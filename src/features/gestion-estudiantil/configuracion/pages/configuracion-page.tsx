import { useCallback, useState } from "react"
import { Link } from "@tanstack/react-router"

import { TableScreen, TableScreenBody } from "@/components/layout/table-screen"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { NoticeProvider } from "@/components/notice/notice-context"
import { Alert, AlertAction, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { InfoIcon } from "@/components/ui/icons"
import { paths } from "@/config/paths"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { TablePaginationProvider, useTablePagination } from "@/hooks/use-table-pagination"

import { ComboOpciones } from "@/features/gestion-estudiantil/commons/components/combo-opciones"
import { useConfiguracionAcceso } from "@/features/gestion-estudiantil/configuracion/hooks/use-configuracion-acceso"
import { CatalogoTab } from "@/features/gestion-estudiantil/configuracion/components/catalogo/catalogo-tab"
import { EncabezadoConfiguracion } from "@/features/gestion-estudiantil/configuracion/components/encabezado-configuracion"
import { useMenuPermission } from "@/features/navigation/api/use-menu-permission"
import { InclusionTab } from "@/features/gestion-estudiantil/configuracion/components/inclusion/inclusion-tab"
import { NivelesTab } from "@/features/gestion-estudiantil/configuracion/components/niveles/niveles-tab"
import { ProcesoTab } from "@/features/gestion-estudiantil/configuracion/components/proceso-disciplinario/proceso-tab"
import { RiesgoTab } from "@/features/gestion-estudiantil/configuracion/components/riesgo/riesgo-tab"
import { ServicioSocialTab } from "@/features/gestion-estudiantil/configuracion/components/servicio-social/servicio-social-tab"
import { RemisionesTab } from "@/features/gestion-estudiantil/configuracion/components/remisiones/remisiones-tab"
import {
  PESTANAS_CONFIGURACION,
  guardarPestanaConfiguracion,
  pestanaConfiguracionGuardada,
  type PestanaConfiguracion,
} from "@/features/gestion-estudiantil/configuracion/utils/pestana"

function ConfiguracionContent() {
  const { goToPage } = useTablePagination()
  const { establecimiento: ee, acceso, cargando, sinEstablecimiento, error } = useConfiguracionAcceso()

  const verInclusion = useMenuPermission("PARAM_INCLUSION").puedeVer
  // Quien administra establecimientos (superadministrador) no tiene a quién pedirle uno: se le ofrece crearlo.
  const gestionaEstablecimientos = useMenuPermission("ESTABLECIMIENTO").puedeVer
  const pestanas = PESTANAS_CONFIGURACION.filter((p) => p.value !== "inclusion" || verInclusion)

  const [guardada, setPestanaEstado] = useState<PestanaConfiguracion>(pestanaConfiguracionGuardada)
  // Una pestaña guardada a la que ya no se tiene acceso vuelve al catálogo.
  const pestana = pestanas.some((p) => p.value === guardada) ? guardada : "catalogo"
  const setPestana = useCallback((siguiente: PestanaConfiguracion) => {
    setPestanaEstado(siguiente)
    guardarPestanaConfiguracion(siguiente)
  }, [])

  const tabs = (
    <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
      <Tabs className="min-w-0 max-w-full" value={pestana} onValueChange={(v) => setPestana(v as PestanaConfiguracion)}>
        {/* El borde inferior ya lo pone TableScreenTabs. Son 7 pestañas: si no caben, se desplazan en horizontal. */}
        <TabsList className="border-b-0 overflow-x-auto overflow-y-hidden" aria-label="Secciones de configuración">
          {pestanas.map((p) => (
            <TabsTrigger key={p.value} value={p.value}>
              {p.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      {/* Todo es del establecimiento (sin Sede ni Jornada): con varios, se elige. */}
      {ee.opciones.length > 1 && (
        <div className="w-full pb-2 sm:w-80">
          <ComboOpciones
            id="configuracion-establecimiento"
            label="Establecimiento"
            todos={false}
            value={ee.valor}
            options={ee.opciones}
            onChange={(v) => {
              ee.elegir(v)
              goToPage(0)
            }}
          />
        </div>
      )}
    </div>
  )

  if (error) {
    return (
      <>
        <EncabezadoConfiguracion tabs={tabs} />
        <TableScreenBody>
          <ErrorNoticeBanner error={error} />
        </TableScreenBody>
      </>
    )
  }

  if (sinEstablecimiento) {
    return (
      <>
        <EncabezadoConfiguracion tabs={tabs} />
        <TableScreenBody>
          <Alert variant="info" role="status">
            <InfoIcon />
            <AlertDescription>
              {gestionaEstablecimientos
                ? "Todavía no hay establecimientos educativos para configurar. Cree uno en Establecimiento educativo."
                : "No tiene establecimientos asignados para configurar. Solicite al administrador que le asigne uno."}
            </AlertDescription>
            {gestionaEstablecimientos && (
              <AlertAction>
                <Button size="sm" nativeButton={false} render={<Link to={paths.app.establishments.root.getHref()} />}>
                  Ir a Establecimiento educativo
                </Button>
              </AlertAction>
            )}
          </Alert>
        </TableScreenBody>
      </>
    )
  }

  const props = { tabs, establecimiento: ee.id, acceso }
  if (pestana === "catalogo") return <CatalogoTab {...props} cargandoEstablecimiento={cargando} />
  if (pestana === "proceso") return <ProcesoTab {...props} />
  if (pestana === "remisiones") return <RemisionesTab {...props} />
  if (pestana === "riesgo") return <RiesgoTab {...props} />
  if (pestana === "inclusion") return <InclusionTab tabs={tabs} establecimiento={ee.id} />
  if (pestana === "servicio-social") return <ServicioSocialTab {...props} />
  return <NivelesTab {...props} />
}

/** Configuración de Gestión Estudiantil (§13, G.10): parámetros y catálogos del establecimiento, en pestañas. */
export function ConfiguracionPage() {
  return (
    <NoticeProvider>
      <TableScreen>
        <TablePaginationProvider>
          <ConfiguracionContent />
        </TablePaginationProvider>
      </TableScreen>
    </NoticeProvider>
  )
}
