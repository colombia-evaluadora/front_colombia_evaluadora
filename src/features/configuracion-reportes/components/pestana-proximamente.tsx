import { Badge } from "@/components/ui/badge"

/** Marcador de las pestañas que el documento admite y esta fase todavía no dibuja (Presentación, Numeración, Opciones). */
export function PestanaProximamente({ nombre }: { nombre: string }) {
  return (
    <section aria-label={nombre} className="flex flex-col items-center gap-3 py-16 text-center">
      <Badge variant="soft" color="neutral">
        Próximamente
      </Badge>
      <p className="text-sm text-muted-foreground">La pestaña {nombre} de este documento estará disponible en la siguiente entrega.</p>
    </section>
  )
}
