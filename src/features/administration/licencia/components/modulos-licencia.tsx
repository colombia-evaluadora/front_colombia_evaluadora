import { useState } from "react"

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Button } from "@/components/ui/button"
import { CheckIcon } from "@/components/ui/icons"

import type { ModuloLicencia } from "@/features/administration/licencia/api/types"

export function ModulosLicencia({ modulos }: { modulos: ModuloLicencia[] }) {
  const [abiertos, setAbiertos] = useState<string[]>(modulos.slice(0, 1).map((m) => m.codigo))
  const todosAbiertos = abiertos.length === modulos.length

  return (
    <div className="flex flex-col gap-3">
      <div className="flex justify-end">
        <Button
          variant="outline"
          color="neutral"
          size="sm"
          onClick={() => setAbiertos(todosAbiertos ? [] : modulos.map((m) => m.codigo))}
        >
          {todosAbiertos ? "Contraer todo" : "Expandir todo"}
        </Button>
      </div>
      <Accordion
        multiple
        value={abiertos}
        onValueChange={(v) => setAbiertos(v as string[])}
        className="gap-3"
      >
        {modulos.map((m) => (
          <AccordionItem key={m.codigo} value={m.codigo} className="rounded-md border">
            <AccordionTrigger className="px-4">
              <span className="flex items-baseline gap-2">
                <span className="font-semibold">{m.nombre}</span>
                <span className="text-xs text-muted-foreground">
                  {m.submodulos.length} {m.submodulos.length === 1 ? "submódulo" : "submódulos"}
                </span>
              </span>
            </AccordionTrigger>
            <AccordionContent className="px-4">
              <ul className="grid gap-2 py-2 sm:grid-cols-2">
                {m.submodulos.map((s) => (
                  <li key={s.codigo} className="flex items-center gap-2 text-sm">
                    <CheckIcon aria-hidden className="size-4 text-green" />
                    {s.nombre}
                  </li>
                ))}
              </ul>
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  )
}
