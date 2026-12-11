import { cn } from "@/lib/utils"
import type { Foto } from "@/features/publico/inicio/contenido"

export function CreditoFoto({ foto, className }: { foto: Foto; className?: string }) {
  if (!foto.autor) return null
  return (
    <p className={cn("text-[11px]", className)}>
      Foto:{" "}
      <a
        href={foto.perfil}
        target="_blank"
        rel="noreferrer"
        className="underline underline-offset-2"
      >
        {foto.autor}
      </a>{" "}
      en Unsplash
    </p>
  )
}
