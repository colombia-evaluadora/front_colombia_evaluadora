import { Checkbox } from "@/components/ui/checkbox"
import { TituloConAyuda } from "@/components/titulo-con-ayuda"
import { AYUDA_TODOS_ASISTIERON } from "@/features/academic-management/asistencia/utils/asistencia-manual"

/** Acción del encabezado junto a Volver: marca Asistió solo a quien aún no tiene marca. */
export function CasillaTodosAsistieron({
  completa,
  disabled,
  title,
  onMarcar,
}: {
  /** Todos los estudiantes de la planilla ya tienen marca. */
  completa: boolean
  disabled: boolean
  title?: string
  onMarcar: () => void
}) {
  return (
    <TituloConAyuda titulo="Todos asistieron" ayuda={AYUDA_TODOS_ASISTIERON}>
      <label className="flex items-center gap-2 text-sm" title={title}>
        {/* Es una acción, no un estado: queda sin marcar (con No asistió o Llegó tarde en la lista seguiría mintiendo)
            y se deshabilita cuando ya no queda nadie sin marca. */}
        <Checkbox checked={false} disabled={disabled || completa} onCheckedChange={() => onMarcar()} />
        Todos asistieron
      </label>
    </TituloConAyuda>
  )
}
