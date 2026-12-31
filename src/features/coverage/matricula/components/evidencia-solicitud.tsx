import { PaperclipIcon } from "@/components/ui/icons"
import { useArchivoViewUrl } from "@/features/files/api/query/use-archivo-view-url"

/** Archivo de una solicitud de retiro (evidencia u objeción), con enlace para verlo. */
export function EvidenciaSolicitud({ nombre, archivoId }: { nombre: string | null | undefined; archivoId: number | null | undefined }) {
  const { data: url } = useArchivoViewUrl(archivoId)
  if (archivoId == null && !nombre) return <span className="text-muted-foreground">Sin evidencia adjunta</span>
  const texto = nombre || "Ver evidencia"
  return (
    <span className="inline-flex items-center gap-1">
      <PaperclipIcon className="size-4 text-muted-foreground" aria-hidden />
      {url ? (
        <a href={url} target="_blank" rel="noopener noreferrer" className="font-medium text-primary underline-offset-4 hover:underline">
          {texto}
        </a>
      ) : (
        texto
      )}
    </span>
  )
}
