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
import {
  FileUploadOutlinedIcon,
  InsertLinkOutlinedIcon,
  SpinnerIcon,
  RemoveCircleOutlineIcon,
  WarningCircleIcon,
  XIcon,
} from "@/components/ui/icons"

import { DialogEnlaceEvidencia, DialogSubirEvidencia } from "@/features/planeador/components/planilla/dialogs-agregar-evidencia"
import { EvidenciaArchivoFila } from "@/features/planeador/components/planilla/evidencia-archivo-fila"
import {
  OBSERVACION_EVIDENCIAS_MAX,
  OBSERVACION_EVIDENCIA_MAX_MB,
  OBSERVACION_EVIDENCIA_TIPOS_LABEL,
} from "@/features/planeador/lib/observacion"
import type { CeldaEvidencia } from "@/features/planeador/api/types/planilla"

interface TarjetaEvidenciasProps {
  estudianteNombre: string
  evidencias: CeldaEvidencia[]
  /** Enlace guardado; vacío = sin enlace. */
  enlace: string
  soloLectura: boolean
  agregando?: boolean
  quitandoPk?: number | null
  error: string | null
  onAgregar: (archivo: File) => void
  onQuitar: (evidencia: CeldaEvidencia) => void
  /** Vacío quita el enlace. */
  onEnlace: (url: string) => void
}

/** Regla 63: hasta 3 archivos o un enlace, no los dos. */
export function TarjetaEvidencias({
  estudianteNombre,
  evidencias,
  enlace,
  soloLectura,
  agregando,
  quitandoPk,
  error,
  onAgregar,
  onQuitar,
  onEnlace,
}: TarjetaEvidenciasProps) {
  const [dialogo, setDialogo] = useState<"archivo" | "enlace" | null>(null)
  const [porQuitar, setPorQuitar] = useState<CeldaEvidencia | null>(null)
  const tieneEnlace = enlace !== ""
  const tieneArchivos = evidencias.length > 0
  const limiteAlcanzado = evidencias.length >= OBSERVACION_EVIDENCIAS_MAX

  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm">Evidencia asociada</p>
      {evidencias.map((evidencia) => (
        <EvidenciaArchivoFila
          key={evidencia.pk}
          nombre={evidencia.nombre ?? "Evidencia"}
          archivoId={evidencia.fkTarchivo}
          quitando={quitandoPk === evidencia.pk}
          onQuitar={soloLectura ? undefined : () => setPorQuitar(evidencia)}
        />
      ))}
      {tieneEnlace && (
        <EvidenciaArchivoFila nombre={enlace} url={enlace} onQuitar={soloLectura ? undefined : () => onEnlace("")} />
      )}
      {!soloLectura && (
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            color="neutral"
            size="sm"
            disabled={agregando || tieneEnlace || limiteAlcanzado}
            onClick={() => setDialogo("archivo")}
          >
            {agregando ? (
              <SpinnerIcon className="animate-spin" data-icon="inline-start" />
            ) : (
              <FileUploadOutlinedIcon data-icon="inline-start" />
            )}
            Archivo
          </Button>
          <Button
            type="button"
            variant="outline"
            color="neutral"
            size="sm"
            disabled={tieneArchivos}
            onClick={() => setDialogo("enlace")}
          >
            <InsertLinkOutlinedIcon data-icon="inline-start" />
            {tieneEnlace ? "Cambiar enlace" : "Enlace"}
          </Button>
          <span className="text-muted-foreground text-xs">
            {evidencias.length} de {OBSERVACION_EVIDENCIAS_MAX} · {OBSERVACION_EVIDENCIA_TIPOS_LABEL} · máximo{" "}
            {OBSERVACION_EVIDENCIA_MAX_MB} MB
          </span>
        </div>
      )}
      {error && (
        <p role="alert" className="text-red flex items-start gap-1.5 text-xs">
          <WarningCircleIcon className="mt-0.5 size-3.5 shrink-0" />
          {error}
        </p>
      )}
      <DialogSubirEvidencia
        open={dialogo === "archivo"}
        onOpenChange={(open) => !open && setDialogo(null)}
        cantidadActual={evidencias.length}
        subiendo={agregando}
        onSubir={(archivo) => {
          setDialogo(null)
          onAgregar(archivo)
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
      <AlertDialog open={porQuitar != null} onOpenChange={(open) => !open && setPorQuitar(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Quitar esta evidencia?</AlertDialogTitle>
            <AlertDialogDescription>
              La evidencia se quita del registro de {estudianteNombre}. No se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel variant="outline" color="neutral">
              <XIcon data-icon="inline-start" />
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              color="primary"
              onClick={() => {
                if (porQuitar) onQuitar(porQuitar)
                setPorQuitar(null)
              }}
            >
              <RemoveCircleOutlineIcon data-icon="inline-start" />
              Quitar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
