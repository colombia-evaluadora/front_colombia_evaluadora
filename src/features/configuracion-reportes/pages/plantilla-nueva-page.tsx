import { useState } from "react"

import { TableScreen } from "@/components/layout/table-screen"
import { NoticeProvider, queueNotice } from "@/components/notice/notice-context"
import { paths } from "@/config/paths"
import { useMenuPermission } from "@/features/navigation/api/use-menu-permission"
import { configuracionReportesPlantillaNuevaRoute } from "@/router"

import { usePlantillasOpcionesQuery } from "@/features/configuracion-reportes/api/query/use-plantillas-query"
import { ETIQUETA_ESTADO_PLANTILLA, type OpcionesPlantillas, type PlantillaDetalle } from "@/features/configuracion-reportes/api/types-plantillas"
import { CargaPlantilla } from "@/features/configuracion-reportes/components/carga-plantilla"
import { PlantillaContenido } from "@/features/configuracion-reportes/components/plantilla-contenido"
import { plantillaNueva, type PestanaPlantilla } from "@/features/configuracion-reportes/lib/plantilla-borrador"

/** Nuevo documento (R.2.CRE.2): nace en Borrador con los valores por defecto; al guardarlo se sigue configurando en su página. */
export function PlantillaNuevaPage() {
  return (
    <NoticeProvider>
      <TableScreen>
        <Pantalla />
      </TableScreen>
    </NoticeProvider>
  )
}

function Pantalla() {
  const navigate = configuracionReportesPlantillaNuevaRoute.useNavigate()
  const { pestana } = configuracionReportesPlantillaNuevaRoute.useSearch()
  const opciones = usePlantillasOpcionesQuery()
  const permiso = useMenuPermission("CONFIG_REPORTES_PLANTILLAS")
  const volver = () => void navigate({ to: paths.app.configuracionReportesPlantillas.getHref() })

  if (!opciones.data) return <CargaPlantilla ruta="Plantillas base" titulo="Nuevo documento" error={opciones.error} onVolver={volver} />
  return (
    <FormularioNuevo
      opciones={opciones.data}
      pestana={pestana}
      onPestana={(p) => navigate({ search: (prev) => ({ ...prev, pestana: p }), replace: true })}
      soloLectura={!permiso.puedeCrear}
      onVolver={volver}
      onGuardada={(d) => {
        queueNotice(`«${d.nombre}» se creó en estado ${ETIQUETA_ESTADO_PLANTILLA[d.estado]}.`, { variant: "success" })
        void navigate({
          to: paths.app.configuracionReportesPlantillaConfigurar.getHref(d.id ?? 0),
          search: { nombre: d.nombre, pestana },
          replace: true,
        })
      }}
    />
  )
}

function FormularioNuevo({
  opciones,
  ...props
}: {
  opciones: OpcionesPlantillas
  pestana: PestanaPlantilla | undefined
  onPestana: (pestana: PestanaPlantilla) => void
  soloLectura: boolean
  onVolver: () => void
  onGuardada: (guardada: PlantillaDetalle) => void
}) {
  // Una sola vez: si las opciones se vuelven a pedir, no deben reiniciar lo escrito.
  const [detalle] = useState(() => plantillaNueva(opciones))
  return <PlantillaContenido detalle={detalle} opciones={opciones} {...props} />
}
