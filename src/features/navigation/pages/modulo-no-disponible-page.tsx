import { Link } from "@tanstack/react-router"

import { Button } from "@/components/ui/button"
import { HouseIcon, ProhibitIcon } from "@/components/ui/icons"
import { paths } from "@/config/paths"

/** S.15.MOD.1: alguien abrió la dirección de una vista de un módulo que la licencia no incluye (Regla 57). */
export function ModuloNoDisponiblePage() {
  return (
    <section className="flex flex-1 flex-col items-center justify-center gap-3 rounded-lg border border-border bg-card p-10 text-center text-card-foreground">
      <ProhibitIcon aria-hidden className="size-10 text-muted-foreground" />
      <h1 className="font-heading text-2xl font-semibold">Módulo no disponible</h1>
      <p className="max-w-md text-muted-foreground">
        Este módulo no está incluido en la licencia de esta instalación. Consulte al Administrador.
      </p>
      <Button size="sm" render={<Link to={paths.app.root.getHref()} />} nativeButton={false} className="mt-2">
        <HouseIcon data-icon="inline-start" />
        Ir al Inicio
      </Button>
    </section>
  )
}
