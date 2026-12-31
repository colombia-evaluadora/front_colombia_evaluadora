import { useQuery } from "@tanstack/react-query"
import { useParams } from "@tanstack/react-router"

import { Button } from "@/components/ui/button"
import { ArrowCounterClockwiseIcon, FileTextIcon, SpinnerIcon } from "@/components/ui/icons"
import { getErrorMessage } from "@/lib/api-client"
import { fetchArchivoViewUrl } from "@/lib/files"

/**
 * Destino de los botones de evidencias del boletín digital (A.5.DOC.2): el PDF no lleva sesión, así que enlaza aquí y
 * esta página abre el archivo con un token recién acuñado. Quién puede verlo lo decide file-service.
 */
export function EvidenciaPage() {
  const { id } = useParams({ strict: false })
  const archivoId = Number(id)
  const valido = Number.isInteger(archivoId) && archivoId > 0
  const { error, refetch, isFetching } = useQuery({
    queryKey: ["evidencia", archivoId],
    queryFn: async () => {
      const vista = await fetchArchivoViewUrl(archivoId)
      window.location.replace(vista.url)
      return vista
    },
    enabled: valido,
    // El token dura minutos: nunca se reutiliza uno guardado.
    staleTime: 0,
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
  })
  const falla = !valido || error != null

  return (
    <section className="flex flex-1 flex-col items-center justify-center gap-3 rounded-lg border border-border bg-card p-10 text-center text-card-foreground">
      {falla ? (
        <FileTextIcon aria-hidden className="size-10 text-muted-foreground" />
      ) : (
        <SpinnerIcon aria-hidden className="size-10 animate-spin text-muted-foreground" />
      )}
      <h1 className="font-heading text-2xl font-semibold">{falla ? "No se puede abrir la evidencia" : "Abriendo la evidencia"}</h1>
      {falla && (
        <p role="alert" className="text-muted-foreground">
          {error ? getErrorMessage(error) : "La dirección no corresponde a una evidencia."}
        </p>
      )}
      {valido && error != null && (
        <Button size="sm" disabled={isFetching} onClick={() => void refetch()}>
          <ArrowCounterClockwiseIcon data-icon="inline-start" />
          Reintentar
        </Button>
      )}
    </section>
  )
}
