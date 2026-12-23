import { useFormDisabled } from "@/lib/forms"
import { MarcoOpciones } from "@/components/marco-opciones"
import { Switch } from "@/components/ui/switch"

/** Pregunta Sí/No del formulario del grado: interruptor dentro de su marco, con «Sí»/«No» al lado. */
export function YesNoSwitch({
  id,
  label,
  required,
  ayuda,
  checked,
  onChange,
}: {
  id: string
  label: string
  required?: boolean
  ayuda?: string
  checked: boolean
  onChange: (checked: boolean) => void
}) {
  const disabled = useFormDisabled()
  return (
    <MarcoOpciones id={`${id}-marco`} label={label} required={required} ayuda={ayuda}>
      <label className="flex w-fit cursor-pointer items-center gap-2">
        <Switch
          id={id}
          round
          size="sm"
          aria-labelledby={`${id}-marco-label`}
          disabled={disabled}
          checked={checked}
          onCheckedChange={onChange}
        />
        <span className={checked ? undefined : "text-muted-foreground"}>{checked ? "Sí" : "No"}</span>
      </label>
    </MarcoOpciones>
  )
}
