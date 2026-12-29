import { env } from "@/config/env"

import type { LatLng } from "@/features/establishment/campuses/lib/geo"

/** Qué tan cerca quedó el punto: la dirección, solo la calle, solo el barrio o solo el municipio. */
export type GeocodePrecision = "address" | "street" | "neighborhood" | "municipality"

export interface GeocodeResult {
  location: LatLng
  precision: GeocodePrecision
}

export interface GeocodeInput {
  address: string
  neighborhood?: string
  municipality?: string
  department?: string
}

interface NominatimRow {
  lat: string
  lon: string
  category?: string
  type?: string
  display_name?: string
  /** [sur, norte, oeste, este] */
  boundingbox?: string[]
}

/** Caja del municipio: sur, norte, oeste, este. */
type Box = [number, number, number, number]

// La política de uso de Nominatim permite 1 petición por segundo y pide no
// repetir la misma consulta: se espera entre una y otra y se guarda la respuesta.
const MIN_INTERVAL_MS = 1100
const cache = new Map<string, NominatimRow[]>()
const CACHE_KEY = "geocode-cache-v2"
let lastRequestAt = 0

function readSessionCache(key: string): NominatimRow[] | undefined {
  try {
    const stored = JSON.parse(sessionStorage.getItem(CACHE_KEY) ?? "{}") as Record<string, NominatimRow[]>
    return key in stored ? stored[key] : undefined
  } catch {
    return undefined
  }
}

function writeSessionCache(key: string, value: NominatimRow[]) {
  try {
    const stored = JSON.parse(sessionStorage.getItem(CACHE_KEY) ?? "{}") as Record<string, NominatimRow[]>
    stored[key] = value
    sessionStorage.setItem(CACHE_KEY, JSON.stringify(stored))
  } catch {
    // Sin sessionStorage (ventana privada) basta el caché en memoria.
  }
}

async function request(query: string, limit: number, box?: Box): Promise<NominatimRow[]> {
  // Nominatim pide la caja como oeste,norte,este,sur.
  const viewbox = box ? `${box[2]},${box[1]},${box[3]},${box[0]}` : ""
  const key = `${limit}|${viewbox}|${query}`
  const cached = cache.get(key) ?? readSessionCache(key)
  if (cached !== undefined) return cached

  const wait = lastRequestAt + MIN_INTERVAL_MS - Date.now()
  if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait))
  lastRequestAt = Date.now()

  const url = new URL(env.GEOCODER_URL)
  url.searchParams.set("q", query)
  url.searchParams.set("format", "jsonv2")
  url.searchParams.set("limit", String(limit))
  url.searchParams.set("countrycodes", "co")
  url.searchParams.set("accept-language", "es")
  if (box) {
    url.searchParams.set("viewbox", viewbox)
    url.searchParams.set("bounded", "1")
  }
  const response = await fetch(url, { headers: { Accept: "application/json" } })
  if (!response.ok) throw new Error("No fue posible consultar el mapa. Intente de nuevo en un momento.")
  const rows = (await response.json()) as NominatimRow[]
  cache.set(key, rows)
  writeSessionCache(key, rows)
  return rows
}

const toLatLng = (row: NominatimRow): LatLng => [Number(row.lat), Number(row.lon)]

const plain = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()

const area = (box: Box) => (box[1] - box[0]) * (box[3] - box[2])

/**
 * Caja del municipio (su límite administrativo en OpenStreetMap). Con ella la búsqueda
 * no puede salirse del municipio: sin caja, «Calle 10 # 4-20» cae en la primera «Calle 10»
 * del país. Entre los límites que coinciden gana el más grande (no el «perímetro urbano»).
 */
async function municipalityBox(municipality: string, department?: string): Promise<Box | null> {
  const rows = (await request(municipality, 10)).filter(
    (row) => row.category === "boundary" && row.type === "administrative" && row.boundingbox?.length === 4,
  )
  const inDepartment = department
    ? rows.filter((row) => plain(row.display_name ?? "").includes(plain(department)))
    : []
  const candidates = inDepartment.length ? inDepartment : rows
  const boxes = candidates.map((row) => row.boundingbox!.map(Number) as Box)
  if (!boxes.length) return null
  return boxes.reduce((best, box) => (area(box) > area(best) ? box : best))
}

const inside = (point: LatLng, box: Box) =>
  point[0] >= box[0] && point[0] <= box[1] && point[1] >= box[2] && point[1] <= box[3]

async function search(query: string, box?: Box): Promise<LatLng | null> {
  const [row] = await request(query, 1, box)
  if (!row) return null
  const point = toLatLng(row)
  return box && !inside(point, box) ? null : point
}

const join = (...parts: (string | undefined)[]) =>
  parts.map((part) => part?.trim()).filter(Boolean).concat("Colombia").join(", ")

/** «Calle 10 No. 4-20» → «Calle 10 # 4-20»: OpenStreetMap no entiende «No.» y descarta toda la dirección. */
const normalizeAddress = (address: string) =>
  address.trim().replace(/\s+(n[o°º]\.?|nro\.?|num\.?)\s*(?=\d)/gi, " # ")

/** «Calle 10 # 4-20» → «Calle 10»: la vía sin el número de puerta, que casi nunca está en OSM. */
const streetOf = (address: string) => address.split(/\s*#/)[0].trim()

/**
 * Ubica la sede con su dirección (Regla 89). Con municipio, toda la búsqueda queda dentro
 * de su caja. Se prueba, de más a menos exacto: la dirección, la calle sin número, el barrio
 * y el municipio, y se dice qué tan cerca quedó para que quien edita corrija el punto
 * arrastrándolo. El barrio solo se agrega si la dirección sola falla: en OSM casi nunca
 * coincide con el nombre que escribe la persona y descarta la dirección. `null` si no hay nada.
 */
export async function geocodeCampusAddress(input: GeocodeInput): Promise<GeocodeResult | null> {
  const municipality = input.municipality?.trim()
  const box = municipality ? await municipalityBox(municipality, input.department?.trim()) : null
  const where = [municipality, input.department]
  const address = normalizeAddress(input.address)
  const street = streetOf(address)

  const attempts: [GeocodePrecision, string | null][] = [
    ["address", address ? join(address, ...where) : null],
    ["address", address && input.neighborhood?.trim() ? join(address, input.neighborhood, ...where) : null],
    ["street", street && street !== address ? join(street, ...where) : null],
    ["neighborhood", input.neighborhood?.trim() ? join(input.neighborhood, ...where) : null],
  ]
  for (const [precision, query] of attempts) {
    if (!query) continue
    const location = await search(query, box ?? undefined)
    if (location) return { location, precision }
  }
  if (box) return { location: [(box[0] + box[1]) / 2, (box[2] + box[3]) / 2], precision: "municipality" }
  return null
}
