import { Skeleton } from "@/components/ui/skeleton"
import { EsqueletoCampos } from "@/features/planeador/components/forms/form-editar-actividad/comun/components/esqueleto-campos"

/**
 * Esqueleto del formulario de actividad mientras carga la actividad o el permiso: la cabecera con sus
 * chips y los Bloques 0 a 2 como el formulario los va a pintar (encabezado gris y fila de campos).
 */
export function EsqueletoFormulario() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label="Cargando">
      <div className="flex gap-2">
        <Skeleton className="h-5 w-56 rounded-xs" />
      </div>
      <div className="overflow-hidden rounded-md border border-border">
        {[
          { titulo: "w-44", lista: false, columnas: 4 },
          { titulo: "w-72", lista: true, columnas: 3 },
          { titulo: "w-80", lista: false, columnas: 2 },
        ].map((bloque, i) => (
          <div key={i} className="border-b last:border-b-0">
            <div className="bg-muted/40 px-3 py-3">
              <Skeleton className={`h-4 rounded-xs ${bloque.titulo}`} />
            </div>
            <div className="border-t p-4">
              <EsqueletoCampos columnas={bloque.columnas} lista={bloque.lista} />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
