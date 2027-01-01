const EN_COLOMBIA = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota", year: "numeric", month: "2-digit", day: "2-digit" })

/** La fecha y hora llega en UTC, sin zona: se lleva al día de Colombia. Una fecha sola se deja como está. */
function diaEnColombia(iso: string): string {
  if (iso.length <= 10) return iso
  const instante = new Date(/(Z|[+-]\d\d:?\d\d)$/i.test(iso) ? iso : `${iso}Z`)
  return Number.isNaN(instante.getTime()) ? iso.slice(0, 10) : EN_COLOMBIA.format(instante)
}

/** `2027-10-12T09:30:00` → `12/10/2027`; sin fecha (el documento usa la base) → «—». */
export function fechaDocumento(iso: string | null | undefined): string {
  if (!iso) return "—"
  const [anio, mes, dia] = diaEnColombia(iso).split("-")
  return anio && mes && dia ? `${dia}/${mes}/${anio}` : "—"
}
