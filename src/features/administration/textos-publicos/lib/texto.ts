import type { EstadoVersion } from "@/features/administration/textos-publicos/api/types"

/**
 * Caracteres del texto sin el formato (el límite de 20.000 es del texto que se lee, no del HTML). Sin DOM: también
 * lo usa el mock.
 */
export function largoTexto(html: string) {
  return html
    .replace(/<\/(p|h\d|li)>/gi, " ")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&[a-z]+;|&#\d+;/gi, "x")
    .replace(/\s+/g, " ")
    .trim().length
}

/** yyyy-MM-dd de hoy en la hora local (no en UTC: a las 8 p. m. en Colombia ya sería mañana). */
export function hoyIso(hoy = new Date()) {
  const p = (n: number) => String(n).padStart(2, "0")
  return `${hoy.getFullYear()}-${p(hoy.getMonth() + 1)}-${p(hoy.getDate())}`
}

/** dd/MM/yyyy, como el prototipo. */
export function fechaCorta(iso: string | null) {
  if (!iso) return "—"
  const [a, m, d] = iso.split("-")
  return `${d}/${m}/${a}`
}

/**
 * Estado de cada versión según la fecha: la publicada más reciente cuya «Vigente desde» ya llegó es la Vigente; las
 * publicadas antes que ella, Anterior; las publicadas con fecha futura, Programada; las sin publicar, Borrador.
 */
export function estadosPorFecha<T extends { version: number; publicada: boolean; vigenteDesde: string | null }>(
  versiones: T[],
  hoy = hoyIso(),
): Map<T, EstadoVersion> {
  const vigente = versiones
    .filter((v) => v.publicada && v.vigenteDesde && v.vigenteDesde <= hoy)
    .sort((a, b) => b.version - a.version)[0]
  return new Map(
    versiones.map((v) => [
      v,
      !v.publicada
        ? "BORRADOR"
        : v === vigente
          ? "VIGENTE"
          : v.vigenteDesde && v.vigenteDesde > hoy
            ? "PROGRAMADA"
            : "ANTERIOR",
    ]),
  )
}
