export function Cifra({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <div className="flex flex-col sm:not-first:border-l sm:not-first:pl-4">
      <span className="text-2xl font-bold">{valor}</span>
      <span className="text-muted-foreground text-xs">{etiqueta}</span>
    </div>
  )
}
