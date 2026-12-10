import { Button } from "@/components/ui/button"
import { ControlPointIcon, FileUploadOutlinedIcon, GearIcon } from "@/components/ui/icons"
import { Link } from "@tanstack/react-router"
import { paths } from "@/config/paths"
import { OnlineOnlyAction } from "@/components/offline/online-only-action"
import { AccionBarra } from "@/components/layout/acciones-secundarias"

import { MatriculaDataTable } from "@/features/coverage/matricula/components/table/table-matricula"
import { useMenuPermission } from "@/features/navigation/api/use-menu-permission"
import { useMatriculaCapacidades } from "@/features/coverage/matricula/api/query/use-matricula-capacidades"
import { useRolImportacion } from "@/features/coverage/matricula/hooks/use-rol-importacion"

export function MatriculaPage() {
  const { puedeCrear, puedeEditar } = useMenuPermission("MATRICULA")
  // El alta es de quien opera la matrícula: el super-admin y los territoriales solo ven (V186).
  const { operar, cambiarGrado } = useMatriculaCapacidades()
  const { puedeImportar } = useRolImportacion()

  // Todas las acciones en la línea del buscador (CLAUDE.md §13), no en el título: la configuración de
  // parámetros requeridos (secundaria) antes de Exportar… y Agregar estudiante (primaria) al final.
  return (
    <MatriculaDataTable
      title="Matrícula"
      accionesSecundarias={
        <>
        {puedeImportar && (
          <AccionBarra
            icono={<FileUploadOutlinedIcon />}
            texto="Importaciones"
            to={paths.app.coberturaMatriculaImportaciones.getHref()}
            soloEnLinea
          />
        )}
        {/* La configuración es del Administrador y el Gestor del establecimiento: el territorial no la ve (C.1.LIS.1a). */}
        {puedeEditar && cambiarGrado ? (
          <AccionBarra
            icono={<GearIcon />}
            texto="Configuración de parámetros requeridos"
            soloIcono
            to={paths.app.coberturaMatriculaConfiguracion.getHref()}
            soloEnLinea
          />
        ) : null}
        </>
      }
      action={
        puedeCrear && operar ? (
          <OnlineOnlyAction>
            <Button
              render={<Link to={paths.app.coberturaMatriculaAgregar.getHref()} />}
              variant="fill"
              color="primary"
              size="sm"
              nativeButton={false}
            >
              <ControlPointIcon data-icon="inline-start" />
              Agregar estudiante
            </Button>
          </OnlineOnlyAction>
        ) : undefined
      }
    />
  )
}
