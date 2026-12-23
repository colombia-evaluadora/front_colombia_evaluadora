import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { todayDateOnly } from "@/features/academic-management/commons/utils/fechas"
import type { ActividadProxima } from "@/features/portal/academico/api/types"
import { RecursoEnlace } from "@/features/portal/academico/agenda/components/recurso-enlace"
import { rotuloCierre } from "@/features/portal/academico/utils/fechas"

interface Props {
  actividades: ActividadProxima[]
  isPending: boolean
  onAbrir: (id: number) => void
}

/** Actividades que cierran en los próximos 14 días, con su descripción y recursos. */
export function ListaProximas({ actividades, isPending, onAbrir }: Props) {
  if (isPending) return <Skeleton className="h-40 w-full" />
  if (actividades.length === 0)
    return <p className="text-muted-foreground text-sm">No hay actividades que cierren en los próximos 14 días.</p>
  const hoy = todayDateOnly()
  return (
    <ul className="flex flex-col gap-3">
      {actividades.map((a) => (
        <li key={a.id} className="border-border flex flex-col gap-1.5 rounded-lg border p-4">
          <span className="text-muted-foreground text-sm font-semibold">{rotuloCierre(a.fechaInicio, a.fechaCierre, hoy)}</span>
          <div>
            <Badge variant="soft" color="neutral">
              {a.asignatura}
            </Badge>
          </div>
          <button
            type="button"
            className="w-fit text-left font-bold hover:underline focus-visible:underline focus-visible:outline-none"
            onClick={() => onAbrir(a.id)}
          >
            {a.titulo}
          </button>
          {a.descripcion && <p className="text-sm">{a.descripcion}</p>}
          {a.recursos.length > 0 && (
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              {a.recursos.map((r) => (
                <RecursoEnlace key={`${r.archivoId ?? r.url}`} nombre={r.nombre} archivoId={r.archivoId} url={r.url} />
              ))}
            </div>
          )}
        </li>
      ))}
    </ul>
  )
}
