import type { QueryClient, QueryKey } from "@tanstack/react-query"

/**
 * Listas con búsqueda del lado del servidor, sin conexión (mecanismo genérico).
 *
 * «Preparar» guarda cada listado con sus filtros por defecto y TODAS sus páginas. Sin red, una
 * búsqueda o una página que nadie preparó era una query sin dato: la tabla decía «no está
 * guardada». Aquí se arma desde lo guardado: se juntan las filas de todas las páginas del mismo
 * listado (misma key salvo búsqueda y página, y sin búsqueda), se filtran por el texto buscado en
 * cualquier campo de texto de la fila (sin mayúsculas ni tildes, como el ILIKE del backend) y se
 * pagina con el tamaño pedido.
 *
 * Solo se deriva lo que se puede reconstruir con fidelidad: si cambia otro filtro (estado, sede…)
 * que no es la búsqueda, no hay derivación y el aviso de dato faltante sigue saliendo.
 */

/** Claves de búsqueda de texto libre (en el objeto de parámetros o en sus filtros anidados). */
const CLAVES_BUSQUEDA = new Set(["search", "q", "buscar", "SEARCH", "BUSCAR", "texto", "busqueda"])
const CLAVES_PAGINA = new Set(["pageIndex", "page", "PAGEINDEX", "PAGE_INDEX", "pagina"])
const CLAVES_TAMANO = ["pageSize", "PAGESIZE", "PAGE_SIZE", "size"]

type Pagina = { pageCount?: number; totalCount?: number } & Record<string, unknown>

/** Campo con las filas de la página: `rows` (la mayoría) o `items` (comunicados, …). */
const CAMPOS_FILAS = ["rows", "items"] as const
const campoFilas = (d: unknown): (typeof CAMPOS_FILAS)[number] | undefined =>
  d && typeof d === "object" ? CAMPOS_FILAS.find((c) => Array.isArray((d as Record<string, unknown>)[c])) : undefined

const normalizar = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()

/** Copia de los parámetros sin búsqueda ni página (para comparar listados) y el texto buscado. */
function separar(params: unknown): { resto: unknown; texto: string; pagina: number; tamano: number | null } {
  let texto = ""
  let pagina = 0
  let tamano: number | null = null
  const recorrer = (v: unknown, nivel: number): unknown => {
    if (Array.isArray(v)) return v.map((x) => recorrer(x, nivel + 1))
    if (!v || typeof v !== "object") return v
    const salida: Record<string, unknown> = {}
    for (const [k, x] of Object.entries(v)) {
      if (CLAVES_BUSQUEDA.has(k)) {
        if (typeof x === "string" && x.trim()) texto = x.trim()
        continue
      }
      if (nivel === 0 && CLAVES_PAGINA.has(k)) {
        if (typeof x === "number") pagina = x
        continue
      }
      if (nivel === 0 && CLAVES_TAMANO.includes(k)) {
        if (typeof x === "number") tamano = x
        continue
      }
      if (x === undefined || x === null || x === "") continue
      salida[k] = recorrer(x, nivel + 1)
    }
    return salida
  }
  return { resto: recorrer(params, 0), texto, pagina, tamano }
}

function textoDe(fila: unknown): string {
  if (fila == null) return ""
  if (typeof fila === "string") return fila
  if (typeof fila === "number") return String(fila)
  if (typeof fila !== "object") return ""
  return Object.values(fila).map(textoDe).join(" ")
}

const claveFila = (fila: unknown) => {
  const f = fila as { id?: unknown }
  return f && typeof f === "object" && "id" in f && f.id != null ? `id:${String(f.id)}` : JSON.stringify(fila)
}

/**
 * Dato derivado para `queryKey` desde lo guardado, o `undefined` si no se puede. Solo para keys
 * cuyo último elemento es un objeto de parámetros con página.
 */
export function derivarLista(client: QueryClient, queryKey: QueryKey): Pagina | undefined {
  const params = queryKey[queryKey.length - 1]
  if (!params || typeof params !== "object" || Array.isArray(params)) return undefined
  const pedido = separar(params)
  const prefijo = JSON.stringify(queryKey.slice(0, -1))
  const base = JSON.stringify(pedido.resto)

  const filas = new Map<string, unknown>()
  let alguna: Pagina | undefined
  let campo: (typeof CAMPOS_FILAS)[number] | undefined
  for (const q of client.getQueryCache().getAll()) {
    const k = q.queryKey
    if (k.length !== queryKey.length || JSON.stringify(k.slice(0, -1)) !== prefijo) continue
    const data = q.state.data as Pagina
    const c = campoFilas(data)
    if (!c || (campo && c !== campo)) continue
    const otro = separar(k[k.length - 1])
    // Solo las páginas del listado SIN búsqueda con los mismos demás filtros.
    if (otro.texto || JSON.stringify(otro.resto) !== base) continue
    alguna ??= data
    campo ??= c
    for (const fila of data[c] as unknown[]) filas.set(claveFila(fila), fila)
  }
  if (!alguna || !campo) return undefined

  const buscado = normalizar(pedido.texto)
  const todas = [...filas.values()]
  const coinciden = buscado ? todas.filter((f) => normalizar(textoDe(f)).includes(buscado)) : todas
  const tamano = pedido.tamano ?? ((alguna[campo] as unknown[]).length || 10)
  const desde = pedido.pagina * tamano
  return {
    ...alguna,
    [campo]: coinciden.slice(desde, desde + tamano),
    totalCount: coinciden.length,
    pageCount: tamano > 0 ? Math.ceil(coinciden.length / tamano) : 0,
  }
}
