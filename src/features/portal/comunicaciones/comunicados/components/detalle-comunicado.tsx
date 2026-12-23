import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import { getErrorMessage } from "@/lib/api-client"
import { AdjuntosComunicadoLista } from "@/features/comunicaciones/chat/components/adjuntos-comunicado"
import { CLASES_HTML, htmlSeguro } from "@/features/comunicaciones/chat/lib/html-seguro"
import { useComunicadoPortalQuery } from "@/features/portal/comunicaciones/comunicados/api/use-comunicado-portal-query"
import {
  COMUNICADO_NO_DISPONIBLE,
  comunicadoNoDisponible,
  fechaCompleta,
  lineaParaEstudiantes,
} from "@/features/portal/comunicaciones/comunicados/utils/comunicados"

const PANEL = "min-w-0 rounded-lg border bg-card p-4"

/** W.16.ACU.1: el comunicado abierto en el panel de la derecha, con el estudiante por el que lo recibe. Sin destinatarios. */
export function DetalleComunicado({ id }: { id: number | undefined }) {
  const consulta = useComunicadoPortalQuery(id)
  if (!id) {
    return <p className={cn(PANEL, "text-sm text-muted-foreground")}>Seleccione un comunicado para leerlo.</p>
  }
  if (consulta.isPending) return <Skeleton className="h-64 w-full" />
  if (consulta.isError) {
    return (
      <p role="status" className={cn(PANEL, "text-sm text-muted-foreground")}>
        {comunicadoNoDisponible(consulta.error) ? `${COMUNICADO_NO_DISPONIBLE}.` : getErrorMessage(consulta.error)}
      </p>
    )
  }
  const c = consulta.data
  if (!c) return <p className={cn(PANEL, "text-sm text-muted-foreground")}>{COMUNICADO_NO_DISPONIBLE}.</p>
  const para = lineaParaEstudiantes(c.paraEstudiantes)

  return (
    <article aria-labelledby="comunicado-portal-titulo" className={PANEL}>
      <h2 id="comunicado-portal-titulo" className="text-base font-semibold">
        {c.titulo}
      </h2>
      <p className="text-sm text-muted-foreground">
        de {c.publicadoPor} · <time dateTime={c.publicarEn}>{fechaCompleta(c.publicarEn)}</time>
      </p>
      {para && (
        <p className="mt-3 text-sm">
          <strong>{para.etiqueta}:</strong> {para.valor}
        </p>
      )}
      <div className={cn("py-3", CLASES_HTML)} dangerouslySetInnerHTML={{ __html: htmlSeguro(c.contenidoHtml) }} />
      <AdjuntosComunicadoLista adjuntos={c.adjuntos ?? []} />
    </article>
  )
}
