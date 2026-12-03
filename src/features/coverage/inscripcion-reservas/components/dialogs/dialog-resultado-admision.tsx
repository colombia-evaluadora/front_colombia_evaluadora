import { useQuery } from "@tanstack/react-query"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { XIcon } from "@/components/ui/icons"
import { Spinner } from "@/components/ui/spinner"
import { getErrorMessage } from "@/lib/api-client"
import { evalCol } from "@/lib/eval-col-client"

import { INSCRIPCIONES_BASE } from "@/features/coverage/inscripcion-reservas/api/query/use-inscripciones-query"

/** Fila de `fn_grupo_admision_resultado` (SSO V425): una por Grado, Sede y Jornada del grupo. */
interface ResultadoFila {
  grado: string
  sede: string
  jornada: string | null
  cupo: number
  procesadas: number
  admitidas: number
  en_lista_espera: number
  omitidas_documentos: number
  cupo_disponible: number
}

function useResultadoAdmisionQuery(grupoId: string | null) {
  return useQuery({
    queryKey: ["inscripciones", "configuracion", "grupos", grupoId ?? "none", "resultado"],
    enabled: Boolean(grupoId),
    queryFn: async () => {
      const r = await evalCol.getRow<{ datos: ResultadoFila[] }>(
        `${INSCRIPCIONES_BASE}/configuracion/grupos/${grupoId}/resultado`,
      )
      return r.datos ?? []
    },
  })
}

const COLUMNAS: [keyof ResultadoFila, string][] = [
  ["cupo", "Cupo"],
  ["procesadas", "Procesadas"],
  ["admitidas", "Admitidas"],
  ["en_lista_espera", "En lista de espera"],
  ["omitidas_documentos", "Omitidas por documentos incompletos"],
  ["cupo_disponible", "Cupo que queda"],
]

/**
 * Ver resultado del proceso automático de admisión (C.3.CFG.1a; Sección 3.7, Regla 28): una fila por Grado, Sede y
 * Jornada. Es de consulta; después del cierre, cada cupo que se libera se asigna solo a la siguiente opción en espera.
 */
export function ResultadoAdmisionDialog({
  grupo,
  onOpenChange,
}: {
  grupo: { id: string; nombre: string } | null
  onOpenChange: (open: boolean) => void
}) {
  const { data, isPending, isError, error } = useResultadoAdmisionQuery(grupo?.id ?? null)
  return (
    <Dialog open={grupo != null} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} className="sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>Resultado de la admisión — {grupo?.nombre}</DialogTitle>
          <DialogDescription>
            Proceso automático al cierre de inscripción. Cada cupo que se libera después se asigna a la siguiente
            opción en lista de espera.
          </DialogDescription>
        </DialogHeader>
        {isPending ? (
          <Spinner />
        ) : isError ? (
          <p className="text-sm text-red">{getErrorMessage(error)}</p>
        ) : data.length === 0 ? (
          <p className="text-sm text-muted-foreground">El grupo no tiene opciones procesadas.</p>
        ) : (
          <div className="overflow-x-auto rounded-md border border-border">
            <table className="w-full text-sm">
              <thead className="bg-muted/40 text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 text-left font-normal">Grado · Sede · Jornada</th>
                  {COLUMNAS.map(([k, l]) => (
                    <th key={k} className="px-3 py-2 text-center font-normal">
                      {l}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.map((f, i) => (
                  <tr key={i} className="border-t border-border">
                    <td className="px-3 py-2">{[f.grado, f.sede, f.jornada].filter(Boolean).join(" · ")}</td>
                    {COLUMNAS.map(([k]) => (
                      <td key={k} className="px-3 py-2 text-center tabular-nums">
                        {f[k]}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" color="neutral" onClick={() => onOpenChange(false)}>
            <XIcon data-icon="inline-start" />
            Cerrar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
