import { TableScreen } from "@/components/layout/table-screen"
import { NoticeProvider } from "@/components/notice/notice-context"
import { paths } from "@/config/paths"
import { useMenuPermission } from "@/features/navigation/api/use-menu-permission"
import { configuracionReportesPlantillaConfigurarRoute } from "@/router"

import { usePlantillaQuery, usePlantillasOpcionesQuery } from "@/features/configuracion-reportes/api/query/use-plantillas-query"
import { CargaPlantilla } from "@/features/configuracion-reportes/components/carga-plantilla"
import { PlantillaContenido } from "@/features/configuracion-reportes/components/plantilla-contenido"

/** Configurar un documento de la plantilla base (R.2.DOC.3 a 6, CRE.3 y 4), del sistema o creado. */
export function PlantillaConfigurarPage() {
  return (
    <NoticeProvider>
      <TableScreen>
        <Pantalla />
      </TableScreen>
    </NoticeProvider>
  )
}

function Pantalla() {
  const navigate = configuracionReportesPlantillaConfigurarRoute.useNavigate()
  const { id } = configuracionReportesPlantillaConfigurarRoute.useParams()
  const { nombre, pestana } = configuracionReportesPlantillaConfigurarRoute.useSearch()
  const { puedeEditar } = useMenuPermission("CONFIG_REPORTES_PLANTILLAS")
  const q = usePlantillaQuery(Number(id))
  const opciones = usePlantillasOpcionesQuery()
  const volver = () => void navigate({ to: paths.app.configuracionReportesPlantillas.getHref() })

  if (!q.data || !opciones.data) {
    return <CargaPlantilla ruta="Plantillas base" titulo={nombre || "Configurar documento"} error={q.error ?? opciones.error} onVolver={volver} />
  }
  return (
    <PlantillaContenido
      // Al guardar cambia la fecha de modificación: el formulario se vuelve a armar con lo guardado.
      key={`${q.data.id}|${q.data.ultimaModificacion}`}
      detalle={q.data}
      opciones={opciones.data}
      pestana={pestana}
      onPestana={(p) => navigate({ search: (prev) => ({ ...prev, pestana: p }), replace: true })}
      soloLectura={!puedeEditar}
      onVolver={volver}
    />
  )
}
