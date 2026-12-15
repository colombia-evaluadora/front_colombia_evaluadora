import { Badge } from "@/components/ui/badge"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { CaretDownIcon } from "@/components/ui/icons"
import { getErrorMessage } from "@/lib/api-client"

import { useHistorialExternaQuery } from "@/features/academic-management/reports/api/query/use-externa-query"
import type {
  HistorialExternaParams,
  HistorialNotaExterna,
} from "@/features/academic-management/reports/api/types/externa"
import { formatNota } from "@/features/academic-management/reports/utils/formato-nota"
import { fechaCorta } from "@/features/academic-management/reports/utils/fecha-corta"

function valorHistorial(version: HistorialNotaExterna): string {
  return version.valoracion ?? (version.nota != null ? formatNota(version.nota) : "—")
}

export function HistorialExterna({ params }: { params: HistorialExternaParams }) {
  const historial = useHistorialExternaQuery(params)
  const versiones = historial.data ?? []

  return (
    <Collapsible className="rounded-md border border-input">
      <CollapsibleTrigger className="flex w-full items-center justify-between px-3 py-2 text-sm font-semibold">
        Historial de correcciones{historial.data ? ` (${versiones.length})` : ""}
        <CaretDownIcon className="size-4" />
      </CollapsibleTrigger>
      <CollapsibleContent className="border-t border-border px-3 py-2">
        {historial.isPending && <p className="text-sm text-muted-foreground">Cargando historial…</p>}
        {historial.isError && <p className="text-sm text-red">{getErrorMessage(historial.error)}</p>}
        {historial.data && versiones.length === 0 && (
          <p className="text-sm text-muted-foreground">Esta nota no tiene correcciones.</p>
        )}
        <ul className="flex flex-col gap-2">
          {versiones.map((version) => (
            <li key={version.notaExternaId} className="flex flex-col gap-0.5 text-sm">
              <span className="flex flex-wrap items-center gap-2">
                <strong className="tabular-nums">{valorHistorial(version)}</strong>
                {version.vigente && (
                  <Badge variant="soft" color="success">
                    Vigente
                  </Badge>
                )}
                <span className="text-muted-foreground">
                  {(fechaCorta(version.registradaEn) ?? "—")}
                  {version.registradaPor && ` · ${version.registradaPor}`}
                </span>
              </span>
              {version.motivoCorreccion && <span>Motivo: {version.motivoCorreccion}</span>}
              {version.soporte && <span className="text-muted-foreground">Soporte: {version.soporte}</span>}
            </li>
          ))}
        </ul>
      </CollapsibleContent>
    </Collapsible>
  )
}
