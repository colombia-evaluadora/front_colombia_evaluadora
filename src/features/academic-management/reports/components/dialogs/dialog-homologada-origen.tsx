import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { SpinnerIcon } from "@/components/ui/icons"
import { getErrorMessage } from "@/lib/api-client"

import { useHomologadaOrigenQuery } from "@/features/academic-management/reports/api/query/use-homologada-origen-query"
import { formatFecha, formatNota } from "@/features/coverage/matricula/components/notas-homologadas/nota-format"

export interface HomologadaSeleccionada {
  matriculaId: number
  notaHomologadaId: number
  estudiante: string
  asignatura: string
  periodo: string
}

interface Props {
  homologada: HomologadaSeleccionada | null
  onOpenChange: (open: boolean) => void
}

/** A.5.DEF.3: de qué grupo y actividades sale una definitiva homologada por cambio de grupo. */
export function DialogHomologadaOrigen({ homologada, onOpenChange }: Props) {
  const { data, isPending, isError, error } = useHomologadaOrigenQuery(
    homologada
      ? { matriculaId: homologada.matriculaId, notaHomologadaId: homologada.notaHomologadaId }
      : null,
  )

  const esCambioDeGrupo =
    data != null &&
    Boolean(data.grupoAnterior && data.fechaCambio) &&
    data.motivo?.trim().toLowerCase().replaceAll("_", " ") === "cambio de grupo"

  return (
    <Dialog open={homologada != null} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            Definitiva homologada — {homologada?.estudiante} · {homologada?.asignatura} ·{" "}
            {homologada?.periodo}
          </DialogTitle>
          {data && (
            <DialogDescription>
              {esCambioDeGrupo ? (
                <>
                  Viene del grupo <strong>{data.grupoAnterior}</strong> · cambio de grupo del{" "}
                  {formatFecha(data.fechaCambio!)}
                </>
              ) : (
                <>
                  Viene del grupo <strong>{data.grupoOrigen}</strong> · {data.snapshot}
                </>
              )}{" "}
              · Responsable de enseñanza {data.responsableEnsenanza}
            </DialogDescription>
          )}
        </DialogHeader>

        {isPending && (
          <div className="flex items-center justify-center gap-2 p-8 text-sm text-muted-foreground">
            <SpinnerIcon className="animate-spin" />
            Cargando…
          </div>
        )}
        {isError && <p className="p-8 text-center text-sm text-red">{getErrorMessage(error)}</p>}

        {data && (
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-muted/40 text-left">
                <th className="px-2 py-2.5 font-medium">Actividad del grupo anterior</th>
                <th className="w-28 px-2 py-2.5 font-medium">Fecha</th>
                <th className="w-20 px-2 py-2.5 text-right font-medium">Nota</th>
              </tr>
            </thead>
            <tbody>
              {data.actividades.map((a) => (
                <tr key={`${a.nombre}-${a.fecha}`} className="border-b border-border">
                  <td className="px-2 py-3">{a.nombre}</td>
                  <td className="px-2 py-3 tabular-nums">{formatFecha(a.fecha)}</td>
                  <td className="px-2 py-3 text-right tabular-nums">{formatNota(a.nota)}</td>
                </tr>
              ))}
              <tr className="font-semibold">
                <td className="px-2 py-3" colSpan={2}>
                  {data.corregida ? "Homologada (corregida)" : "Definitiva homologada"}
                </td>
                <td className="px-2 py-3 text-right tabular-nums">{formatNota(data.nota)}</td>
              </tr>
            </tbody>
          </table>
        )}

        <DialogFooter>
          <Button type="button" color="primary" size="sm" onClick={() => onOpenChange(false)}>
            Cerrar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
