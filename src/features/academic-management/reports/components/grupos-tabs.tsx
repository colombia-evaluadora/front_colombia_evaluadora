import * as React from "react"

import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover"
import { ControlPointIcon, XIcon } from "@/components/ui/icons"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

import type { GrupoPeriodo } from "@/features/academic-management/reports/api/types"
import { MAX_GRUPOS_ABIERTOS } from "@/features/academic-management/reports/hooks/use-informe-contexto"

// Sin recuadro: buscador, botones y tabla van sueltos bajo las pestañas, como en el resto de las pantallas.
const PANEL_CLASS = "pt-4"

interface GruposTabsProps {
  gruposAbiertos: GrupoPeriodo[]
  gruposDisponibles: GrupoPeriodo[]
  activeTab: string
  topeAlcanzado: boolean
  onTabChange: (grupoId: number) => void
  onCerrar: (grupoId: number) => void
  onAgregar: (grupoId: number) => void
  /** Contenido del grupo; solo se pide para la pestaña activa. */
  children: (grupo: GrupoPeriodo) => React.ReactNode
}

/** Pestañas de grados/grupos abiertos, con cerrar y el selector «Agregar grado/grupo». */
export function GruposTabs({
  gruposAbiertos,
  gruposDisponibles,
  activeTab,
  topeAlcanzado,
  onTabChange,
  onCerrar,
  onAgregar,
  children,
}: GruposTabsProps) {
  const [agregarAbierto, setAgregarAbierto] = React.useState(false)
  return (
    <Tabs value={activeTab} onValueChange={(value) => onTabChange(Number(value))}>
      <TabsList>
        {gruposAbiertos.map((grupo) => (
          <TabsTrigger key={grupo.grupoId} value={String(grupo.grupoId)}>
            <span className="truncate">{grupo.grupoEtiqueta}</span>
            {gruposAbiertos.length > 1 && (
              <span
                role="button"
                tabIndex={0}
                aria-label={`Cerrar pestaña ${grupo.grupoEtiqueta}`}
                className="ml-2 inline-flex size-4 shrink-0 items-center justify-center rounded-sm text-muted-foreground hover:bg-muted hover:text-foreground"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation()
                  onCerrar(grupo.grupoId)
                }}
                onKeyDown={(e) => {
                  if (e.key !== "Enter" && e.key !== " ") return
                  e.preventDefault()
                  e.stopPropagation()
                  onCerrar(grupo.grupoId)
                }}
              >
                <XIcon className="size-3" />
              </span>
            )}
          </TabsTrigger>
        ))}
        <Popover open={agregarAbierto} onOpenChange={setAgregarAbierto}>
          <PopoverTrigger
            render={
              <button
                type="button"
                className="flex w-10 shrink-0 items-center justify-center border-l border-border text-muted-foreground hover:bg-muted/40 hover:text-foreground"
                aria-label="Agregar grado/grupo"
              />
            }
          >
            <ControlPointIcon />
          </PopoverTrigger>
          <PopoverContent align="start" className="w-64">
            <PopoverClose aria-label="Cerrar">
              <XIcon className="size-4" />
            </PopoverClose>
            <PopoverHeader className="pr-6">
              <PopoverTitle className="text-sm normal-case">Agregar grado/grupo</PopoverTitle>
            </PopoverHeader>
            {topeAlcanzado ? (
              <PopoverDescription className="text-xs">
                Llegaste al máximo de {MAX_GRUPOS_ABIERTOS} pestañas. Cierra alguna para abrir otra.
              </PopoverDescription>
            ) : gruposDisponibles.length === 0 ? (
              <PopoverDescription className="text-xs">
                Ya agregaste todos los grados/grupos disponibles.
              </PopoverDescription>
            ) : (
              <div className="flex max-h-72 flex-col gap-1 overflow-y-auto">
                {gruposDisponibles.map((grupo) => (
                  <button
                    key={grupo.grupoId}
                    type="button"
                    onClick={() => onAgregar(grupo.grupoId)}
                    className="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-sm hover:bg-muted/40"
                  >
                    {grupo.grupoEtiqueta}
                    <ControlPointIcon className="size-3.5 text-muted-foreground" />
                  </button>
                ))}
              </div>
            )}
          </PopoverContent>
        </Popover>
      </TabsList>
      {gruposAbiertos.map((grupo) => (
        <TabsContent key={grupo.grupoId} value={String(grupo.grupoId)} className={PANEL_CLASS}>
          {String(grupo.grupoId) === activeTab && children(grupo)}
        </TabsContent>
      ))}
    </Tabs>
  )
}
