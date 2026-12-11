import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { LoadingLabel } from "@/components/offline/loading-label"
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { EyeSlashIcon, XIcon } from "@/components/ui/icons"
import { getErrorMessage } from "@/lib/api-client"

import { useParticipacionesEstudianteQuery } from "@/features/planeador/api/query/use-participaciones-estudiante-query"
import type { Participacion } from "@/features/planeador/api/types/registro-resultados"

interface SheetParticipacionesEstudianteProps {
  estudiante: { id: number; nombre: string } | null
  onCerrar: () => void
}

function fechaHora(valor: string): string {
  const fecha = new Date(valor)
  return Number.isNaN(fecha.getTime()) ? valor : fecha.toLocaleString("es-CO", { dateStyle: "short", timeStyle: "short" })
}

/** A.2.REG.13: participaciones del estudiante en el chat y el foro de la actividad, de solo lectura. */
export function SheetParticipacionesEstudiante({ estudiante, onCerrar }: SheetParticipacionesEstudianteProps) {
  const { data = [], isPending, isError, error } = useParticipacionesEstudianteQuery(estudiante?.id)

  return (
    <Sheet open={estudiante != null} onOpenChange={(next) => !next && onCerrar()}>
      <SheetContent className="gap-0 p-0" showCloseButton={false}>
        <SheetHeader className="border-b p-4">
          <SheetTitle>Participaciones de {estudiante?.nombre}</SheetTitle>
          <SheetDescription>Apoyo para evaluar: no genera ninguna nota.</SheetDescription>
        </SheetHeader>
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-4">
          {isPending ? (
            <div className="text-muted-foreground text-sm">
              <LoadingLabel>Cargando participaciones…</LoadingLabel>
            </div>
          ) : isError ? (
            <p className="text-red text-sm">{getErrorMessage(error)}</p>
          ) : data.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              {estudiante?.nombre} no tiene participaciones en el chat ni en el foro de esta actividad.
            </p>
          ) : (
            data.map((p) => <ItemParticipacion key={p.id} participacion={p} />)
          )}
        </div>
        <SheetFooter className="border-t p-4">
          <Button variant="outline" color="neutral" onClick={onCerrar}>
            <XIcon data-icon="inline-start" />
            Cerrar
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}

function ItemParticipacion({ participacion: p }: { participacion: Participacion }) {
  return (
    <article className="flex flex-col gap-1.5 rounded-md border p-3">
      <header className="flex flex-wrap items-center gap-2 text-xs">
        <Badge variant="soft" color={p.origen === "FORO" ? "info" : "neutral"}>
          {p.origen === "FORO" ? "Foro" : "Chat"}
        </Badge>
        {p.origen === "FORO" && p.tema && <span className="font-semibold [overflow-wrap:anywhere]">{p.tema}</span>}
        <time className="text-muted-foreground ml-auto" dateTime={p.creadoEn}>
          {fechaHora(p.creadoEn)}
        </time>
      </header>
      {p.oculto ? (
        <p className="text-muted-foreground flex items-center gap-1.5 text-sm italic">
          <EyeSlashIcon className="size-4" />
          Oculta por el moderador
        </p>
      ) : (
        <p className="text-sm whitespace-pre-wrap [overflow-wrap:anywhere]">{p.contenido}</p>
      )}
    </article>
  )
}
