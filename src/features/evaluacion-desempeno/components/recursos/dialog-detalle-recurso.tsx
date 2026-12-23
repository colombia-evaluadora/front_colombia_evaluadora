import { useState } from "react"

import { FichaDatos } from "@/components/ficha-datos"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { GavelIcon, XIcon } from "@/components/ui/icons"
import { Skeleton } from "@/components/ui/skeleton"

import { EnlacesArchivos } from "@/features/evaluacion-desempeno/components/enlaces-archivos"
import { useRecursoQuery } from "@/features/evaluacion-desempeno/api/query/use-recursos-query"
import type { DecisionRecurso, RecursoDetalle, ResultadoResolucion } from "@/features/evaluacion-desempeno/api/types"
import { EstadoRecursoBadge } from "@/features/evaluacion-desempeno/components/ciclos/estados"
import { AvisoPestana } from "@/features/evaluacion-desempeno/components/ficha/barra-pestana"
import { FlujoResolverRecurso } from "@/features/evaluacion-desempeno/components/recursos/dialogos-recurso"
import { TablaVersiones } from "@/features/evaluacion-desempeno/components/recursos/tabla-versiones"
import { useLista } from "@/features/evaluacion-desempeno/hooks/use-lista"
import { fecha, fechaHora } from "@/features/evaluacion-desempeno/lib/formato"
import { accionResolver, TEXTO_RESERVA_RECURSO } from "@/features/evaluacion-desempeno/lib/recursos"

const RESUELVE = { EVALUADOR: "Evaluador", SUPERIOR: "Superior jerárquico" } as const

/**
 * Ver detalle de un recurso (D.3.REC.5), en modal como los demás «Ver detalle» cortos (CLAUDE.md §13): lo presentado
 * y, resuelto, la decisión, su motivación, quién resolvió y la fecha y hora, y las versiones de la valoración con la
 * vigente marcada. Las versiones (con calificaciones) solo las ven quien resolvió y el evaluado (Regla 3); los demás
 * ven el detalle sin ellas. Quien puede resolverlo lo hace desde el pie, con el mismo flujo de la fila.
 */
export function DialogDetalleRecurso({
  id,
  onClose,
  onResuelto,
}: {
  id: number
  onClose: () => void
  onResuelto?: (r: ResultadoResolucion, decision: DecisionRecurso, recurso: RecursoDetalle) => void
}) {
  const q = useRecursoQuery(id)
  const [resolviendo, setResolviendo] = useState(false)

  if (resolviendo && q.data) {
    const recurso = q.data
    return (
      <FlujoResolverRecurso
        id={id}
        onClose={() => setResolviendo(false)}
        onHecho={(r, decision) => {
          setResolviendo(false)
          onResuelto?.(r, decision, recurso)
        }}
      />
    )
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent showCloseButton={false} className="grid-cols-[minmax(0,1fr)] sm:max-w-4xl">
        {q.data ? (
          <Contenido recurso={q.data} onClose={onClose} onResolver={() => setResolviendo(true)} />
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Cargando el recurso…</DialogTitle>
              <DialogDescription className="sr-only">Detalle del recurso.</DialogDescription>
            </DialogHeader>
            {q.isError ? <ErrorNoticeBanner error={q.error} /> : <Skeleton className="h-40 w-full" />}
            <DialogFooter>
              <Button type="button" variant="outline" color="neutral" onClick={onClose}>
                <XIcon data-icon="inline-start" />
                Cerrar
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

function Contenido({ recurso, onClose, onResolver }: { recurso: RecursoDetalle; onClose: () => void; onResolver: () => void }) {
  const tipos = useLista("ED_TIPO_RECURSO")
  const decisiones = useLista("ED_DECISION_RECURSO")
  const resuelto = recurso.estado === "RESUELTO"
  return (
    <>
      <DialogHeader>
        <DialogTitle className="flex flex-wrap items-center gap-3">
          Recurso de {recurso.evaluado}
          <EstadoRecursoBadge estado={recurso.estado} />
          {recurso.plazoVencido ? (
            <Badge variant="soft" color="destructive">
              Plazo vencido
            </Badge>
          ) : null}
        </DialogTitle>
        <DialogDescription className="sr-only">Detalle del recurso contra la evaluación.</DialogDescription>
      </DialogHeader>
      <div className="flex flex-col gap-4">
        <FichaDatos
          datos={[
            { etiqueta: "Tipo de recurso", valor: tipos.etiqueta(recurso.tipo) },
            { etiqueta: "Presentado", valor: fechaHora(recurso.presentado, ", ") },
            { etiqueta: "Resuelve", valor: recurso.resuelvePor ?? RESUELVE[recurso.resuelve] },
            resuelto
              ? { etiqueta: "Decisión del recurso", valor: decisiones.etiqueta(recurso.decision) }
              : { etiqueta: "Resolver hasta", valor: fecha(recurso.resolverHasta) },
            ...(resuelto ? [{ etiqueta: "Resuelto", valor: fechaHora(recurso.resuelto, ", ") }] : []),
            ...(resuelto ? [{ etiqueta: "Motivación", valor: recurso.motivacion ?? "—", ancho: true }] : []),
            { etiqueta: "Motivos", valor: recurso.motivos, ancho: true },
            { etiqueta: "Soportes", valor: <EnlacesArchivos archivos={recurso.soportes} vacio="Sin soportes" />, ancho: true },
          ]}
        />
        {resuelto ? (
          <section className="flex flex-col gap-2" aria-label="Versiones de la valoración">
            <h3 className="text-base font-semibold">Versiones de la valoración</h3>
            {recurso.versiones ? <TablaVersiones versiones={recurso.versiones} /> : <AvisoPestana>{TEXTO_RESERVA_RECURSO}</AvisoPestana>}
          </section>
        ) : null}
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" color="neutral" onClick={onClose}>
          <XIcon data-icon="inline-start" />
          Cerrar
        </Button>
        {recurso.puedeResolver ? (
          <Button type="button" onClick={onResolver}>
            <GavelIcon data-icon="inline-start" />
            {accionResolver(recurso.tipo)}
          </Button>
        ) : null}
      </DialogFooter>
    </>
  )
}
