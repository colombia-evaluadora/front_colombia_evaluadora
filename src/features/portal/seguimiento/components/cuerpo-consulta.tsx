import type { ReactNode } from "react"
import type { UseQueryResult } from "@tanstack/react-query"

import { OfflineEmptyState } from "@/components/offline/offline-empty-state"
import { Skeleton } from "@/components/ui/skeleton"
import { getErrorMessage } from "@/lib/api-client"
import { Aviso } from "@/features/coverage/inscripcion-reservas/components/reserva-ui"

/** Cargando, error (el mensaje del back) o sin conexión; con datos, los entrega ya resueltos. */
export function CuerpoConsulta<T>({
  query,
  children,
}: {
  query: Pick<UseQueryResult<T>, "data" | "isPending" | "error" | "refetch">
  children: (datos: T) => ReactNode
}) {
  if (query.isPending) {
    return (
      <>
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-40 w-full" />
      </>
    )
  }
  if (query.error || query.data == null) {
    const sinRed = typeof navigator !== "undefined" && !navigator.onLine
    return sinRed ? (
      <OfflineEmptyState onRetry={() => query.refetch()} />
    ) : (
      <Aviso tono="warning">
        {query.error ? getErrorMessage(query.error) : "No se encontró información del estudiante."}
      </Aviso>
    )
  }
  return <>{children(query.data)}</>
}
