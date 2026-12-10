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

/** Curso del directorio (`"9 A"`) como en el prototipo (`"9°A"`). */
export function cursoCorto(curso: string | null | undefined) {
  const c = (curso ?? "").trim()
  const m = /^(\d+)\s+(.+)$/.exec(c)
  return m ? `${m[1]}°${m[2]}` : c
}

/** Documento numérico con puntos de miles (`"1002345678"` → `"1.002.345.678"`); con letras, tal cual. */
export function documentoLegible(doc: string | null | undefined) {
  const d = (doc ?? "").trim()
  return /^\d{4,}$/.test(d) ? d.replace(/\B(?=(\d{3})+(?!\d))/g, ".") : d
}

/** Instante ISO → `{ fecha: "dd/MM/yyyy", hora: "h:mm a. m." }` en la hora local del navegador. */
export function fechaHoraLocal(iso: string | null | undefined) {
  if (!iso) return { fecha: "", hora: "" }
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return { fecha: "", hora: "" }
  const dos = (n: number) => String(n).padStart(2, "0")
  return {
    fecha: `${dos(d.getDate())}/${dos(d.getMonth() + 1)}/${d.getFullYear()}`,
    hora: hora12(`${dos(d.getHours())}:${dos(d.getMinutes())}`),
  }
}

/**
 * Código de activación tal como se escribe en el equipo: mayúsculas, sin espacios y con el guion después
 * del cuarto carácter (`"k7m49qtr"` → `"K7M4-9QTR"`). Hasta 8 caracteres útiles.
 */
export function formatoCodigoEquipo(valor: string) {
  const c = valor.toUpperCase().replace(/[^0-9A-Z]/g, "").slice(0, 8)
  return c.length > 4 ? `${c.slice(0, 4)}-${c.slice(4)}` : c
}
