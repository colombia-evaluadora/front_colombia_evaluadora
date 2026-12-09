import { useState } from "react"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import {
  FileTextIcon,
  FileUploadOutlinedIcon,
  ImageIcon,
  InsertLinkOutlinedIcon,
  SpinnerIcon,
  WarningCircleIcon,
  XIcon,
} from "@/components/ui/icons"

import { ArchivoImage } from "@/features/files/components/archivo-image"
import { useArchivoViewUrl } from "@/features/files/api/query/use-archivo-view-url"
import {
  DialogEnlaceEvidencia,
  DialogSubirEvidencia,
  EnlaceImagen,
} from "@/features/planeador/components/planilla/dialogs-agregar-evidencia"
import { EvidenciaFavoritoButton } from "@/features/planeador/components/planilla/evidencia-favorito-button"
import {
  OBSERVACION_EVIDENCIAS_MAX,
  OBSERVACION_EVIDENCIA_MAX_MB,
  OBSERVACION_EVIDENCIA_TIPOS_LABEL,
  esEvidenciaImagen,
  extensionEvidencia,
} from "@/features/planeador/lib/observacion"
import type { CeldaEvidencia } from "@/features/planeador/api/types/planilla"

/** Evidencia que no es imagen (PDF, DOC…): tarjeta con ícono que la abre en otra pestaña. */
function EvidenciaDocumento({ evidencia }: { evidencia: CeldaEvidencia }) {
  const { data: url, isPending } = useArchivoViewUrl(evidencia.fkTarchivo)
  const nombre = evidencia.nombre ?? "Documento"

  return (
    <button
      type="button"
      title={nombre}
      aria-label={`Abrir ${nombre}`}
      disabled={!url || isPending}
      onClick={() => url && window.open(url, "_blank", "noopener,noreferrer")}
      className="flex size-20 flex-col items-center justify-center gap-1 rounded-md border bg-muted/40 px-1 text-xs text-muted-foreground hover:bg-muted disabled:opacity-60"
    >
      <FileTextIcon className="size-6" />
      <span className="font-semibold">{extensionEvidencia(evidencia.nombre)}</span>
      <span className="w-full truncate text-[10px]">{nombre}</span>
    </button>
  )
}

interface ObservacionEvidenciasSeccionProps {
  estudianteId: number | undefined
  estudianteNombre: string
  evidencias: CeldaEvidencia[]
  sinAsistencia: boolean
  actividadSinComenzar?: boolean
  /** Enlace ya limpio; vacío = sin enlace. */
  enlace: string
  enlaceInvalido: boolean
  /** El enlace cambió y se guarda con «Guardar». */
  enlaceSinGuardar: boolean
  onEnlace: (enlace: string) => void
  onAgregarEvidencia?: (archivo: File) => void
  agregandoEvidencia?: boolean
  onQuitarEvidencia?: (evidencia: CeldaEvidencia) => void
  quitandoEvidenciaPk?: number | null
  error: string | null
}

/** Regla 61: hasta 3 archivos o un enlace, no los dos. */
export function ObservacionEvidenciasSeccion({
  estudianteId,
  estudianteNombre,
  evidencias,
  sinAsistencia,
  actividadSinComenzar,
  enlace,
  enlaceInvalido,
  enlaceSinGuardar,
  onEnlace,
  onAgregarEvidencia,
  agregandoEvidencia,
  onQuitarEvidencia,
  quitandoEvidenciaPk,
  error,
}: ObservacionEvidenciasSeccionProps) {
  const [evidenciaAmpliada, setEvidenciaAmpliada] = useState<CeldaEvidencia | null>(null)
  const [evidenciaAEliminar, setEvidenciaAEliminar] = useState<CeldaEvidencia | null>(null)
  const [dialogo, setDialogo] = useState<"archivo" | "enlace" | null>(null)
  const tieneEnlace = enlace !== ""
  const tieneArchivos = evidencias.length > 0
  const limiteEvidenciasAlcanzado = evidencias.length >= OBSERVACION_EVIDENCIAS_MAX

  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-xs font-semibold uppercase">Evidencias</p>
      <div className="flex flex-wrap items-start gap-2">
        {evidencias.map((evidencia) => (
          <div key={evidencia.pk} className="group relative">
            {esEvidenciaImagen(evidencia.nombre) ? (
              <button
                type="button"
                className="block cursor-zoom-in rounded-md"
                aria-label="Ver evidencia en grande"
                onClick={() => setEvidenciaAmpliada(evidencia)}
              >
                <ArchivoImage
                  archivoId={evidencia.fkTarchivo}
                  alt={evidencia.nombre ?? `Evidencia de ${estudianteNombre}`}
                  className="size-20"
                />
              </button>
            ) : (
              <EvidenciaDocumento evidencia={evidencia} />
            )}
            {estudianteId != null && esEvidenciaImagen(evidencia.nombre) && (
              <EvidenciaFavoritoButton pkTactividadEstudiante={estudianteId} pkTactividadSoporte={evidencia.pk} />
            )}
            {onQuitarEvidencia && (
              <Button
                type="button"
                variant="fill"
                color="destructive"
                size="icon-xs"
                className="absolute -top-1.5 -right-1.5 rounded-full opacity-0 transition-opacity group-hover:opacity-100"
                aria-label="Quitar esta evidencia"
                disabled={quitandoEvidenciaPk === evidencia.pk}
                onClick={() => setEvidenciaAEliminar(evidencia)}
              >
                {quitandoEvidenciaPk === evidencia.pk ? <SpinnerIcon className="animate-spin" /> : <XIcon />}
              </Button>
            )}
          </div>
        ))}
        {tieneEnlace && !enlaceInvalido && (
          <div className="group relative">
            <EnlaceImagen key={enlace} url={enlace} className="size-20 object-cover" />
            <Button
              type="button"
              variant="fill"
              color="destructive"
              size="icon-xs"
              className="absolute -top-1.5 -right-1.5 rounded-full opacity-0 transition-opacity group-hover:opacity-100"
              aria-label="Quitar el enlace"
              onClick={() => onEnlace("")}
            >
              <XIcon />
            </Button>
          </div>
        )}
        <Tooltip>
          {/* El trigger va en un `span`: un <button disabled> nativo no dispara el hover del Tooltip. */}
          <TooltipTrigger render={<span className="inline-flex" />}>
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    type="button"
                    variant="outline"
                    color="neutral"
                    size="icon"
                    className="size-20 flex-col gap-1 text-xs"
                    disabled={sinAsistencia || agregandoEvidencia || limiteEvidenciasAlcanzado}
                  />
                }
              >
                {agregandoEvidencia ? <SpinnerIcon className="size-5 animate-spin" /> : <ImageIcon className="size-5" />}
                Agregar
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="min-w-48">
                <DropdownMenuItem
                  disabled={!onAgregarEvidencia || tieneEnlace || limiteEvidenciasAlcanzado}
                  onClick={() => setDialogo("archivo")}
                >
                  <FileUploadOutlinedIcon />
                  Archivo
                </DropdownMenuItem>
                <DropdownMenuItem disabled={tieneArchivos} onClick={() => setDialogo("enlace")}>
                  <InsertLinkOutlinedIcon />
                  {tieneEnlace ? "Cambiar enlace" : "Enlace"}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </TooltipTrigger>
          <TooltipContent>
            {sinAsistencia
              ? actividadSinComenzar
                ? "La actividad todavía no comienza: no se puede adjuntar evidencia todavía."
                : "Sin asistencia registrada todavía no se puede adjuntar evidencia."
              : tieneArchivos
                ? "Archivos adjuntos: quítalos para usar un enlace."
                : tieneEnlace
                  ? "Hay un enlace: quítalo para adjuntar archivos."
                  : limiteEvidenciasAlcanzado
                    ? `Máximo ${OBSERVACION_EVIDENCIAS_MAX} evidencias por estudiante.`
                    : "Subir un archivo o pegar el enlace de una imagen."}
          </TooltipContent>
        </Tooltip>
      </div>
      <p className="text-xs text-muted-foreground">
        {OBSERVACION_EVIDENCIA_TIPOS_LABEL} · máximo {OBSERVACION_EVIDENCIA_MAX_MB} MB · hasta{" "}
        {OBSERVACION_EVIDENCIAS_MAX} archivos o 1 enlace
      </p>
      {tieneEnlace && enlaceSinGuardar && (
        <p className="text-xs text-muted-foreground">El enlace se guarda al pulsar Guardar.</p>
      )}
      <DialogSubirEvidencia
        open={dialogo === "archivo"}
        onOpenChange={(open) => !open && setDialogo(null)}
        cantidadActual={evidencias.length}
        subiendo={agregandoEvidencia}
        onSubir={(archivo) => {
          setDialogo(null)
          onAgregarEvidencia?.(archivo)
        }}
      />
      <DialogEnlaceEvidencia
        open={dialogo === "enlace"}
        onOpenChange={(open) => !open && setDialogo(null)}
        inicial={enlace}
        onConfirmar={(url) => {
          onEnlace(url)
          setDialogo(null)
        }}
      />
      {error && (
        <p role="alert" className="flex items-start gap-1.5 text-xs text-red">
          <WarningCircleIcon className="mt-0.5 size-3.5 shrink-0" />
          {error}
        </p>
      )}

      <Dialog open={evidenciaAmpliada != null} onOpenChange={(open) => !open && setEvidenciaAmpliada(null)}>
        <DialogContent className="max-w-2xl p-2 sm:max-w-2xl">
          <DialogTitle className="sr-only">{evidenciaAmpliada?.nombre ?? "Evidencia ampliada"}</DialogTitle>
          {evidenciaAmpliada && (
            <ArchivoImage
              archivoId={evidenciaAmpliada.fkTarchivo}
              alt={evidenciaAmpliada.nombre ?? "Evidencia"}
              className="max-h-[80vh] w-full"
            />
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={evidenciaAEliminar != null} onOpenChange={(open) => !open && setEvidenciaAEliminar(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Quitar esta evidencia?</AlertDialogTitle>
            <AlertDialogDescription>
              La evidencia se quita de la observación de este estudiante. No se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel variant="outline" color="neutral">
              <XIcon data-icon="inline-start" />
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              color="destructive"
              onClick={() => {
                if (evidenciaAEliminar) onQuitarEvidencia?.(evidenciaAEliminar)
                setEvidenciaAEliminar(null)
              }}
            >
              <XIcon data-icon="inline-start" />
              Quitar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
