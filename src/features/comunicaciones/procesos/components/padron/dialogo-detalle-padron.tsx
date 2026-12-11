import { useState, type ReactNode } from "react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { FileDownloadOutlinedIcon, XIcon } from "@/components/ui/icons"
import { getErrorMessage } from "@/lib/api-client"
import { fetchArchivoViewUrl } from "@/lib/files"
import { fechaCorta } from "@/features/comunicaciones/procesos/api/procesos"
import type { PersonaPadron } from "@/features/comunicaciones/procesos/api/procesos"
import { nombreConCurso, reglaPadron, vinculoPadron } from "@/features/comunicaciones/procesos/components/padron/padron-labels"

/** Ver detalle de una persona del padrón (M.4.PAD.1): regla aplicada y, en excepciones, motivo, responsable, fecha y soporte. */
export function DialogoDetallePadron({ persona: p, onCerrar }: { persona: PersonaPadron; onCerrar: () => void }) {
  const [error, setError] = useState<string | null>(null)
  const excepcion = p.motivo != null
  const dato = (etiqueta: string, valor: ReactNode) => (
    <div className="flex flex-col gap-0.5">
      <dt className="text-xs text-muted-foreground">{etiqueta}</dt>
      <dd className="text-sm">{valor}</dd>
    </div>
  )
  return (
    <Dialog open onOpenChange={(o) => !o && onCerrar()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader><DialogTitle>{nombreConCurso(p)}</DialogTitle></DialogHeader>
        <dl className="grid gap-3 sm:grid-cols-2">
          {dato("Vínculo", vinculoPadron(p.vinculo))}
          {dato("Condición", p.condicion === "HABILITADA" ? <Badge variant="soft" color="success">Habilitada</Badge> : <Badge variant="soft" color="destructive">Excluida</Badge>)}
          {dato("Regla aplicada", p.condicion === "HABILITADA" ? reglaPadron(p) : "Exclusión excepcional")}
          {excepcion && dato("Responsable", p.responsable ?? "—")}
          {excepcion && dato("Fecha", p.fecha ? fechaCorta(p.fecha) : "—")}
          {excepcion && <div className="sm:col-span-2">{dato("Motivo", <span className="whitespace-pre-wrap">{p.motivo}</span>)}</div>}
          {excepcion && (
            <div className="sm:col-span-2">
              {dato(
                "Soporte",
                p.soporte ? (
                  <Button
                    size="sm"
                    variant="link"
                    className="px-0"
                    onClick={() => fetchArchivoViewUrl(p.soporte!).then((t) => window.open(t.url, "_blank", "noopener")).catch((x) => setError(getErrorMessage(x)))}
                  >
                    <FileDownloadOutlinedIcon data-icon="inline-start" />Descargar soporte
                  </Button>
                ) : (
                  "Sin soporte registrado"
                ),
              )}
            </div>
          )}
        </dl>
        {error && <p className="text-sm text-red">{error}</p>}
        <DialogFooter>
          <Button onClick={onCerrar}><XIcon data-icon="inline-start" /> Cerrar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
