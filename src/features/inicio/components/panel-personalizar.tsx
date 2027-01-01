import { useState } from "react"

import { EstadoVacio } from "@/components/estado-vacio"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { useNotify } from "@/components/notice/notice-context"
import { ACTIONS_BUTTON_HOVER_CLASS } from "@/components/table-row-actions"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  ArrowCounterClockwiseIcon,
  CaretDownIcon,
  CaretUpIcon,
  DotsSixVerticalIcon,
  FloppyDiskIcon,
  LockIcon,
  ControlPointIcon,
  XIcon,
} from "@/components/ui/icons"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useArrastrarFilas } from "@/hooks/use-arrastrar-filas"
import { SOMBRA_DESPLAZADO_CLASS, useSombraDesplazamiento } from "@/hooks/use-sombra-desplazamiento"
import { cn } from "@/lib/utils"

import { useGuardarPersonalizacion, useRestablecerPersonalizacion } from "@/features/inicio/api/mutations/personalizacion"
import { usePersonalizacionQuery } from "@/features/inicio/api/query/use-personalizacion-query"
import type { TarjetaPersonalizable } from "@/features/inicio/api/types/inicio"
import {
  aGuardar,
  agregar,
  descartar,
  estadoInicial,
  hayCambios,
  mover,
  quitar,
  type EstadoPersonalizar,
  type ListaPersonalizar,
} from "@/features/inicio/lib/personalizar"

function BotonIcono({ texto, onClick, disabled, children }: { texto: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={<Button type="button" variant="ghost" color="neutral" size="icon-sm" aria-label={texto} disabled={disabled} onClick={onClick} />}
      >
        {children}
      </TooltipTrigger>
      <TooltipContent>{texto}</TooltipContent>
    </Tooltip>
  )
}

interface ListaOrdenableProps {
  items: TarjetaPersonalizable[]
  onMover: (desde: number, hasta: number) => void
  accion: (t: TarjetaPersonalizable) => React.ReactNode
}

/** Lista que se reordena con el asa ⋮⋮ (mouse) o con Subir y Bajar (teclado), desactivados en los extremos. */
function ListaOrdenable({ items, onMover, accion }: ListaOrdenableProps) {
  const arrastre = useArrastrarFilas((desde, hasta) => onMover(desde, hasta), { unidad: (asa) => asa.closest("li") })
  return (
    <ul className="divide-y divide-border [&_[data-arrastrando]]:relative [&_[data-arrastrando]]:z-10 [&_[data-arrastrando]]:bg-popover [&_[data-arrastrando]]:shadow-lg">
      {items.map((t, i) => (
        <li key={t.codigo} className={`flex items-center gap-2 py-1.5 ${ACTIONS_BUTTON_HOVER_CLASS}`}>
          <span
            {...arrastre}
            aria-hidden="true"
            className="cursor-grab touch-none text-muted-foreground hover:text-foreground active:cursor-grabbing"
          >
            <DotsSixVerticalIcon className="size-5" />
          </span>
          <span className="min-w-0 flex-1 text-sm">{t.titulo}</span>
          <BotonIcono texto={`Subir ${t.titulo}`} disabled={i === 0} onClick={() => onMover(i, i - 1)}>
            <CaretUpIcon />
          </BotonIcono>
          <BotonIcono texto={`Bajar ${t.titulo}`} disabled={i === items.length - 1} onClick={() => onMover(i, i + 1)}>
            <CaretDownIcon />
          </BotonIcono>
          {accion(t)}
        </li>
      ))}
    </ul>
  )
}

function Seccion({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-1">
      <h3 className="text-sm font-semibold">{titulo}</h3>
      {children}
    </section>
  )
}

/** Cuerpo del panel con el catálogo ya cargado: el estado arranca de lo guardado cada vez que se abre. */
function ContenidoPersonalizar({ catalogo, onCerrar }: { catalogo: TarjetaPersonalizable[]; onCerrar: () => void }) {
  const { notify } = useNotify()
  const [inicial] = useState(() => estadoInicial(catalogo))
  const [estado, setEstado] = useState<EstadoPersonalizar>(inicial)
  const [error, setError] = useState<unknown>(null)
  const cambios = hayCambios(estado, inicial)

  const guardar = useGuardarPersonalizacion({
    mutationConfig: {
      onSuccess: () => {
        notify("Se guardó su inicio.")
        onCerrar()
      },
      onError: setError,
    },
  })
  const restablecer = useRestablecerPersonalizacion({
    mutationConfig: {
      onSuccess: () => {
        notify("Se restableció su inicio.")
        onCerrar()
      },
      onError: setError,
    },
  })
  const ocupado = guardar.isPending || restablecer.isPending
  const sombra = useSombraDesplazamiento()
  const moverEn = (lista: ListaPersonalizar) => (desde: number, hasta: number) => setEstado((e) => mover(e, lista, desde, hasta))

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Acciones arriba, bajo el título (prototipo H.1.ADM.1a): Restablecer y Cancelar/Cerrar secundarios, Guardar
          primario al final y deshabilitado hasta el primer cambio. */}
      <div data-desplazado={sombra.desplazado} className={cn("flex flex-wrap items-center gap-2 border-b border-border bg-popover px-4 pb-3 sm:px-8", SOMBRA_DESPLAZADO_CLASS)}>
        <Button type="button" variant="outline" color="neutral" size="sm" disabled={ocupado} onClick={() => restablecer.mutate(undefined)}>
          <ArrowCounterClockwiseIcon data-icon="inline-start" />
          Restablecer
        </Button>
        <span className="ml-auto" />
        <Button type="button" variant="outline" color="neutral" size="sm" disabled={ocupado} onClick={onCerrar}>
          <XIcon data-icon="inline-start" />
          {cambios ? "Cancelar" : "Cerrar"}
        </Button>
        <Button
          type="button"
          color="primary"
          variant="fill"
          size="sm"
          disabled={!cambios || ocupado}
          onClick={() => {
            setError(null)
            guardar.mutate(aGuardar(estado))
          }}
        >
          <FloppyDiskIcon data-icon="inline-start" />
          Guardar
        </Button>
      </div>
      <ErrorNoticeBanner error={error} className="mx-4 mt-3 sm:mx-8" />

      <div onScroll={sombra.onScroll} className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-4 py-4 sm:px-8">
        <Seccion titulo="Requiere su atención">
          <ListaOrdenable
            items={estado.atencion}
            onMover={moverEn("atencion")}
            accion={() => (
              <Tooltip>
                <TooltipTrigger render={<span tabIndex={0} className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring" />}>
                  <LockIcon className="size-4" aria-label="Fija" />
                </TooltipTrigger>
                <TooltipContent>Se puede mover, pero no quitar</TooltipContent>
              </Tooltip>
            )}
          />
        </Seccion>

        <Seccion titulo="En mi inicio">
          {estado.enInicio.length === 0 ? (
            <EstadoVacio className="py-4">No tiene indicadores en su inicio. Agréguelos desde Disponibles.</EstadoVacio>
          ) : (
            <ListaOrdenable
              items={estado.enInicio}
              onMover={moverEn("enInicio")}
              accion={(t) => (
                <Button type="button" variant="outline" color="neutral" size="sm" onClick={() => setEstado((e) => quitar(e, t.codigo))}>
                  <XIcon data-icon="inline-start" />
                  Quitar
                </Button>
              )}
            />
          )}
        </Seccion>

        <Seccion titulo="Disponibles">
          {estado.disponibles.length === 0 ? (
            <EstadoVacio className="py-4">Todas las tarjetas están en su inicio.</EstadoVacio>
          ) : (
            <ul className="divide-y divide-border">
              {estado.disponibles.map((t) => (
                <li key={t.codigo} className="flex flex-wrap items-center gap-2 py-1.5">
                  <span className="min-w-0 flex-1 text-sm">{t.titulo}</span>
                  {t.nueva && (
                    <>
                      <Tooltip>
                        <TooltipTrigger render={<span tabIndex={0} className="rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" />}>
                          <Badge variant="soft" color="warning">
                            Nueva
                          </Badge>
                        </TooltipTrigger>
                        <TooltipContent>Tarjeta nueva, sin activar</TooltipContent>
                      </Tooltip>
                      <Button type="button" variant="outline" color="neutral" size="sm" onClick={() => setEstado((e) => descartar(e, t.codigo))}>
                        <XIcon data-icon="inline-start" />
                        Descartar
                      </Button>
                    </>
                  )}
                  <Button type="button" variant="outline" color="neutral" size="sm" onClick={() => setEstado((e) => agregar(e, t.codigo))}>
                    <ControlPointIcon data-icon="inline-start" />
                    Agregar
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </Seccion>
      </div>
    </div>
  )
}

/**
 * Panel lateral Personalizar el Inicio (Reglas 49 y 50; prototipos H.1.ADM.1a y H.1.ATE.1b). Es una preferencia de
 * la persona, guardada por persona y por rol en la base de datos: no pide permiso de guardado.
 */
export function PanelPersonalizar({ abierto, onAbiertoChange }: { abierto: boolean; onAbiertoChange: (v: boolean) => void }) {
  const catalogo = usePersonalizacionQuery({ enabled: abierto })
  return (
    <Sheet open={abierto} onOpenChange={onAbiertoChange}>
      <SheetContent side="right" className="w-full gap-0 data-[side=right]:max-sm:w-[90%] data-[side=right]:sm:max-w-xl">
        <SheetHeader className="max-sm:px-4 max-sm:pt-4 max-sm:pr-12 max-sm:pb-4">
          <SheetTitle>Personalizar el inicio</SheetTitle>
          <SheetDescription>Elija qué indicadores ve en su inicio y en qué orden.</SheetDescription>
        </SheetHeader>
        {catalogo.isError ? (
          <ErrorNoticeBanner
            error={catalogo.error}
            className="mx-4 sm:mx-8"
            action={{ label: "Reintentar", onClick: () => void catalogo.refetch() }}
          />
        ) : catalogo.data && !catalogo.isFetching ? (
          <ContenidoPersonalizar catalogo={catalogo.data} onCerrar={() => onAbiertoChange(false)} />
        ) : (
          <div className="flex flex-col gap-2 px-4 sm:px-8">
            {[0, 1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-9" />
            ))}
          </div>
        )}
      </SheetContent>
    </Sheet>
  )
}
