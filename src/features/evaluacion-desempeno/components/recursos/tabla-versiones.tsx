"use no memo"

import type { ColumnDef } from "@tanstack/react-table"

import { Badge } from "@/components/ui/badge"

import type { VersionValoracion } from "@/features/evaluacion-desempeno/api/types"
import { TablaFicha } from "@/features/evaluacion-desempeno/components/ficha/tabla-ficha"
import { useLista } from "@/features/evaluacion-desempeno/hooks/use-lista"
import { decimales, fecha } from "@/features/evaluacion-desempeno/lib/formato"

const ORIGEN: Record<VersionValoracion["origen"], string> = { REGISTRADA: "Valoración registrada", AJUSTADA: "Ajustada por el recurso" }

const numero = (texto: string) => <span className="block text-center tabular-nums">{texto}</span>

/**
 * Versiones de la valoración (D.3.REC.5; Regla 19): una fila por versión, de la más reciente a la primera, con la
 * calificación de cada valoración del ciclo (un decimal), la final y el nivel; la vigente lleva la marca «Vigente».
 * Solo la reciben quien resolvió el recurso y el evaluado (Regla 3).
 */
export function TablaVersiones({ versiones }: { versiones: VersionValoracion[] }) {
  const niveles = useLista("ED_NIVEL_DESEMPENO")
  const valoraciones = versiones[0]?.valoraciones ?? []
  const columnas: ColumnDef<VersionValoracion>[] = [
    {
      id: "version",
      accessorKey: "version",
      header: "Versión",
      meta: { label: "Versión" },
      enableSorting: false,
      cell: ({ row }) => (
        <div className="flex flex-col items-start gap-1">
          <span>Versión {row.original.version}</span>
          {row.original.vigente ? (
            <Badge variant="soft" color="success">
              Vigente
            </Badge>
          ) : null}
        </div>
      ),
    },
    {
      id: "origen",
      accessorKey: "origen",
      header: "Origen",
      meta: { label: "Origen" },
      enableSorting: false,
      cell: ({ row }) => ORIGEN[row.original.origen],
    },
    {
      id: "fecha",
      accessorKey: "fecha",
      header: "Fecha",
      meta: { label: "Fecha" },
      enableSorting: false,
      cell: ({ row }) => <span className="tabular-nums">{fecha(row.original.fecha)}</span>,
    },
    ...valoraciones.map(
      (v, i) =>
        ({
          id: `valoracion-${i}`,
          accessorFn: (x) => x.valoraciones[i]?.calificacion ?? null,
          header: () => numero(`${v.nombre} · ${v.peso} %`),
          meta: { label: `${v.nombre} · ${v.peso} %` },
          enableSorting: false,
          cell: ({ row }) => numero(decimales(row.original.valoraciones[i]?.calificacion, 1)),
        }) satisfies ColumnDef<VersionValoracion>,
    ),
    {
      id: "final",
      accessorKey: "calificacionFinal",
      header: () => numero("Calificación final"),
      meta: { label: "Calificación final" },
      enableSorting: false,
      cell: ({ row }) => numero(row.original.calificacionFinal == null ? "—" : String(row.original.calificacionFinal)),
    },
    {
      id: "nivel",
      accessorKey: "nivel",
      header: "Nivel",
      meta: { label: "Nivel" },
      enableSorting: false,
      cell: ({ row }) => niveles.etiqueta(row.original.nivel),
    },
  ]
  return (
    <TablaFicha
      columnas={columnas}
      datos={versiones}
      getRowId={(v) => String(v.version)}
      storageKey="desempeno-recurso-versiones-column-visibility"
      isPending={false}
      onRetry={() => {}}
      vacio="Sin versiones."
    />
  )
}
