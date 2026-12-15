import * as React from "react"
import { addMonths } from "date-fns"

import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { CaretLeftIcon, CaretRightIcon } from "@/components/ui/icons"
import { ACTIONS_BUTTON_HOVER_CLASS } from "@/components/table-row-actions"

interface AsistenciaMonthDayPickerProps {
  selected: Date
  onSelect: (date: Date) => void
}

/** «Marzo de 2027». */
function tituloMes(fecha: Date): string {
  const texto = fecha.toLocaleDateString("es-CO", { month: "long", year: "numeric" })
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

/** Flechas de mes anterior y siguiente y el título del mes, que abre el calendario para saltar a otra fecha. */
export function AsistenciaMonthDayPicker({ selected, onSelect }: AsistenciaMonthDayPickerProps) {
  const [open, setOpen] = React.useState(false)

  return (
    <div className="flex items-center gap-1">
      <div className={`flex items-center ${ACTIONS_BUTTON_HOVER_CLASS}`}>
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                color="neutral"
                size="icon-sm"
                aria-label="Mes anterior"
                onClick={() => onSelect(addMonths(selected, -1))}
              />
            }
          >
            <CaretLeftIcon />
          </TooltipTrigger>
          <TooltipContent>Mes anterior</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                color="neutral"
                size="icon-sm"
                aria-label="Mes siguiente"
                onClick={() => onSelect(addMonths(selected, 1))}
              />
            }
          >
            <CaretRightIcon />
          </TooltipTrigger>
          <TooltipContent>Mes siguiente</TooltipContent>
        </Tooltip>
      </div>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          render={
            <Button type="button" variant="ghost" color="neutral" size="sm" className="px-2 text-lg font-bold" />
          }
        >
          {tituloMes(selected)}
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0">
          <Calendar
            mode="single"
            selected={selected}
            month={selected}
            onSelect={(date: Date | undefined) => {
              if (!date) return
              onSelect(date)
              setOpen(false)
            }}
          />
        </PopoverContent>
      </Popover>
    </div>
  )
}
