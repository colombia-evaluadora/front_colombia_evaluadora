import { useState, type ReactNode } from "react"
import { Link, useNavigate } from "@tanstack/react-router"

import { TableScreen, TableScreenBody, TableScreenHeader, TableScreenTitle } from "@/components/layout/table-screen"
import { SearchQueryBar } from "@/components/search/search-query-bar"
import { CaretDownIcon, CaretRightIcon, LifebuoyIcon } from "@/components/ui/icons"
import { paths } from "@/config/paths"
import { cn } from "@/lib/utils"
import type { ModuloAyuda } from "@/features/ayuda/lib/manuales"

/** Aviso de soporte de la Sección 13.7: a quién acudir si la ayuda no resuelve. */
export const SOPORTE = "¿No encontró su respuesta? Consulte al Administrador del establecimiento."

/** Cabecera común: «Ayuda» y la búsqueda a la derecha (Enter busca en todo lo que el perfil puede ver). */
export function AyudaPantalla({
  consulta = "",
  onConsulta,
  children,
}: {
  consulta?: string
  /** En el inicio la búsqueda es en vivo; en las demás, al pulsar Enter. */
  onConsulta?: (q: string) => void
  children: ReactNode
}) {
  const navigate = useNavigate()
  const [texto, setTexto] = useState(consulta)
  const buscar = (q: string) => navigate({ to: paths.app.ayuda.getHref(), search: q.trim() ? { q: q.trim() } : {} })
  return (
    <TableScreen>
      <TableScreenHeader>
        <TableScreenTitle
          action={
            <form
              role="search"
              className="w-full sm:w-72"
              onSubmit={(e) => {
                e.preventDefault()
                buscar(texto)
              }}
            >
              <SearchQueryBar
                id="buscar-ayuda"
                label="Buscar en la ayuda"
                placeholder="Buscar"
                value={texto}
                onValueChange={(v) => {
                  setTexto(v)
                  onConsulta?.(v)
                }}
                onClearAll={() => {
                  setTexto("")
                  onConsulta?.("")
                }}
                activeFilterCount={0}
              />
            </form>
          }
        >
          Ayuda
        </TableScreenTitle>
      </TableScreenHeader>
      <TableScreenBody contentClassName="flex flex-col gap-4">{children}</TableScreenBody>
    </TableScreen>
  )
}

/** Árbol de contenido: módulos del perfil; el actual abierto y el artículo actual marcado. */
export function ArbolAyuda({
  modulos,
  moduloActual,
  articuloActual,
}: {
  modulos: ModuloAyuda[]
  moduloActual: string
  articuloActual?: string
}) {
  const [abiertos, setAbiertos] = useState<Set<string>>(() => new Set([moduloActual]))
  const alternar = (slug: string) =>
    setAbiertos((prev) => {
      const s = new Set(prev)
      if (s.has(slug)) s.delete(slug)
      else s.add(slug)
      return s
    })
  return (
    <nav aria-label="Contenido de la ayuda" className="flex flex-col gap-0.5 text-sm">
      {modulos.map((m) => {
        const abierto = abiertos.has(m.slug)
        return (
          <div key={m.slug}>
            <button
              type="button"
              aria-expanded={abierto}
              onClick={() => alternar(m.slug)}
              className="flex w-full items-center gap-1.5 rounded-md px-2 py-1.5 text-left font-medium hover:bg-muted"
            >
              {abierto ? <CaretDownIcon className="size-4 shrink-0" /> : <CaretRightIcon className="size-4 shrink-0" />}
              {m.nombre}
            </button>
            {abierto && (
              <ul className="ml-6 flex flex-col gap-0.5 py-0.5">
                {m.sinManual ? (
                  <li>
                    <Link
                      to={paths.app.ayudaModulo.getHref(m.slug)}
                      className={cn(
                        "block rounded-md px-2 py-1 hover:bg-muted",
                        m.slug === moduloActual && !articuloActual && "bg-blue-22 font-medium text-primary",
                      )}
                    >
                      Ayuda no disponible aún
                    </Link>
                  </li>
                ) : (
                  m.articulos.map((a) => {
                    const actual = m.slug === moduloActual && a.slug === articuloActual
                    return (
                      <li key={a.slug}>
                        <Link
                          to={paths.app.ayudaArticulo.getHref(m.slug, a.slug)}
                          aria-current={actual ? "page" : undefined}
                          className={cn(
                            "block rounded-md px-2 py-1 hover:bg-muted",
                            actual && "bg-blue-22 font-medium text-primary",
                          )}
                        >
                          {a.titulo}
                        </Link>
                      </li>
                    )
                  })
                )}
              </ul>
            )}
          </div>
        )
      })}
    </nav>
  )
}

/** Estado vacío de la ayuda (módulo sin manual o artículo que no está en el perfil). */
export function AyudaVacia({ titulo, texto = SOPORTE }: { titulo: string; texto?: string }) {
  return (
    <div className="flex flex-col items-center gap-2 py-16 text-center">
      <LifebuoyIcon className="size-10 text-muted-foreground" />
      <p className="text-base font-semibold">{titulo}</p>
      <p className="max-w-sm text-sm text-muted-foreground">{texto}</p>
    </div>
  )
}
