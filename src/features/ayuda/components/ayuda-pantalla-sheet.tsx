import { useState } from "react"
import { Link, useRouterState } from "@tanstack/react-router"

import { Button } from "@/components/ui/button"
import { ArrowSquareOutIcon, QuestionIcon } from "@/components/ui/icons"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { paths } from "@/config/paths"
import { MarkdownAyuda } from "@/features/ayuda/components/markdown-ayuda"
import { SOPORTE } from "@/features/ayuda/components/ayuda-layout"
import { useModulosAyuda } from "@/features/ayuda/hooks/use-modulos-ayuda"
import { articuloDePantalla } from "@/features/ayuda/lib/manuales"

/**
 * S.8.AYU.1c: el ícono ? de la cabecera abre a la derecha el artículo del tema donde está la persona, con «Abrir en
 * el centro de ayuda». Al cerrarlo sigue donde estaba (el panel no navega).
 */
export function AyudaPantallaSheet() {
  const [open, setOpen] = useState(false)
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const { modulos } = useModulosAyuda()
  // En el propio centro de ayuda el panel no aporta: el ícono lleva a su inicio.
  const enAyuda = pathname === paths.app.ayuda.getHref() || pathname.startsWith(`${paths.app.ayuda.getHref()}/`)
  const articulo = open ? articuloDePantalla(modulos, pathname) : null

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <Tooltip>
        <TooltipTrigger
          render={
            enAyuda ? (
              <Button variant="ghost" size="icon" color="neutral" nativeButton={false} render={<Link to={paths.app.ayuda.getHref()} />} />
            ) : (
              <SheetTrigger render={<Button variant="ghost" size="icon" color="neutral" />} />
            )
          }
        >
          <QuestionIcon className="size-5" />
          <span className="sr-only">Ayuda de esta pantalla</span>
        </TooltipTrigger>
        <TooltipContent>Ayuda de esta pantalla</TooltipContent>
      </Tooltip>
      <SheetContent side="right" className="flex w-full flex-col gap-0 sm:max-w-md">
        <SheetHeader className="border-b">
          <SheetTitle>{articulo ? `Ayuda: ${articulo.titulo}` : "Ayuda de esta pantalla"}</SheetTitle>
          <SheetDescription>
            {articulo ? `${articulo.modulo} › ${articulo.titulo}` : "Esta pantalla aún no tiene un artículo propio."}
          </SheetDescription>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto p-4">
          {articulo ? <MarkdownAyuda texto={articulo.cuerpo} /> : <p className="text-sm text-muted-foreground">{SOPORTE}</p>}
        </div>
        <div className="border-t p-4">
          <Button
            size="sm"
            variant="outline"
            color="neutral"
            nativeButton={false}
            onClick={() => setOpen(false)}
            render={
              <Link
                to={articulo ? paths.app.ayudaArticulo.getHref(articulo.moduloSlug, articulo.slug) : paths.app.ayuda.getHref()}
              />
            }
          >
            <ArrowSquareOutIcon data-icon="inline-start" />
            Abrir en el centro de ayuda
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  )
}
