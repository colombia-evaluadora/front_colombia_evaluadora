/**
 * Centro de ayuda (S.8.AYU.1, Sección 13.8): la ayuda no se escribe en la plataforma. Sale de los manuales de
 * `features/ayuda/manuales/*.md`, que viajan con cada versión: lo que la persona lee describe lo desplegado.
 *
 * Formato de un manual:
 *   ---
 *   modulo: Cobertura Educativa         nombre del módulo (varios archivos pueden ser del mismo)
 *   rutas: /app/cobertura                prefijos del menú: el módulo se ve si el perfil tiene alguno
 *   orden: 0                             opcional; si falta, el del archivo
 *   sinManual: true                      excepción «Ayuda no disponible aún» (paso 2 de 13.8)
 *   ---
 *   ## Título del artículo               cada `##` es un artículo
 *   <!-- pantallas: /app/cobertura/matricula -->   opcional: pantallas que abren este artículo con el ícono ?
 *   ### Sección                          arma «En esta página»
 */

export interface SeccionArticulo {
  id: string
  titulo: string
}

export interface Articulo {
  slug: string
  titulo: string
  moduloSlug: string
  modulo: string
  /** Markdown del artículo, sin su título ni el comentario de pantallas. */
  cuerpo: string
  secciones: SeccionArticulo[]
  pantallas: string[]
}

export interface ModuloAyuda {
  slug: string
  nombre: string
  /** Vacío = de todos los perfiles (Primeros pasos). */
  rutas: string[]
  sinManual: boolean
  orden: number
  articulos: Articulo[]
}

/** Slug estable para URL e id: sin tildes, en minúsculas y con guiones. */
export function slugify(texto: string) {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
}

const lista = (v: string | undefined) =>
  (v ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)

interface ManualLeido {
  archivo: string
  modulo: string
  rutas: string[]
  sinManual: boolean
  orden: number | null
  articulos: Omit<Articulo, "moduloSlug" | "modulo">[]
}

/** Lee un manual: encabezado `---` y un artículo por cada `##`. */
export function leerManual(archivo: string, texto: string): ManualLeido {
  const lineas = texto.replace(/\r\n?/g, "\n").split("\n")
  const meta: Record<string, string> = {}
  let i = 0
  if (lineas[0]?.trim() === "---") {
    for (i = 1; i < lineas.length && lineas[i].trim() !== "---"; i++) {
      const m = /^(\w+):\s*(.*)$/.exec(lineas[i])
      if (m) meta[m[1]] = m[2].trim()
    }
    i++
  }
  const articulos: ManualLeido["articulos"] = []
  let actual: { titulo: string; lineas: string[] } | null = null
  const cerrar = () => {
    if (!actual) return
    let pantallas: string[] = []
    const cuerpo = actual.lineas
      .filter((l) => {
        const m = /^<!--\s*pantallas:(.*)-->\s*$/.exec(l.trim())
        if (m) pantallas = lista(m[1])
        return !m
      })
      .join("\n")
      .trim()
    const secciones = cuerpo
      .split("\n")
      .filter((l) => l.startsWith("### "))
      .map((l) => l.slice(4).trim())
      .map((titulo) => ({ id: slugify(titulo), titulo }))
    articulos.push({ slug: slugify(actual.titulo), titulo: actual.titulo, cuerpo, secciones, pantallas })
  }
  for (; i < lineas.length; i++) {
    if (lineas[i].startsWith("## ")) {
      cerrar()
      actual = { titulo: lineas[i].slice(3).trim(), lineas: [] }
    } else actual?.lineas.push(lineas[i])
  }
  cerrar()
  return {
    archivo,
    modulo: meta.modulo ?? "",
    rutas: lista(meta.rutas),
    sinManual: meta.sinManual === "true",
    orden: meta.orden != null && meta.orden !== "" ? Number(meta.orden) : null,
    articulos,
  }
}

/**
 * Junta los manuales por módulo. Los archivos de un módulo se suman en orden de nombre; el módulo toma el orden
 * de su primer archivo (o el `orden` declarado).
 */
export function armarModulos(archivos: Record<string, string>): ModuloAyuda[] {
  const nombres = Object.keys(archivos).sort()
  const porModulo = new Map<string, ModuloAyuda>()
  nombres.forEach((archivo, idx) => {
    const m = leerManual(archivo, archivos[archivo])
    const slug = slugify(m.modulo)
    const mod =
      porModulo.get(slug) ??
      ({ slug, nombre: m.modulo, rutas: [], sinManual: false, orden: m.orden ?? idx + 1, articulos: [] } as ModuloAyuda)
    mod.rutas = [...new Set([...mod.rutas, ...m.rutas])]
    mod.sinManual = mod.sinManual || m.sinManual
    if (m.orden != null) mod.orden = m.orden
    mod.articulos.push(...m.articulos.map((a) => ({ ...a, moduloSlug: slug, modulo: m.modulo })))
    porModulo.set(slug, mod)
  })
  return [...porModulo.values()].sort((a, b) => a.orden - b.orden)
}

/** Ruta interna del centro de ayuda: `/app/ayuda/<módulo>/<artículo>`. */
const ENLACE_AYUDA = /^\/app\/ayuda\/([^/#?]+)(?:\/([^/#?]+))?/

/**
 * Paso 2 de la Sección 13.8: si un manual no pasa, la versión no se publica (lo corre CI con los tests).
 * Revisa encabezado, títulos, slugs únicos y que los enlaces internos de la ayuda existan.
 */
export function validarManuales(archivos: Record<string, string>): string[] {
  const errores: string[] = []
  const leidos = Object.entries(archivos).map(([archivo, texto]) => leerManual(archivo, texto))
  for (const m of leidos) {
    if (!m.modulo) errores.push(`${m.archivo}: falta «modulo» en el encabezado.`)
    if (m.sinManual && m.articulos.length) errores.push(`${m.archivo}: «sinManual» no lleva artículos.`)
    if (!m.sinManual && !m.articulos.length) errores.push(`${m.archivo}: no tiene artículos (## Título).`)
    for (const a of m.articulos) {
      if (!a.titulo) errores.push(`${m.archivo}: hay un artículo sin título.`)
      if (!a.cuerpo) errores.push(`${m.archivo}: «${a.titulo}» no tiene texto.`)
      for (const p of a.pantallas) {
        if (!p.startsWith("/app/")) errores.push(`${m.archivo}: «${a.titulo}» tiene una pantalla inválida: ${p}.`)
      }
    }
  }
  const modulos = armarModulos(archivos)
  for (const mod of modulos) {
    const vistos = new Set<string>()
    for (const a of mod.articulos) {
      if (vistos.has(a.slug)) errores.push(`${mod.nombre}: el artículo «${a.titulo}» está repetido.`)
      vistos.add(a.slug)
      for (const [, url] of a.cuerpo.matchAll(/\]\(([^)]+)\)/g)) {
        const m = ENLACE_AYUDA.exec(url)
        if (!m) continue
        const destino = modulos.find((x) => x.slug === m[1])
        if (!destino || (m[2] && !destino.articulos.some((x) => x.slug === m[2]))) {
          errores.push(`${mod.nombre} › ${a.titulo}: el enlace ${url} no lleva a ningún artículo.`)
        }
      }
    }
  }
  return errores
}

/** El perfil ve el módulo si su menú tiene alguna URL bajo sus rutas; Primeros pasos (sin rutas), siempre. */
export function modulosDelPerfil(modulos: ModuloAyuda[], urlsMenu: readonly string[]) {
  return modulos.filter(
    (m) => m.rutas.length === 0 || m.rutas.some((r) => urlsMenu.some((u) => u === r || u.startsWith(`${r}/`))),
  )
}

const bajo = (pathname: string, ruta: string) => pathname === ruta || pathname.startsWith(`${ruta}/`)

/**
 * Ayuda de esta pantalla: el artículo con la pantalla más larga que contiene la ruta actual; si ninguno, el primero
 * del módulo dueño de la ruta.
 */
export function articuloDePantalla(modulos: ModuloAyuda[], pathname: string): Articulo | null {
  let mejor: { articulo: Articulo; largo: number } | null = null
  for (const m of modulos) {
    for (const a of m.articulos) {
      for (const p of a.pantallas) {
        if (bajo(pathname, p) && (!mejor || p.length > mejor.largo)) mejor = { articulo: a, largo: p.length }
      }
    }
  }
  if (mejor) return mejor.articulo
  const modulo = modulos.find((m) => m.rutas.some((r) => bajo(pathname, r)))
  return modulo?.articulos[0] ?? null
}

/** Versión y fecha de la ayuda: las de la versión del sistema (`AAAA.MM.DD-sha`). */
export function pieDeVersion(version: string) {
  const m = /^(\d{4})\.(\d{2})\.(\d{2})/.exec(version)
  const valida = m && m[1] !== "0000"
  return valida ? `Ayuda de la versión ${version} · actualizada el ${m[3]}/${m[2]}/${m[1]}` : `Ayuda de la versión ${version}`
}
