import { TableScreenTabs, TableScreenTitle } from "@/components/layout/table-screen"
import { Button } from "@/components/ui/button"
import { ControlPointIcon, SpinnerIcon } from "@/components/ui/icons"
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
import { useAccesoPestana } from "@/features/establishment/institution/hooks/use-acceso-pestana"
import { useConsultaCreacion } from "@/features/establishment/institution/hooks/use-consulta-creacion"
import { MensajeBloqueoCreacion } from "@/features/establishment/institution/components/mensaje-bloqueo-creacion"
import { TITULO_BLOQUEO } from "@/features/establishment/institution/utils/bloqueo-creacion"
import { DialogAvisoBloqueo } from "@/features/academic-management/reports/components/dialogs/dialog-aviso-bloqueo"
import { useMenuPermission } from "@/features/navigation/api/use-menu-permission"
import { SelectorLicenciaMock } from "@/features/administration/licencia/components/selector-licencia-mock"

/**
 * Vista Establecimientos con sus pestañas (informe, 2, 2.3, 2.4 y 2.5). Orientaciones, Vínculos de participación
 * y Herramientas externas se ven según el menú de permisos de cada una (Configuración de roles y menús): de base,
 * el Administrador y el Gestor administrativo del establecimiento, y el Superadministrador en consulta.
 */
export function EstablishmentsPage() {
  const search = establishmentsRoute.useSearch()
  const navigate = establishmentsRoute.useNavigate()
  const orientaciones = useAccesoPestana("orientaciones")
  const vinculos = useAccesoPestana("vinculos")
  const herramientas = useAccesoPestana("herramientas")
  const visible = { orientaciones: orientaciones.visible, vinculos: vinculos.visible, herramientas: herramientas.visible }
  // Crear es del Superadministrador o del nivel territorial con Guardar (Regla 1).
  const { puedeCrear } = useMenuPermission("ESTABLECIMIENTO", { onlineOnlyWrites: true })
  const { data: puedeGestionarCreacion } = usePuedeGestionarEstablecimientosQuery("crear")
  const consulta = useConsultaCreacion()

  // Una pestaña sin permiso en la URL vuelve a la lista.
  const tab: PestanaEstablecimientos | undefined = search.tab && visible[search.tab] ? search.tab : undefined
  // El Superadministrador ve el número del establecimiento que eligió.
  const eligio = !orientaciones.esSuperAdmin || search.ee != null
  const { data: pendientes = 0 } = useOrientacionesPendientesQuery(
    orientaciones.esSuperAdmin ? search.ee : undefined,
    orientaciones.visible && eligio,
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

  // Con solo la pestaña Establecimientos (p. ej. Supervisor territorial) no se dibuja la barra.
  const hayPestanas = visible.orientaciones || visible.vinculos || visible.herramientas

  const encabezado = (
    <>
      <TableScreenTitle>Establecimientos</TableScreenTitle>
      {hayPestanas ? (
      <TableScreenTabs>
        <Tabs
          value={tab ?? "establecimientos"}
          onValueChange={(value) => cambiarPestana(String(value))}
        >
          <TabsList className="border-b-0">
            <TabsTrigger value="establecimientos">Establecimientos</TabsTrigger>
            {orientaciones.visible ? (
              <TabsTrigger value="orientaciones">
                {pendientes > 0 ? `Orientaciones (${pendientes})` : "Orientaciones"}
              </TabsTrigger>
            ) : null}
            {vinculos.visible ? (
              <TabsTrigger value="vinculos">Vínculos de participación</TabsTrigger>
            ) : null}
            {herramientas.visible ? (
              <TabsTrigger value="herramientas">Herramientas externas</TabsTrigger>
            ) : null}
          </TabsList>
        </Tabs>
      </TableScreenTabs>
      ) : null}
    </>
  )

  if (tab === "orientaciones") return <OrientacionesTab encabezado={encabezado} acceso={orientaciones} />
  if (tab === "vinculos") return <VinculosTab encabezado={encabezado} acceso={vinculos} />
  if (tab === "herramientas") return <HerramientasTab encabezado={encabezado} acceso={herramientas} />

  return (
    <div className="flex flex-1 flex-col gap-4">
      <SelectorLicenciaMock />
      <EstablishmentsDataTable
        encabezado={encabezado}
        action={
          puedeCrear && puedeGestionarCreacion ? (
            <Button
              type="button"
              variant="fill"
              color="primary"
              size="sm"
              disabled={consulta.consultando}
              onClick={() => void consulta.consultar(() => navigate({ to: paths.app.establishments.add.getHref() }))}
            >
              {consulta.consultando ? (
                <SpinnerIcon data-icon="inline-start" className="animate-spin" />
              ) : (
                <ControlPointIcon data-icon="inline-start" />
              )}
              Nuevo establecimiento
            </Button>
          ) : undefined
        }
      />
      <DialogAvisoBloqueo
        open={consulta.bloqueo != null}
        onOpenChange={(open) => !open && consulta.cerrar()}
        titulo={TITULO_BLOQUEO.crear}
      >
        <MensajeBloqueoCreacion bloqueo={consulta.bloqueo} />
      </DialogAvisoBloqueo>
    </div>
  )
}
