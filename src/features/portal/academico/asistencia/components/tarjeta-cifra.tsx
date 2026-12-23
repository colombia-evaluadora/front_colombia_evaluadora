/** Cifra grande con su rótulo arriba y una línea de 12 px debajo (patrón cifra del repo). */
export function TarjetaCifra({ rotulo, cifra, detalle }: { rotulo: string; cifra: number; detalle: string }) {
  return (
    <div className="border-border bg-card flex flex-col gap-1 rounded-lg border px-4 py-3">
      <span className="text-sm font-semibold">{rotulo}</span>
      <span className="text-3xl font-bold tabular-nums">{cifra}</span>
      <span className="text-muted-foreground text-xs">{detalle}</span>
    </div>
  )
}
