import { Badge } from "@/components/ui/badge"
import { useRotulos } from "@/features/planeador/components/forms/form-editar-actividad/comun/hooks/use-rotulos-referente"
import { conArticulo, deConArticulo } from "@/features/planeador/components/forms/form-editar-actividad/comun/lib/rotulos-texto"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { TituloConAyuda } from "@/components/titulo-con-ayuda"
import {
  useSugerenciasPiarQuery,
  type SugerenciaPiar,
} from "@/features/planeador/api/query/use-piar-actividad-queries"

export type { SugerenciaPiar }

interface Props {
  actividadId: number
  /** Ajustes ya agregados como adaptación (salen de la lista; vuelven si se elimina su adaptación). */
  yaAgregadas: number[]
  matriculasActividad: number[]
  disabled: boolean
  onAgregar: (sugerencias: SugerenciaPiar[]) => void
}

/**
 * Regla 29: agregar precarga la adaptación y conserva el vínculo al ajuste; guardar la actividad
 * registra planeación, no aplicación. La barrera y los apoyos se quedan en el PIAR; la meta se muestra
 * solo como referencia.
 */
export function SugerenciasPiar({ actividadId, yaAgregadas, matriculasActividad, disabled, onAgregar }: Props) {
  const rotulos = useRotulos()
  const { data, isPending } = useSugerenciasPiarQuery(actividadId)
  if (isPending && actividadId > 0) {
    return (
      <div className="flex flex-col gap-3 rounded-md border border-border p-3" aria-busy="true">
        <Skeleton className="h-4 w-44 rounded-xs" />
        <Skeleton className="h-8 w-full rounded-md" />
        <Skeleton className="h-8 w-full rounded-md" />
      </div>
    )
  }
  const pendientes = (data ?? []).filter(
    (s) => !yaAgregadas.includes(s.fk_tpiar_ajuste) && matriculasActividad.includes(s.fk_tmatricula),
  )
  if (!pendientes.length) return null
  return (
    <section className="grid gap-2 rounded-md border border-border p-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-2 font-semibold">
          <TituloConAyuda
            titulo="Sugerencias del PIAR"
            ayuda={`Ajustes del PIAR vigente de los estudiantes cursando del Bloque 1, ${deConArticulo(rotulos.area)} y transversales. Nada se guarda hasta guardar ${conArticulo(rotulos.actividad)}.`}
          >
            {`Sugerencias del PIAR (${pendientes.length})`}
          </TituloConAyuda>
        </span>
        <Button size="sm" variant="outline" color="neutral" type="button" disabled={disabled} onClick={() => onAgregar(pendientes)}>
          Agregar todas
        </Button>
      </div>
      {pendientes.map((s) => (
        <div key={s.fk_tpiar_ajuste} className="flex flex-wrap items-center justify-between gap-2 border-t pt-2">
          <span className="min-w-0 flex-1">
            <strong className="font-medium">{s.estudiante_nombre}</strong> · {s.tipo_ajuste} · {s.descripcion}
            {s.transversal && (
              <Badge variant="soft" color="info" className="ml-2">
                Transversal
              </Badge>
            )}
            {s.meta && <span className="text-muted-foreground block text-xs">Meta: {s.meta}</span>}
          </span>
          <Button size="sm" variant="outline" color="neutral" type="button" disabled={disabled} onClick={() => onAgregar([s])}>
            Agregar
          </Button>
        </div>
      ))}
    </section>
  )
}
