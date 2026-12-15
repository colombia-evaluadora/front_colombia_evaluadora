import { TituloConAyuda } from "@/components/titulo-con-ayuda"
import { Field, FieldLabel } from "@/components/ui/field"
import { LockIcon } from "@/components/ui/icons"
import { Input } from "@/components/ui/input"

/** Campo de solo lectura con candado (CLAUDE.md §13), p. ej. la Herramienta que fija la fila. */
export function CampoBloqueado({
  id,
  label,
  valor,
  ayuda,
  className,
}: {
  id: string
  label: string
  valor: string
  ayuda?: string
  className?: string
}) {
  return (
    <Field orientation="vertical" variant="outlined" className={className}>
      <FieldLabel htmlFor={id}>
        {ayuda ? <TituloConAyuda titulo={label} ayuda={ayuda} /> : label}
      </FieldLabel>
      <div className="relative">
        <Input placeholder="Agregar" id={id} readOnly disabled value={valor} />
        <LockIcon
          aria-hidden
          className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
        />
      </div>
    </Field>
  )
}
