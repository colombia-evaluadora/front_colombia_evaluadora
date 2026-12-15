export function Cifra({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <div className="flex flex-col gap-1 px-4 py-3">
      <span className="text-muted-foreground text-xs">{etiqueta}</span>
      <span className="text-xl font-bold">{valor}</span>
    </div>
  )
}
