import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { InfoIcon, PaperPlaneTiltIcon, XCircleIcon, XIcon } from "@/components/ui/icons"
import { Spinner } from "@/components/ui/spinner"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { NoticeBanner } from "@/components/notice/notice-banner"
import { getErrorMessage } from "@/lib/api-client"
import { useAccionProceso, useProcesoQuery } from "@/features/comunicaciones/procesos/api/procesos"
import { useState } from "react"
import { toast } from "sonner"
import type { Proceso } from "@/features/comunicaciones/procesos/api/procesos"

const METODO_LABEL: Record<string, string> = {
  VOTACION: "Votación",
  VALORACION_COMITE: "Valoración por comité",
  SELECCION_MOTIVADA: "Selección motivada por responsable",
}

function SiNo({ ok }: { ok: boolean }) {
  return <Badge variant="soft" color={ok ? "success" : "destructive"}>{ok ? "Sí" : "No"}</Badge>
}

/**
 * M.4.LIS.2: confirmación de Publicar convocatoria. La comprobación por elección (reglas completas,
 * compatibles y responsables) viene en el detalle del proceso (`verificacion`), que replica lo que la base
 * exige al publicar. Si algo está en No, el botón queda deshabilitado y se lista qué corregir.
 */
export function DialogoPublicar({ id, onCerrar, onHecho }: { id: number; onCerrar: () => void; onHecho: () => void }) {
  const q = useProcesoQuery(id)
  const accion = useAccionProceso()
  const [error, setError] = useState<string | null>(null)
  const filas = q.data?.verificacion ?? []
  const pendientes = filas.filter((f) => f.falta)
  const listo = filas.length > 0 && pendientes.length === 0
  // M.4.LIS.2a: con algo en No el diálogo cambia de título e ícono y el pie ofrece Cerrar.
  const falla = q.isSuccess && !listo
  return (
    <Dialog open onOpenChange={(o) => !o && !accion.isPending && onCerrar()}>
      <DialogContent showCloseButton={false} className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {falla ? <XCircleIcon className="size-5 text-red" /> : <InfoIcon className="size-5 text-primary" />}
            {falla ? "No se puede publicar la convocatoria" : `Publicar convocatoria: ${q.data?.nombre ?? ""}`}
          </DialogTitle>
        </DialogHeader>
        {error && <NoticeBanner onClose={() => setError(null)} variant="error" notice={{ id: 0, message: error }} />}
        {q.isPending ? <Spinner /> : q.isError ? <p className="text-sm text-red">{getErrorMessage(q.error)}</p> : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Elección</TableHead>
                  <TableHead>Método</TableHead>
                  <TableHead className="text-center">Reglas completas</TableHead>
                  <TableHead className="text-center">Compatibles</TableHead>
                  <TableHead className="text-center">Responsables</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filas.length === 0 && <TableRow><TableCell colSpan={5}>Agregue al menos una elección o selección.</TableCell></TableRow>}
                {filas.map((f) => (
                  <TableRow key={f.id}>
                    <TableCell className="whitespace-normal">{f.nombre}</TableCell>
                    <TableCell className="whitespace-normal">{METODO_LABEL[f.metodo] ?? f.metodo}</TableCell>
                    <TableCell className="text-center"><SiNo ok={f.completas} /></TableCell>
                    <TableCell className="text-center"><SiNo ok={f.compatibles} /></TableCell>
                    <TableCell className="text-center"><SiNo ok={f.responsables} /></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {listo ? (
              <p className="flex items-start gap-2 rounded-md border border-blue-stroke bg-blue-22 p-3 text-sm">
                <InfoIcon className="mt-0.5 size-4 shrink-0 text-blue" />
                Se publicará la versión 1 de la convocatoria y se avisará a las personas habilitadas por la campana y por correo.
              </p>
            ) : filas.length > 0 && (
              <ul className="list-disc pl-5 text-sm">
                {pendientes.map((f) => <li key={f.id}>{f.nombre}: {f.falta}.</li>)}
              </ul>
            )}
          </>
        )}
        <DialogFooter>
          <Button variant="outline" color="neutral" disabled={accion.isPending} onClick={onCerrar}>{!falla && <XIcon data-icon="inline-start" />}{falla ? "Cerrar" : "Cancelar"}</Button>
          <Button
            disabled={!listo || accion.isPending}
            onClick={() => accion.mutate({ ruta: `/${id}/publicar` }, {
              // M.4.LIS.2b: aviso breve arriba a la derecha con la versión y a cuántas personas se avisó.
              onSuccess: (r) => {
                const p = r.rows[0] as Proceso | undefined
                const n = p?.avisados
                toast.success(
                  `Convocatoria publicada · versión ${p?.version ?? 1}${n != null ? ` · aviso a ${n} ${n === 1 ? "persona" : "personas"}` : ""}`,
                  { position: "top-right" },
                )
                onHecho()
              },
              onError: (e) => setError(getErrorMessage(e)),
            })}
          >
            <PaperPlaneTiltIcon data-icon="inline-start" />Publicar convocatoria
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
