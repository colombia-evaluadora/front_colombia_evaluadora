import { FileTextIcon, ImageIcon, LinkIcon, FolderOpenIcon } from "@/components/ui/icons"
import { Skeleton } from "@/components/ui/skeleton"
import { useNotify } from "@/components/notice/notice-context"
import { getErrorMessage } from "@/lib/api-client"
import { descargarAdjunto, pesoLegible } from "@/features/comunicaciones/chat/lib/archivo-adjunto"
import { useMaterialesQuery } from "@/features/comunicaciones/espacios/api/query/use-espacios-query"
import type { MaterialEspacio } from "@/features/comunicaciones/espacios/api/types"
import { EstadoVacio } from "@/components/estado-vacio"

const IMAGEN = /\.(png|jpe?g|gif|webp|svg)$/i

/** «PDF», «PNG»… desde la extensión del archivo; un enlace no la tiene. */
const formato = (m: MaterialEspacio) => m.archivoNombre?.match(/\.([a-z0-9]+)$/i)?.[1]?.toUpperCase() ?? null

/**
 * Materiales de la actividad (M.3.HER.1): recursos del Bloque 3 por referencia, en una lista con su
 * nombre, formato y «desde Gestión Académica». Se administran en el Planeador, no aquí (Sección 5.3).
 */
export function MaterialesEspacio({ espacioId }: { espacioId: number }) {
  const { notify } = useNotify()
  const { data: materiales = [], isPending, isError } = useMaterialesQuery(espacioId)

  if (isPending) return <Skeleton className="h-24 w-full" />
  if (isError) return <p className="text-sm text-red">No se pudieron cargar los materiales.</p>
  return (
    <section className="space-y-2">
      <h2 className="text-sm font-semibold">Materiales de la actividad</h2>
      {materiales.length === 0 ? (
        <EstadoVacio icono={<FolderOpenIcon />}>La actividad no tiene materiales.</EstadoVacio>
      ) : (
        <ul className="divide-y text-sm">
          {materiales.map((m) => {
            const nombre = m.archivoNombre || m.descripcion || m.url || "Material"
            const Icono = m.url && !m.archivoId ? LinkIcon : IMAGEN.test(nombre) ? ImageIcon : FileTextIcon
            const detalle = [
              m.url && !m.archivoId ? "Enlace" : formato(m),
              m.peso ? pesoLegible(m.peso) : null,
              "desde Gestión Académica",
            ]
              .filter(Boolean)
              .join(" · ")
            return (
              <li key={m.id} className="flex items-center gap-2 py-2.5">
                <Icono aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                <span className="min-w-0">
                  {m.url && !m.archivoId ? (
                    <a className="font-medium hover:underline" href={m.url} target="_blank" rel="noreferrer noopener">
                      {nombre}
                    </a>
                  ) : (
                    <button
                      type="button"
                      className="font-medium hover:underline"
                      disabled={!m.archivoId}
                      onClick={() =>
                        descargarAdjunto(m.archivoId as number, m.archivoNombre ?? "material").catch((error) =>
                          notify(getErrorMessage(error), { variant: "error" }),
                        )
                      }
                    >
                      {nombre}
                    </button>
                  )}
                  <span className="text-muted-foreground"> · {detalle}</span>
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
