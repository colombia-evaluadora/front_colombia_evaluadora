import type { ReactNode } from "react"

import { Button } from "@/components/ui/button"
import { ArrowCounterClockwiseIcon } from "@/components/ui/icons"
import { Skeleton } from "@/components/ui/skeleton"
import { TituloConAyuda } from "@/components/titulo-con-ayuda"
import { getErrorMessage } from "@/lib/api-client"

interface Props {
  titulo: string
  ayuda: string
  pending: boolean
  error: unknown
  onRetry: () => void
  /** Texto de la derecha del título (p. ej. «12 estudiantes»). */
  nota?: ReactNode
  children: ReactNode
}

/** Marco común de los bloques de «En el tiempo»: título con ⓘ, y los estados de carga y error. */
export function BloqueTiempo({ titulo, ayuda, pending, error, onRetry, nota, children }: Props) {
  return (
    <section className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">
          <TituloConAyuda titulo={titulo} ayuda={ayuda} />
        </h3>
        {nota && <span className="text-xs text-muted-foreground">{nota}</span>}
      </header>
      {pending ? (
        <Skeleton className="h-48 w-full" />
      ) : error ? (
        <div className="flex flex-wrap items-center gap-3 text-sm text-red" role="alert">
          <span>{getErrorMessage(error)}</span>
          <Button size="sm" variant="outline" color="neutral" type="button" onClick={onRetry}>
            <ArrowCounterClockwiseIcon data-icon="inline-start" />
            Reintentar
          </Button>
        </div>
      ) : (
        children
      )}
    </section>
  )
}
