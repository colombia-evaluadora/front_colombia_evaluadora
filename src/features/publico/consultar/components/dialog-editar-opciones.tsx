import { useState } from "react"

import { ACTIONS_BUTTON_HOVER_CLASS } from "@/components/table-row-actions"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { ArrowDownIcon, ArrowUpIcon, CheckIcon, TrashIcon, XIcon } from "@/components/ui/icons"
import { Spinner } from "@/components/ui/spinner"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

import type { InscripcionConsulta, OpcionConsulta } from "@/features/publico/consultar/datos-demo"
import { lugarDe, opcionesEditables } from "@/features/publico/consultar/utils"

function BotonIcono({
  label,
  destructivo,
  disabled,
  onClick,
  children,
}: {
  label: string
  destructivo?: boolean
  disabled?: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            color={destructivo ? "destructive" : "neutral"}
            size="icon-sm"
            aria-label={label}
            disabled={disabled}
            onClick={onClick}
          />
        }
      >
        {children}
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}

/**
 * Editar (U.3.EST.1a): quitar y reordenar las opciones antes del sorteo. Debe quedar al menos una; agregar es Ampliar.
 * Guardar se habilita solo con un cambio (CLAUDE.md §13).
 */
export function DialogEditarOpciones({
  insc,
  trabajando,
  onClose,
  onGuardar,
}: {
  insc: InscripcionConsulta
  trabajando: boolean
  onClose: () => void
  onGuardar: (opciones: { periodo: number; grado: number }[]) => void
}) {
  const [inicial] = useState(() => opcionesEditables(insc))
  const [lista, setLista] = useState<OpcionConsulta[]>(inicial)
  const huboCambios = lista.map((o) => o.id).join() !== inicial.map((o) => o.id).join()

  const mover = (i: number, delta: number) => {
    const nueva = [...lista]
    ;[nueva[i], nueva[i + delta]] = [nueva[i + delta], nueva[i]]
    setLista(nueva)
  }

  return (
    <Dialog open onOpenChange={(next) => !next && !trabajando && onClose()}>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>Editar opciones de la inscripción {insc.numero}</DialogTitle>
          <DialogDescription>
            Cambie el orden de preferencia o quite opciones. Al menos una debe quedar; para agregar use Ampliar
            inscripción.
          </DialogDescription>
        </DialogHeader>

        <ol className="flex flex-col divide-y rounded-md border">
          {lista.map((o, i) => (
            <li key={o.id} className="flex items-center gap-3 px-3 py-2 text-sm">
              <span className="text-muted-foreground w-5 text-center tabular-nums">{i + 1}</span>
              <span className="min-w-0 flex-1">{lugarDe(o)}</span>
              <span className={`flex items-center gap-1 ${ACTIONS_BUTTON_HOVER_CLASS}`}>
                <BotonIcono label="Subir" disabled={i === 0 || trabajando} onClick={() => mover(i, -1)}>
                  <ArrowUpIcon />
                </BotonIcono>
                <BotonIcono label="Bajar" disabled={i === lista.length - 1 || trabajando} onClick={() => mover(i, 1)}>
                  <ArrowDownIcon />
                </BotonIcono>
                <BotonIcono
                  label="Quitar"
                  destructivo
                  disabled={lista.length === 1 || trabajando}
                  onClick={() => setLista(lista.filter((x) => x.id !== o.id))}
                >
                  <TrashIcon />
                </BotonIcono>
              </span>
            </li>
          ))}
        </ol>

        <DialogFooter>
          <Button variant="outline" color="neutral" disabled={trabajando} onClick={huboCambios ? () => setLista(inicial) : onClose}>
            <XIcon data-icon="inline-start" />
            {huboCambios ? "Cancelar" : "Cerrar"}
          </Button>
          <Button
            disabled={!huboCambios || trabajando}
            onClick={() => onGuardar(lista.map((o) => ({ periodo: o.periodoId!, grado: o.gradoId! })))}
          >
            {trabajando ? <Spinner data-icon="inline-start" /> : <CheckIcon data-icon="inline-start" />}
            Guardar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
