import { FileIcon } from "@/components/ui/icons"
import { useArchivoViewUrl } from "@/features/files/api/query/use-archivo-view-url"

import type { ArchivoEvidencia } from "@/features/evaluacion-desempeno/api/types"

/** Archivos de una evidencia, un recurso o una solicitud: cada uno se abre en otra pestaña con su token de vista. */
export function EnlacesArchivos({ archivos, vacio }: { archivos: ArchivoEvidencia[]; vacio: string }) {
  if (!archivos.length) return <span>{vacio}</span>
  return (
    <ul className="flex flex-col gap-2">
      {archivos.map((a, i) => (
        <li key={a.id ?? `${a.nombre}-${i}`} className="flex items-center gap-2 text-sm">
          <FileIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
          <EnlaceArchivo archivo={a} />
        </li>
      ))}
    </ul>
  )
}

function EnlaceArchivo({ archivo }: { archivo: ArchivoEvidencia }) {
  const { data: url, isError } = useArchivoViewUrl(archivo.id)
  if (!url)
    return (
      <span className="min-w-0 [overflow-wrap:anywhere]">
        {archivo.nombre}
        {isError ? <span className="block text-xs text-destructive">No se pudo abrir el archivo.</span> : null}
      </span>
    )
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className="min-w-0 font-medium text-primary underline-offset-4 [overflow-wrap:anywhere] hover:underline">
      {archivo.nombre}
    </a>
  )
}
