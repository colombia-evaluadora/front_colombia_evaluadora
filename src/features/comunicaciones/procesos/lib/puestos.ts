/**
 * Formatos de la tabla de puestos de votación (M.4.PUE.1). El servidor manda la fecha `yyyy-MM-dd` y las
 * horas `HH:mm` en hora local del establecimiento: se formatean a mano (sin `Date`) para no correr de día
 * por la zona horaria del navegador.
 */

/** `"07:00"` → `"7:00 a. m."`; `"15:30"` → `"3:30 p. m."`. Vacío o inválido → tal cual. */
export function hora12(hhmm: string | null | undefined) {
  const m = /^(\d{1,2}):(\d{2})/.exec(hhmm ?? "")
  if (!m) return hhmm ?? ""
  const h = Number(m[1])
  return `${h % 12 || 12}:${m[2]} ${h < 12 ? "a. m." : "p. m."}`
}

/** `"2027-05-15"` → `"15/05/2027"`. */
export function fechaDia(iso: string | null | undefined) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? "")
  return m ? `${m[3]}/${m[2]}/${m[1]}` : (iso ?? "")
}

/** «15/05/2027 · 7:00 a. m. – 3:00 p. m.» */
export function horarioPuesto(p: { fecha: string; abre: string; cierra: string }) {
  return `${fechaDia(p.fecha)} · ${hora12(p.abre)} – ${hora12(p.cierra)}`
}

/** Nombre abreviado del jurado: primer nombre e inicial del siguiente (`"Diego Docente Ruiz"` → `"Diego D."`). */
export function nombreAbreviado(nombre: string) {
  const partes = nombre.trim().split(/\s+/).filter(Boolean)
  if (partes.length < 2 || nombre.includes("@")) return nombre.trim()
  return `${partes[0]} ${partes[1][0].toLocaleUpperCase("es")}.`
}

/** Jurados abreviados y separados por coma, como en el prototipo. */
export function juradosAbreviados(jurados: { nombre: string }[]) {
  return jurados.map((j) => nombreAbreviado(j.nombre)).join(", ")
}
