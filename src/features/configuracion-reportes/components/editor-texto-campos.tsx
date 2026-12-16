import type { ComponentProps, Ref } from "react"

import { cn } from "@/lib/utils"

/** Superficie del editor del texto: el contenido (texto y etiquetas) lo gobierna `useEditorTexto`; esto solo la pinta. */
export function EditorTextoCampos({
  raiz,
  id,
  labelId,
  ayudaId,
  invalido,
  soloLectura,
  className,
  ...props
}: Omit<ComponentProps<"div">, "ref"> & {
  raiz: Ref<HTMLDivElement>
  labelId: string
  ayudaId: string
  invalido?: boolean
  soloLectura?: boolean
}) {
  return (
    <div
      ref={raiz}
      id={id}
      role="textbox"
      aria-multiline="true"
      aria-labelledby={labelId}
      aria-describedby={ayudaId}
      aria-invalid={invalido || undefined}
      aria-readonly={soloLectura || undefined}
      contentEditable={!soloLectura}
      suppressContentEditableWarning
      spellCheck
      className={cn(
        "min-h-36 w-full rounded-sm border border-input bg-background px-3 py-2 text-sm leading-8 whitespace-pre-wrap [overflow-wrap:anywhere] outline-none",
        "hover:border-ring focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20",
        "aria-invalid:border-red aria-invalid:focus-visible:border-red aria-invalid:focus-visible:ring-red/20",
        "aria-readonly:bg-muted aria-readonly:hover:border-input",
        className,
      )}
      {...props}
    />
  )
}
