/** `2027-10-12T09:30:00` → `12/10/2027`; sin fecha (el documento usa la base) → «—». */
export function fechaDocumento(iso: string | null | undefined): string {
  if (!iso) return "—"
  const [anio, mes, dia] = iso.slice(0, 10).split("-")
  return anio && mes && dia ? `${dia}/${mes}/${anio}` : "—"
}
