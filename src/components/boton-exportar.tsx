import { Button } from "@/components/ui/button"
import { DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { FileDownloadOutlinedIcon, SpinnerIcon } from "@/components/ui/icons"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

/**
 * «Exportar» de todo el proyecto: solo el ícono (40 px, outline neutral) con su tooltip, como `ExportDialog`.
 * Con `menu` es el disparador de un `DropdownMenu` (Excel / PDF); si no, un botón con `onClick`.
 */
export function BotonExportar({
  onClick,
  disabled,
  cargando,
  menu,
  etiqueta = "Exportar",
}: {
  onClick?: () => void
  disabled?: boolean
  cargando?: boolean
  menu?: boolean
  etiqueta?: string
}) {
  const boton = (
    <Button
      type="button"
      variant="outline"
      color="neutral"
      size="icon-sm"
      aria-label={etiqueta}
      disabled={disabled || cargando}
      onClick={menu ? undefined : onClick}
    />
  )
  return (
    <Tooltip>
      <TooltipTrigger render={menu ? <DropdownMenuTrigger render={boton} /> : boton}>
        {cargando ? <SpinnerIcon className="animate-spin" /> : <FileDownloadOutlinedIcon />}
      </TooltipTrigger>
      <TooltipContent>{etiqueta}</TooltipContent>
    </Tooltip>
  )
}
