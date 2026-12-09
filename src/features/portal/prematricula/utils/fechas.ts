import { format, parseISO } from "date-fns"

/** `yyyy-MM-dd` o ISO → "30/11/2027"; vacío si no hay fecha. */
export const fechaCorta = (iso: string | null | undefined) =>
  iso ? format(parseISO(iso.slice(0, 10)), "dd/MM/yyyy") : ""
