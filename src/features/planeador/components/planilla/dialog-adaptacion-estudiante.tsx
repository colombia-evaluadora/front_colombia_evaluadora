import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import {
  AccessibilityIcon,
  ArrowSquareOutIcon,
  BookIcon,
  EyeIcon,
  FileDownloadOutlinedIcon,
  PaperclipIcon,
  XIcon,
} from "@/components/ui/icons"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { FichaDatos } from "@/components/ficha-datos"
import { ACTIONS_BUTTON_HOVER_CLASS } from "@/components/table-row-actions"
import { useNotify } from "@/components/notice/notice-context"
import { getErrorMessage } from "@/lib/api-client"
import { fetchArchivoViewUrl } from "@/lib/files"
import { formatDate } from "@/features/academic-management/commons/utils/fechas"
import { descargarAdjunto } from "@/features/comunicaciones/chat/lib/archivo-adjunto"

import type { AdaptacionArchivo, AdaptacionEstudiante } from "@/features/planeador/api/types/calificacion"
import { formatoPeso } from "@/features/planeador/lib/formato-resultados"

/** Ícono de adaptación activa junto al nombre: abre su adaptación (A.2.REG.7). */
export function BotonAdaptacion({ estudiante, actividad, onClick }: { estudiante: string; actividad: string; onClick: () => void }) {
  const etiqueta = `Adaptación de ${estudiante} — ${actividad}`
  return (
    <span className="inline-flex">
      <Tooltip>
        <TooltipTrigger
          render={<Button type="button" variant="ghost" color="neutral" size="icon-sm" aria-label={etiqueta} onClick={onClick} />}
        >
          <AccessibilityIcon className="text-primary" />
        </TooltipTrigger>
        <TooltipContent>Adaptación activa: ver adaptación</TooltipContent>
      </Tooltip>
    </span>
  )
}

interface DialogAdaptacionEstudianteProps {
  open: boolean
  estudiante: string
  actividad: string
  adaptaciones: AdaptacionEstudiante[]
  onCerrar: () => void
}

/** A.2.REG.7: adaptación del estudiante y su versión modificada del instrumento, en solo lectura. */
export function DialogAdaptacionEstudiante({ open, estudiante, actividad, adaptaciones, onCerrar }: DialogAdaptacionEstudianteProps) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onCerrar()}>
      <DialogContent className="sm:max-w-2xl" showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>
            Adaptación de {estudiante} — {actividad}
          </DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          {adaptaciones.length === 0 && <p className="text-muted-foreground text-sm">Sin adaptación registrada.</p>}
          {adaptaciones.map((a) => (
            <FichaDatos
              key={a.pkAdaptacion}
              datos={[
                { etiqueta: "Tipo de adaptación", valor: a.tipo ?? "—", ancho: true },
                { etiqueta: "Descripción", valor: a.descripcion ?? "—", ancho: true },
                {
                  etiqueta: "Ajustes del PIAR que aplica",
                  valor: a.ajustesPiar.length ? a.ajustesPiar.map((x) => x.ajuste).join(" · ") : "—",
                  ancho: true,
                },
                ...(a.usaVersionModificada
                  ? [{ etiqueta: "Versión modificada del instrumento", valor: <VersionModificada adaptacion={a} />, ancho: true }]
                  : []),
              ]}
            />
          ))}
        </div>
        <DialogFooter>
          <Button variant="outline" color="neutral" onClick={onCerrar}>
            <XIcon data-icon="inline-start" />
            Cerrar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function VersionModificada({ adaptacion }: { adaptacion: AdaptacionEstudiante }) {
  const { archivos, url, nombrePlantilla } = adaptacion
  if (archivos.length === 0 && !url && !nombrePlantilla) return <span>—</span>
  return (
    <div className="flex flex-col gap-2">
      {archivos.map((archivo) => (
        <FilaArchivo key={archivo.pkTarchivo} archivo={archivo} />
      ))}
      {url && (
        <div className="flex items-center gap-1.5">
          <PaperclipIcon className="text-muted-foreground size-4 shrink-0" />
          <span className="min-w-0 truncate [overflow-wrap:anywhere]" title={url}>
            {url}
          </span>
          <BotonIcono etiqueta="Abrir enlace en una pestaña nueva" onClick={() => window.open(url, "_blank", "noopener,noreferrer")}>
            <ArrowSquareOutIcon />
          </BotonIcono>
        </div>
      )}
      {nombrePlantilla && (
        <div className="flex items-center gap-1.5">
          <BookIcon className="text-muted-foreground size-4 shrink-0" />
          <span>{nombrePlantilla}</span>
          <span className="text-muted-foreground text-xs">· De su Biblioteca</span>
        </div>
      )}
    </div>
  )
}

function FilaArchivo({ archivo }: { archivo: AdaptacionArchivo }) {
  const { notify } = useNotify()
  const nombre = archivo.nombre ?? "Archivo"

  async function ver() {
    try {
      const { url } = await fetchArchivoViewUrl(archivo.pkTarchivo)
      window.open(url, "_blank", "noopener,noreferrer")
    } catch (error) {
      notify(getErrorMessage(error), { variant: "error" })
    }
  }

  async function descargar() {
    try {
      await descargarAdjunto(archivo.pkTarchivo, nombre)
    } catch (error) {
      notify(getErrorMessage(error), { variant: "error" })
    }
  }

  return (
    <div className="flex flex-col gap-0.5">
      <div className="flex items-center gap-1.5">
        <PaperclipIcon className="text-muted-foreground size-4 shrink-0" />
        <span className="min-w-0 [overflow-wrap:anywhere]">
          {nombre}
          {archivo.peso != null ? ` · ${formatoPeso(archivo.peso)}` : ""}
        </span>
        <BotonIcono etiqueta={`Ver ${nombre}`} onClick={ver}>
          <EyeIcon />
        </BotonIcono>
        <BotonIcono etiqueta={`Descargar ${nombre}`} onClick={descargar}>
          <FileDownloadOutlinedIcon />
        </BotonIcono>
      </div>
      {archivo.fechaCarga && (
        <span className="text-muted-foreground text-xs">cargado el {formatDate(archivo.fechaCarga)}</span>
      )}
    </div>
  )
}

function BotonIcono({ etiqueta, onClick, children }: { etiqueta: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <span className={ACTIONS_BUTTON_HOVER_CLASS}>
      <Tooltip>
        <TooltipTrigger
          render={<Button type="button" variant="ghost" color="neutral" size="icon-sm" aria-label={etiqueta} onClick={onClick} />}
        >
          {children}
        </TooltipTrigger>
        <TooltipContent>{etiqueta}</TooltipContent>
      </Tooltip>
    </span>
  )
}
