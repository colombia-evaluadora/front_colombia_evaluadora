import { useEffect, useState } from "react"
import { Link, Navigate, useNavigate } from "@tanstack/react-router"

import { Button } from "@/components/ui/button"
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  BookOpenIcon,
  BuildingsIcon,
  ClockCounterClockwiseIcon,
  EyeIcon,
  FileTextIcon,
  GearIcon,
  GraduationCapIcon,
  LifebuoyIcon,
  MegaphoneIcon,
  ThumbsDownIcon,
  ThumbsUpIcon,
  UsersIcon,
  type Icon,
} from "@/components/ui/icons"
import { Skeleton } from "@/components/ui/skeleton"
import { paths } from "@/config/paths"
import { APP_VERSION } from "@/lib/app-version"
import { useUser } from "@/lib/auth"
import { ayudaArticuloRoute, ayudaModuloRoute, ayudaRoute } from "@/router"
import { ArbolAyuda, AyudaPantalla, AyudaVacia, SOPORTE } from "@/features/ayuda/components/ayuda-layout"
import { MarkdownAyuda } from "@/features/ayuda/components/markdown-ayuda"
import { useModulosAyuda } from "@/features/ayuda/hooks/use-modulos-ayuda"
import { buscarEnAyuda } from "@/features/ayuda/lib/busqueda"
import { pieDeVersion, type ModuloAyuda } from "@/features/ayuda/lib/manuales"
import { anotarReciente, leerRecientes } from "@/features/ayuda/lib/recientes"

/** Temas por tarjeta del inicio: los primeros del manual (no hay conteo de consultas). */
const TEMAS_POR_TARJETA = 3

/** Ícono de cada módulo en las tarjetas del inicio. */
const ICONO_MODULO: Record<string, Icon> = {
  "primeros-pasos": LifebuoyIcon,
  establecimiento: BuildingsIcon,
  "cobertura-educativa": UsersIcon,
  "gestion-academica": BookOpenIcon,
  "gestion-estudiantil": GraduationCapIcon,
  comunicaciones: MegaphoneIcon,
  "consultar-informacion": EyeIcon,
  "tramites-y-documentos": FileTextIcon,
  "administracion-del-sistema": GearIcon,
  bitacora: ClockCounterClockwiseIcon,
}

function Cargando() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {[0, 1, 2].map((i) => (
        <Skeleton key={i} className="h-36" />
      ))}
    </div>
  )
}

/** S.8.AYU.1 (inicio) y S.8.AYU.1b (resultados con `?q=`). */
export function AyudaInicioPage() {
  const { q = "" } = ayudaRoute.useSearch()
  const navigate = useNavigate({ from: ayudaRoute.fullPath })
  const { modulos, isPending } = useModulosAyuda()
  const { data: user } = useUser()
  const buscar = (v: string) => navigate({ search: v.trim() ? { q: v } : {}, replace: true })

  return (
    <AyudaPantalla consulta={q} onConsulta={buscar}>
      {isPending ? <Cargando /> : q.trim() ? <Resultados modulos={modulos} consulta={q} /> : <Inicio modulos={modulos} email={user?.email} />}
    </AyudaPantalla>
  )
}

function Inicio({ modulos, email }: { modulos: ModuloAyuda[]; email: string | undefined }) {
  const recientes = leerRecientes(email)
    .map((r) => {
      const m = modulos.find((x) => x.slug === r.modulo)
      const a = m?.articulos.find((x) => x.slug === r.articulo)
      return m && a ? { m, a } : null
    })
    .filter((r): r is NonNullable<typeof r> => r != null)
  // Sin manuales empaquetados en la versión (Sección 13.8, paso 2).
  if (!modulos.length) return <AyudaVacia titulo="Ayuda no disponible aún" />
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {modulos.map((m) => {
          const Icono = ICONO_MODULO[m.slug] ?? BookOpenIcon
          return (
            <section key={m.slug} className="flex flex-col gap-2 rounded-lg border p-4">
              <h2 className="flex items-center gap-2 text-sm font-semibold">
                <Icono className="size-4 text-primary" />
                {m.nombre}
              </h2>
              <ul className="flex flex-col gap-1 text-sm">
                {m.sinManual ? (
                  <li>
                    <Link to={paths.app.ayudaModulo.getHref(m.slug)} className="text-primary hover:underline">
                      Ayuda no disponible aún
                    </Link>
                  </li>
                ) : (
                  m.articulos.slice(0, TEMAS_POR_TARJETA).map((a) => (
                    <li key={a.slug}>
                      <Link to={paths.app.ayudaArticulo.getHref(m.slug, a.slug)} className="text-primary hover:underline">
                        {a.titulo}
                      </Link>
                    </li>
                  ))
                )}
              </ul>
            </section>
          )
        })}
      </div>
      {recientes.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-semibold">Lo que leyó hace poco</h2>
          <div className="flex flex-wrap gap-2">
            {recientes.map(({ m, a }) => (
              <Link
                key={`${m.slug}/${a.slug}`}
                to={paths.app.ayudaArticulo.getHref(m.slug, a.slug)}
                className="rounded-md border bg-muted/40 px-3 py-1.5 text-xs hover:bg-muted"
              >
                {m.nombre} › {a.titulo}
              </Link>
            ))}
          </div>
        </section>
      )}
    </>
  )
}

function Resultados({ modulos, consulta }: { modulos: ModuloAyuda[]; consulta: string }) {
  const resultados = buscarEnAyuda(modulos, consulta)
  if (!resultados.length) {
    return <AyudaVacia titulo={`Sin resultados para «${consulta.trim()}»`} />
  }
  return (
    <section className="flex flex-col gap-2">
      <p className="text-sm text-muted-foreground">
        {resultados.length} {resultados.length === 1 ? "resultado" : "resultados"} para «{consulta.trim()}»
      </p>
      <ul className="flex flex-col divide-y rounded-lg border">
        {resultados.map((r) => (
          <li key={`${r.articulo.moduloSlug}/${r.articulo.slug}`}>
            <Link
              to={paths.app.ayudaArticulo.getHref(r.articulo.moduloSlug, r.articulo.slug)}
              className="flex flex-col gap-1 px-4 py-3 hover:bg-muted/50"
            >
              <span className="text-sm font-medium text-primary">
                {r.articulo.modulo} › {r.articulo.titulo}
              </span>
              <span className="text-sm text-muted-foreground">
                {r.antes}
                {r.coincidencia && <mark className="rounded-sm bg-yellow-22 text-foreground">{r.coincidencia}</mark>}
                {r.despues}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Árbol a la izquierda, contenido al centro y, si hay, «En esta página» a la derecha. */
function TresColumnas({ arbol, centro, indice }: { arbol: React.ReactNode; centro: React.ReactNode; indice?: React.ReactNode }) {
  return (
    <div className="grid gap-6 lg:grid-cols-[14rem_minmax(0,1fr)_12rem]">
      <aside className="lg:border-r lg:pr-4">{arbol}</aside>
      <div className="min-w-0">{centro}</div>
      <aside className="hidden lg:block">{indice}</aside>
    </div>
  )
}

/** S.8.AYU.1a: artículo con su ruta, ¿Le sirvió?, Anterior / Siguiente y el pie de versión. */
export function AyudaArticuloPage() {
  const { modulo: moduloSlug, articulo: articuloSlug } = ayudaArticuloRoute.useParams()
  const { modulos, actualizada, isPending } = useModulosAyuda()
  const { data: user } = useUser()
  const modulo = modulos.find((m) => m.slug === moduloSlug)
  const idx = modulo?.articulos.findIndex((a) => a.slug === articuloSlug) ?? -1
  const articulo = idx >= 0 ? modulo!.articulos[idx] : undefined
  const [respuesta, setRespuesta] = useState<"si" | "no" | null>(null)

  useEffect(() => {
    if (articulo) anotarReciente(user?.email, { modulo: moduloSlug, articulo: articuloSlug })
    setRespuesta(null)
  }, [articulo, user?.email, moduloSlug, articuloSlug])

  if (isPending) {
    return (
      <AyudaPantalla>
        <Cargando />
      </AyudaPantalla>
    )
  }
  if (!modulo || !articulo) {
    return (
      <AyudaPantalla>
        <AyudaVacia titulo="El artículo no existe o no es de su perfil." />
      </AyudaPantalla>
    )
  }
  const anterior = modulo.articulos[idx - 1]
  const siguiente = modulo.articulos[idx + 1]

  return (
    <AyudaPantalla>
      <TresColumnas
        arbol={<ArbolAyuda key={modulo.slug} modulos={modulos} moduloActual={modulo.slug} articuloActual={articulo.slug} />}
        centro={
          <article className="flex flex-col gap-4">
            <nav aria-label="Ruta del artículo" className="text-xs text-muted-foreground">
              <Link to={paths.app.ayuda.getHref()} className="hover:underline">
                Ayuda
              </Link>{" "}
              / {modulo.nombre} / {articulo.titulo}
            </nav>
            <h2 className="text-xl font-semibold">{articulo.titulo}</h2>
            <MarkdownAyuda texto={articulo.cuerpo} />

            <div className="flex flex-wrap items-center gap-2 border-t pt-4 text-sm">
              {respuesta ? (
                <span className="text-muted-foreground">
                  {respuesta === "si" ? "Gracias por su respuesta." : `Gracias por su respuesta. ${SOPORTE}`}
                </span>
              ) : (
                <>
                  <span>¿Le sirvió este artículo?</span>
                  <Button size="sm" variant="outline" color="neutral" onClick={() => setRespuesta("si")}>
                    <ThumbsUpIcon data-icon="inline-start" />
                    Sí
                  </Button>
                  <Button size="sm" variant="outline" color="neutral" onClick={() => setRespuesta("no")}>
                    <ThumbsDownIcon data-icon="inline-start" />
                    No
                  </Button>
                </>
              )}
            </div>

            <div className="flex flex-wrap justify-between gap-2">
              {anterior ? (
                <Button
                  size="sm"
                  variant="outline"
                  color="neutral"
                  nativeButton={false}
                  render={<Link to={paths.app.ayudaArticulo.getHref(modulo.slug, anterior.slug)} />}
                >
                  <ArrowLeftIcon data-icon="inline-start" />
                  {anterior.titulo}
                </Button>
              ) : (
                <span />
              )}
              {siguiente && (
                <Button
                  size="sm"
                  variant="outline"
                  color="neutral"
                  nativeButton={false}
                  render={<Link to={paths.app.ayudaArticulo.getHref(modulo.slug, siguiente.slug)} />}
                >
                  {siguiente.titulo}
                  <ArrowRightIcon data-icon="inline-end" />
                </Button>
              )}
            </div>
            <p className="text-xs text-muted-foreground">{pieDeVersion(APP_VERSION, actualizada)}</p>
          </article>
        }
        indice={
          articulo.secciones.length > 0 && (
            <nav aria-label="En esta página" className="sticky top-0 flex flex-col gap-1 text-sm">
              <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">En esta página</span>
              <a href="#top" onClick={(e) => (e.preventDefault(), document.querySelector("article")?.scrollIntoView())} className="text-primary hover:underline">
                {articulo.titulo}
              </a>
              {articulo.secciones.map((s) => (
                <a key={s.id} href={`#${s.id}`} className="text-muted-foreground hover:text-primary hover:underline">
                  {s.titulo}
                </a>
              ))}
            </nav>
          )
        }
      />
    </AyudaPantalla>
  )
}

/** Un módulo: su primer artículo o, si no tiene manual, S.8.AYU.1d «Ayuda no disponible aún». */
export function AyudaModuloPage() {
  const { modulo: moduloSlug } = ayudaModuloRoute.useParams()
  const { modulos, isPending } = useModulosAyuda()
  const modulo = modulos.find((m) => m.slug === moduloSlug)

  if (isPending) {
    return (
      <AyudaPantalla>
        <Cargando />
      </AyudaPantalla>
    )
  }
  if (modulo && !modulo.sinManual && modulo.articulos[0]) {
    return <Navigate to={paths.app.ayudaArticulo.getHref(modulo.slug, modulo.articulos[0].slug)} replace />
  }
  return (
    <AyudaPantalla>
      {modulo ? (
        <TresColumnas
          arbol={<ArbolAyuda modulos={modulos} moduloActual={modulo.slug} />}
          centro={
            <div className="flex flex-col gap-2">
              <nav aria-label="Ruta" className="text-xs text-muted-foreground">
                <Link to={paths.app.ayuda.getHref()} className="hover:underline">
                  Ayuda
                </Link>{" "}
                / {modulo.nombre}
              </nav>
              <AyudaVacia titulo="Ayuda no disponible aún" />
            </div>
          }
        />
      ) : (
        <AyudaVacia titulo="El módulo no existe o no es de su perfil." />
      )}
    </AyudaPantalla>
  )
}
