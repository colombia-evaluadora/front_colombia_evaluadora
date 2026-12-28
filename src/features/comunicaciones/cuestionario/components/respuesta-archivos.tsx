import { useState } from "react"

import { Button } from "@/components/ui/button"
import { PaperclipIcon, SpinnerIcon, XIcon } from "@/components/ui/icons"
import { getErrorMessage } from "@/lib/api-client"
import { useSubirArchivoRespuesta } from "@/features/comunicaciones/cuestionario/api/mutations/use-acciones-intento"
import type { ArchivoRespuesta } from "@/features/comunicaciones/cuestionario/api/types"
import { errorDeArchivo, MAX_ARCHIVOS } from "@/features/comunicaciones/cuestionario/lib/intento"

/** Adjuntos de una pregunta tipo Archivo: hasta 3 de 10 MB; cuentan como entregados al terminar la carga. */
export function RespuestaArchivos({
  pkIntento,
  pkPregunta,
  archivos,
  soloLectura,
  onCambiar,
}: {
  pkIntento: number
  pkPregunta: number
  archivos: ArchivoRespuesta[]
  soloLectura: boolean
  onCambiar: (archivos: ArchivoRespuesta[]) => void
}) {
  const subir = useSubirArchivoRespuesta(pkIntento, pkPregunta)
  const [error, setError] = useState<string | null>(null)

  async function adjuntar(file: File) {
    const invalido = errorDeArchivo(file, archivos.length)
    setError(invalido)
    if (invalido) return
    try {
      const pkTarchivo = await subir.mutateAsync(file)
      onCambiar([...archivos, { pkTarchivo, nombre: file.name }])
    } catch (e) {
      setError(getErrorMessage(e))
    }
  }

  return (
    <div className="space-y-2">
      <ul className="space-y-1">
        {archivos.map((a) => (
          <li key={a.pkTarchivo} className="flex items-center gap-2 text-sm">
            <PaperclipIcon aria-hidden className="size-4 shrink-0" />
            <span className="truncate">{a.nombre}</span>
            {!soloLectura && (
              <Button
                variant="ghost"
                color="neutral"
                size="icon-sm"
                aria-label={`Quitar ${a.nombre}`}
                onClick={() => onCambiar(archivos.filter((x) => x.pkTarchivo !== a.pkTarchivo))}
              >
                <XIcon />
              </Button>
            )}
          </li>
        ))}
      </ul>
      {!soloLectura && archivos.length < MAX_ARCHIVOS && (
        <label className="flex flex-col gap-1 text-sm">
          <span>Adjuntar archivo (PDF, Word, JPG o PNG de hasta 10 MB; máximo {MAX_ARCHIVOS})</span>
          <input
            type="file"
            accept=".pdf,.doc,.docx,.jpg,.png"
            disabled={subir.isPending}
            onChange={(e) => {
              const file = e.target.files?.[0]
              e.target.value = ""
              if (file) void adjuntar(file)
            }}
          />
        </label>
      )}
      {subir.isPending && (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <SpinnerIcon aria-hidden className="size-4 animate-spin" /> Cargando…
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-red">
          {error}
        </p>
      )}
    </div>
  )
}
