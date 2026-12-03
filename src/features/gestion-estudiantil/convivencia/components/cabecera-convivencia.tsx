import { Link } from "@tanstack/react-router"

import { Button } from "@/components/ui/button"
import { CalendarPlusIcon, ControlPointIcon, FileDownloadOutlinedIcon, GearIcon, UsersThreeIcon } from "@/components/ui/icons"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { TableScreenTitle } from "@/components/layout/table-screen"
import { paths } from "@/config/paths"

import type { ConvivenciaAccess } from "@/features/gestion-estudiantil/convivencia/api/use-convivencia-access"
import { useComiteNavegacion } from "@/features/gestion-estudiantil/convivencia/hooks/use-comite-navegacion"

export type PestanaConvivencia = "casos" | "comite" | "procesos" | "tiempo"

/** Acciones de la pestaña «En el tiempo» (G.2.TIE.1): Parámetros solo si la versión los ve; Exportar según el acceso. */
export interface AccionesTiempo {
  puedeVerParametros: boolean
  puedeExportar: boolean
  exportando: boolean
  onParametros: () => void
  onExportar: () => void
}

interface Props {
  /** Acciones de «En el tiempo»; sin ellas (aún cargando) los botones quedan deshabilitados. */
  tiempo?: AccionesTiempo
  /** El usuario tiene el menú CONVIVENCIA_TIEMPO. */
  puedeVerTiempo?: boolean
  pestana: PestanaConvivencia
  onPestana: (p: PestanaConvivencia) => void
  access: ConvivenciaAccess
  /** Período del Comité al que apuntan «Integrantes» y «Registrar sesión» (el elegido o el abierto). */
  periodo?: number
  onExportarSiuce: () => void
  /** Abre «Convocar sesión» (G.2.COM.SES.6). */
  onConvocar?: () => void
  /** El período que se ve ya tiene Comité: sin él no hay a quién convocar. */
  puedeConvocar?: boolean
}

/** Botón de cabecera que navega: siempre visible y deshabilitado si el usuario no tiene el permiso. */
function BotonConEnlace({ habilitado, to, children }: { habilitado: boolean; to: string; children: React.ReactNode }) {
  return habilitado ? (
    <Button size="sm" render={<Link to={to} />} nativeButton={false}>
      {children}
    </Button>
  ) : (
    <Button size="sm" disabled>
      {children}
    </Button>
  )
}

/** Título, acciones y pestañas de Convivencia: las acciones cambian con la pestaña. */
export function CabeceraConvivencia({
  pestana,
  onPestana,
  access,
  periodo,
  onExportarSiuce,
  onConvocar,
  puedeConvocar = false,
  tiempo,
  puedeVerTiempo = false,
}: Props) {
  const nav = useComiteNavegacion()
  return (
    <>
      <TableScreenTitle
        action={
          <div className="flex flex-wrap items-center gap-2">
            {pestana === "comite" ? (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  color="neutral"
                  disabled={!access.puedeGestionarComite}
                  onClick={() => nav.aIntegrantes(periodo)}
                >
                  <UsersThreeIcon data-icon="inline-start" />
                  Integrantes
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  color="neutral"
                  disabled={!access.puedeGestionarComite}
                  onClick={() => nav.aSesionNueva(periodo)}
                >
                  <ControlPointIcon data-icon="inline-start" />
                  Registrar sesión
                </Button>
                <Button size="sm" disabled={!access.puedeGestionarComite || !puedeConvocar} onClick={onConvocar}>
                  <CalendarPlusIcon data-icon="inline-start" />
                  Convocar sesión
                </Button>
              </>
            ) : pestana === "tiempo" ? (
              <>
                {tiempo?.puedeVerParametros && (
                  <Button size="sm" variant="outline" color="neutral" onClick={tiempo.onParametros}>
                    <GearIcon data-icon="inline-start" />
                    Parámetros
                  </Button>
                )}
                <Button size="sm" disabled={!tiempo?.puedeExportar || tiempo.exportando} onClick={tiempo?.onExportar}>
                  <FileDownloadOutlinedIcon data-icon="inline-start" />
                  Exportar
                </Button>
              </>
            ) : pestana === "procesos" ? (
              <BotonConEnlace habilitado={access.puedeAbrirProceso} to={paths.app.convivenciaProcesoNuevo.getHref()}>
                <ControlPointIcon data-icon="inline-start" />
                Abrir proceso
              </BotonConEnlace>
            ) : (
              <>
                <Button size="sm" variant="outline" color="neutral" disabled={!access.puedeExportarSiuce} onClick={onExportarSiuce}>
                  <FileDownloadOutlinedIcon data-icon="inline-start" />
                  Exportar para el SIUCE
                </Button>
                <BotonConEnlace habilitado={access.puedeCrear} to={paths.app.convivenciaNuevo.getHref()}>
                  <ControlPointIcon data-icon="inline-start" />
                  Nuevo caso
                </BotonConEnlace>
              </>
            )}
          </div>
        }
      >
        Convivencia
      </TableScreenTitle>
      <Tabs value={pestana} onValueChange={(v) => onPestana(v as PestanaConvivencia)} className="px-(--screen-spacing)">
        <TabsList>
          <TabsTrigger value="casos">
            Casos
          </TabsTrigger>
          <TabsTrigger value="comite" disabled={!access.puedeVerComite}>
            Comité
          </TabsTrigger>
          <TabsTrigger value="procesos">
            Procesos disciplinarios
          </TabsTrigger>
          <TabsTrigger value="tiempo" disabled={!puedeVerTiempo}>
            En el tiempo
          </TabsTrigger>
        </TabsList>
      </Tabs>
    </>
  )
}
