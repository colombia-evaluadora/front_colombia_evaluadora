import { Button } from "@/components/ui/button"
import { ACTIONS_BUTTON_HOVER_CLASS } from "@/components/table-row-actions"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { EyeIcon, FileDownloadOutlinedIcon, LinkIcon, PaperclipIcon, SpinnerIcon, TrashIcon } from "@/components/ui/icons"

import { cn } from "@/lib/utils"
import { useArchivoViewUrl } from "@/features/files/api/query/use-archivo-view-url"

function AccionIcono({
  etiqueta,
  onClick,
  disabled,
  destructive,
  children,
}: {
  etiqueta: string
  onClick: () => void
  disabled?: boolean
  destructive?: boolean
  children: React.ReactNode
}) {
  return (
    <Tooltip>
      <TooltipTrigger render={<span className="inline-flex" />}>
        <Button
          type="button"
          variant="ghost"
          color={destructive ? "destructive" : "neutral"}
          size="icon-sm"
          aria-label={etiqueta}
          disabled={disabled}
          onClick={onClick}
        >
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{etiqueta}</TooltipContent>
    </Tooltip>
  )
}

interface EvidenciaArchivoFilaProps {
  nombre: string
  /** Archivo de file-service; sin él (enlace) «Ver» abre la URL y no hay descarga. */
  archivoId?: number
  url?: string
  quitando?: boolean
  onQuitar?: () => void
}

/** Una evidencia de la tarjeta formativa: nombre y las acciones ver, descargar y quitar. */
export function EvidenciaArchivoFila({ nombre, archivoId, url, quitando, onQuitar }: EvidenciaArchivoFilaProps) {
  const { data: vista, isPending } = useArchivoViewUrl(archivoId)
  const destino = url ?? vista

  function abrir() {
    if (destino) window.open(destino, "_blank", "noopener,noreferrer")
  }

  function descargar() {
    if (!destino) return
    const enlace = document.createElement("a")
    enlace.href = destino
    enlace.download = nombre
    enlace.rel = "noopener noreferrer"
    enlace.click()
  }

  const cargando = archivoId != null && isPending

  return (
    <div className="bg-muted/30 flex items-center gap-2 rounded-md border px-3 py-1">
      {url ? <LinkIcon className="text-muted-foreground size-4 shrink-0" /> : <PaperclipIcon className="text-muted-foreground size-4 shrink-0" />}
      <span className="min-w-0 flex-1 truncate text-sm font-medium" title={nombre}>
        {nombre}
      </span>
      <div className={cn("flex shrink-0 items-center", ACTIONS_BUTTON_HOVER_CLASS)}>
        <AccionIcono etiqueta={`Ver ${nombre}`} onClick={abrir} disabled={cargando}>
          <EyeIcon />
        </AccionIcono>
        {archivoId != null && (
          <AccionIcono etiqueta={`Descargar ${nombre}`} onClick={descargar} disabled={cargando}>
            <FileDownloadOutlinedIcon />
          </AccionIcono>
        )}
        {onQuitar && (
          <AccionIcono etiqueta={`Quitar ${nombre}`} onClick={onQuitar} disabled={quitando} destructive>
            {quitando ? <SpinnerIcon className="animate-spin" /> : <TrashIcon />}
          </AccionIcono>
        )}
      </div>
    </div>
  )
}
