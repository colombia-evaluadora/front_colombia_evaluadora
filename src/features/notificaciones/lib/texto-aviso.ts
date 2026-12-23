/** El backend a veces cierra una hora con punto («8:00 a. m..»): se deja un solo punto. */
export function sinPuntoDoble(texto: string | null | undefined): string {
  return (texto ?? "").replace(/\b([ap])\. m\.\./gi, "$1. m.")
}
