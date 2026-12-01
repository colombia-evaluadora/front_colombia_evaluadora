import type { ReactNode } from "react"

import { TableScreenHeader, TableScreenTabs, TableScreenTitle } from "@/components/layout/table-screen"
import { NoticeOutlet } from "@/components/notice/notice-context"
import { Button } from "@/components/ui/button"
import { FloppyDiskIcon, XIcon } from "@/components/ui/icons"

import { IconoCarga } from "@/features/gestion-estudiantil/commons/components/icono-carga"

interface Props {
  /** Sin pestañas (pantalla propia, p. ej. predeterminados territoriales) ni barra bajo el título. */
  tabs?: ReactNode
  titulo?: string
  /** Contenido extra bajo las pestañas (barra de búsqueda del catálogo). */
  children?: ReactNode
  action?: ReactNode
}

/** Encabezado común de Configuración: título, acción a la derecha y las pestañas. */
export function EncabezadoConfiguracion({ tabs, titulo = "Configuración", children, action }: Props) {
  return (
    <TableScreenHeader>
      <TableScreenTitle action={action}>{titulo}</TableScreenTitle>
      {tabs && <TableScreenTabs>{tabs}</TableScreenTabs>}
      {/* El aviso de la pantalla lo pinta `TableScreenToolbar` (Catálogo de anotaciones). Las pestañas sin barra
          (Proceso disciplinario y los formularios) no tenían dónde mostrarlo: «Sanción eliminada.», «Plazos del
          proceso guardados.»… se enviaban y no se veían. */}
      {children ?? <NoticeOutlet className="mx-(--screen-spacing) mt-4" />}
    </TableScreenHeader>
  )
}

interface AccionesFormProps {
  guardando: boolean
  /** Sin permiso de edición: los botones se ven pero quedan deshabilitados. */
  deshabilitado: boolean
  /** Los valores difieren de los cargados: sin cambios, Guardar va deshabilitado y Cancelar no aparece. */
  cambios: boolean
  onCancelar: () => void
  onGuardar: () => void
}

/** Cancelar · Guardar de las pestañas de formulario (G.10.PLA.1, G.10.RIE.1, G.10.SOC.1). */
export function AccionesFormulario({ guardando, deshabilitado, cambios, onCancelar, onGuardar }: AccionesFormProps) {
  return (
    <div className="flex shrink-0 items-center gap-2">
      {cambios && (
        <Button size="sm" type="button" variant="outline" color="neutral" disabled={guardando || deshabilitado} onClick={onCancelar}>
          <XIcon data-icon="inline-start" />
          Cancelar
        </Button>
      )}
      <Button size="sm" type="button" disabled={guardando || deshabilitado || !cambios} onClick={onGuardar}>
        <IconoCarga cargando={guardando}>
          <FloppyDiskIcon data-icon="inline-start" />
        </IconoCarga>
        Guardar
      </Button>
    </div>
  )
}
