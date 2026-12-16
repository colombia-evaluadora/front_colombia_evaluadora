import { useNavigate } from "@tanstack/react-router"

import { TableScreen } from "@/components/layout/table-screen"
import { NoticeProvider } from "@/components/notice/notice-context"
import { paths } from "@/config/paths"
import { useMenuPermission } from "@/features/navigation/api/use-menu-permission"
import { configuracionReportesAvisoConfigurarRoute } from "@/router"

import { useAvisoQuery } from "@/features/configuracion-reportes/api/query/use-avisos-query"
import { AvisoContenido } from "@/features/configuracion-reportes/components/aviso-contenido"
import { CargaPlantilla } from "@/features/configuracion-reportes/components/carga-plantilla"

/** Configurar un aviso por correo de la Evaluación del Desempeño (R.2.AVI.2 y 3). */
export function AvisoConfigurarPage() {
  return (
    <NoticeProvider>
      <TableScreen>
        <Pantalla />
      </TableScreen>
    </NoticeProvider>
  )
}

function Pantalla() {
  const navigate = useNavigate()
  const { id } = configuracionReportesAvisoConfigurarRoute.useParams()
  const { nombre } = configuracionReportesAvisoConfigurarRoute.useSearch()
  const { puedeEditar } = useMenuPermission("CONFIG_REPORTES_PLANTILLAS")
  const q = useAvisoQuery(Number(id))
  const volver = () => void navigate({ to: paths.app.configuracionReportesPlantillas.getHref(), search: { pestana: "AVISOS" } })

  if (!q.data) return <CargaPlantilla ruta="Plantillas base › Aviso por correo" titulo={nombre || "Configurar aviso"} error={q.error} onVolver={volver} />
  // Al guardar o restablecer cambia la fecha de modificación: el formulario se vuelve a armar con lo guardado.
  return <AvisoContenido key={`${q.data.id}|${q.data.ultimaModificacion}`} aviso={q.data} soloLectura={!puedeEditar} onVolver={volver} />
}
