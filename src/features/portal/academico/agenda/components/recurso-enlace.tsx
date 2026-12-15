import { Button } from "@/components/ui/button"
import { PaperclipIcon } from "@/components/ui/icons"
import { useArchivoViewUrl } from "@/features/files/api/query/use-archivo-view-url"

/** Archivo (token de vista de 5 min) o enlace externo, como un vínculo con el clip. */
export function RecursoEnlace({
  nombre,
  archivoId,
  url,
}: {
  nombre: string
  archivoId?: number | null
  url?: string | null
}) {
  const archivo = useArchivoViewUrl(archivoId)
  const destino = archivoId != null ? archivo.data : url
  return (
    <Button
      variant="link"
      className="h-auto justify-start p-0"
      disabled={!destino}
      nativeButton={false}
      render={<a href={destino ?? undefined} target="_blank" rel="noopener noreferrer" />}
    >
      <PaperclipIcon data-icon="inline-start" />
      {nombre || url}
    </Button>
  )
}
