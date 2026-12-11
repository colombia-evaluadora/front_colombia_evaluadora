import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ArrowRightIcon, InfoIcon, XIcon } from "@/components/ui/icons"
import {
  PopoverClose,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
} from "@/components/ui/popover"
import { cn } from "@/lib/utils"

export interface DestinoPlanilla {
  grupoId: number
  asignaturaId: number
  periodoId: number
  /** "601 / Matemáticas / Segundo periodo": el filtro que muestra la planilla. */
  etiqueta?: string
}

interface BannerProps {
  color: "destructive" | "orange"
  titulo: string
  descripcion: string
  children: React.ReactNode
}

const BANNER_COLOR_CLASSES: Record<BannerProps["color"], string> = {
  destructive: "border-red-stroke bg-red-22 text-red",
  orange: "border-orange-stroke bg-orange-22 text-orange",
}

export function Banner({ color, titulo, descripcion, children }: BannerProps) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-wrap items-center justify-between gap-3 rounded-md border px-4 py-3",
        BANNER_COLOR_CLASSES[color],
      )}
    >
      <div className="flex items-start gap-2.5">
        <InfoIcon className="mt-0.5 size-4.5 shrink-0" />
        <div>
          <p className="text-sm font-semibold text-foreground">{titulo}</p>
          <p className="text-sm text-muted-foreground">{descripcion}</p>
        </div>
      </div>
      {children}
    </div>
  )
}

export interface FilaAlerta<T> {
  key: string
  docente: string
  asignatura: string
  grupo: string
  detalle: string
  destino: T
}

export function ListaAlerta<T>({
  titulo,
  descripcion,
  filas,
  onIr,
}: {
  titulo: string
  descripcion: string
  filas: FilaAlerta<T>[]
  onIr: (destino: T) => void
}) {
  return (
    <PopoverContent align="end" className="w-96">
      <PopoverClose aria-label="Cerrar">
        <XIcon className="size-4" />
      </PopoverClose>
      <PopoverHeader className="pr-6">
        <PopoverTitle className="text-base normal-case">{titulo}</PopoverTitle>
        <PopoverDescription className="text-xs">{descripcion}</PopoverDescription>
      </PopoverHeader>

      <div className="flex max-h-80 flex-col gap-2 overflow-y-auto">
        {filas.map((fila) => (
          <div key={fila.key} className="flex items-center gap-2.5 rounded-md border border-border p-2">
            <Avatar size="sm">
              <AvatarFallback>{fila.docente.charAt(0)}</AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-primary">{fila.docente}</p>
              <p className="truncate text-xs text-muted-foreground">
                {fila.asignatura} · {fila.detalle}
              </p>
            </div>
            <Badge variant="soft" color="neutral">
              {fila.grupo}
            </Badge>
            <Button
              type="button"
              variant="outline"
              color="primary"
              size="xs"
              onClick={() => onIr(fila.destino)}
            >
              Ir
              <ArrowRightIcon data-icon="inline-end" />
            </Button>
          </div>
        ))}
      </div>
    </PopoverContent>
  )
}
