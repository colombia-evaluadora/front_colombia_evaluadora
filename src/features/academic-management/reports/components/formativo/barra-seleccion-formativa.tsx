import { Button } from "@/components/ui/button"
import { SparkleIcon, SpinnerIcon } from "@/components/ui/icons"

interface BarraSeleccionFormativaProps {
  seleccionados: number
  puedeObservar: boolean
  generando: boolean
  onQuitarSeleccion: () => void
  onGenerar: () => void
}

export function BarraSeleccionFormativa({
  seleccionados,
  puedeObservar,
  generando,
  onQuitarSeleccion,
  onGenerar,
}: BarraSeleccionFormativaProps) {
  if (seleccionados === 0) return null
  return (
    <div className="flex flex-wrap items-center gap-4 rounded-md border border-blue-stroke bg-blue-22 px-4 py-2">
      <span className="text-sm font-semibold">
        {seleccionados} {seleccionados === 1 ? "seleccionado" : "seleccionados"}
      </span>
      <Button type="button" variant="link" size="sm" onClick={onQuitarSeleccion}>
        Quitar selección
      </Button>
      <Button
        type="button"
        color="primary"
        className="ml-auto"
        disabled={!puedeObservar || generando}
        onClick={onGenerar}
      >
        {generando ? (
          <SpinnerIcon className="animate-spin" data-icon="inline-start" />
        ) : (
          <SparkleIcon data-icon="inline-start" />
        )}
        Generar observación del período ({seleccionados})
      </Button>
    </div>
  )
}
