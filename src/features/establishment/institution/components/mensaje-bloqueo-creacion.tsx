interface MensajeBloqueoCreacionProps {
  bloqueo: { mensaje: string; resaltado: string | null } | null
}

/** Texto del aviso de bloqueo con su dato clave (fecha de vencimiento o cupo usado) en negrita. */
export function MensajeBloqueoCreacion({ bloqueo }: MensajeBloqueoCreacionProps) {
  if (!bloqueo) return null
  const { mensaje, resaltado } = bloqueo
  const inicio = resaltado ? mensaje.indexOf(resaltado) : -1
  if (!resaltado || inicio < 0) return mensaje
  return (
    <>
      {mensaje.slice(0, inicio)}
      <strong className="font-bold whitespace-nowrap text-foreground">{resaltado}</strong>
      {mensaje.slice(inicio + resaltado.length)}
    </>
  )
}
