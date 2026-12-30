import { Button } from "@/components/ui/button"
import { CaretDownIcon, CaretUpIcon, FunnelIcon } from "@/components/ui/icons"

interface BotonFiltrosProps {
  abierto: boolean
  /** Cuántos filtros hay aplicados: se ve aunque estén plegados. */
  aplicados: number
  /** `id` del bloque de filtros que pliega. */
  controla: string
  onAlternar: () => void
}

/** «Filtros (n) ▾» de celular: pliega y despliega los filtros; desplegado se ve activo. */
export function BotonFiltros({ abierto, aplicados, controla, onAlternar }: BotonFiltrosProps) {
  return (
    <Button
      type="button"
      variant="outline"
      color="neutral"
      size="sm"
      aria-expanded={abierto}
      aria-controls={controla}
      // Desplegados se ven activos: borde y fondo azul claro, texto oscuro (contraste) y los íconos en azul.
      className="aria-expanded:border-primary-stroke aria-expanded:bg-primary-22 aria-expanded:text-foreground aria-expanded:[&_svg]:text-primary"
      onClick={onAlternar}
    >
      <FunnelIcon data-icon="inline-start" />
      {aplicados > 0 ? `Filtros (${aplicados})` : "Filtros"}
      {abierto ? <CaretUpIcon data-icon="inline-end" /> : <CaretDownIcon data-icon="inline-end" />}
    </Button>
  )
}
