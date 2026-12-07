import { Skeleton } from "@/components/ui/skeleton"

/**
 * Esqueleto de un bloque mientras carga lo que va a pintar: una fila de campos (etiqueta +
 * recuadro) por cada `columnas`, y, con `lista`, el recuadro de la lista de estudiantes.
 */
export function EsqueletoCampos({ columnas = 3, lista = false }: { columnas?: number; lista?: boolean }) {
  return (
    <div className="flex flex-col gap-5" aria-busy="true">
      <div className="grid gap-x-4 gap-y-5 sm:grid-cols-3">
        {Array.from({ length: columnas }, (_, i) => (
          <div key={i} className="flex flex-col gap-2">
            <Skeleton className="h-3 w-24 rounded-xs" />
            <Skeleton className="h-10 w-full rounded-md" />
          </div>
        ))}
      </div>
      {lista && (
        <div className="flex flex-col gap-2">
          <Skeleton className="h-3 w-28 rounded-xs" />
          <Skeleton className="h-24 w-full rounded-md" />
        </div>
      )}
    </div>
  )
}
