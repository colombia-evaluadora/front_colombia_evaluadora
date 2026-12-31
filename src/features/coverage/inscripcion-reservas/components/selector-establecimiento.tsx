import { ComboOpciones } from "@/features/gestion-estudiantil/commons/components/combo-opciones"
import {
  establecimientosDe,
  useElegirEstablecimiento,
  useSedesInscripcionQuery,
} from "@/features/coverage/inscripcion-reservas/api/establecimiento"
import { useEstablecimientoReservasQuery } from "@/features/coverage/inscripcion-reservas/api/query/use-reservas-cupo-query"
import { useContextoTerritorialQuery } from "@/features/coverage/inscripcion-reservas/api/query/use-territorial-query"

/** Establecimiento de Reservas, Inscripciones y Configuración: solo si el usuario alcanza más de uno. */
export function SelectorEstablecimientoInscripcion({ onCambio }: { onCambio: () => void }) {
  const { data: sedes = [] } = useSedesInscripcionQuery()
  const { data: territorial } = useContextoTerritorialQuery()
  const { data: actual } = useEstablecimientoReservasQuery()
  const elegir = useElegirEstablecimiento()
  const opciones = establecimientosDe(
    sedes,
    new Map(territorial?.establecimientos.map((e) => [e.id, e.nombre] as const)),
  )
  if (opciones.length < 2) return null
  return (
    <div className="px-(--screen-spacing) pt-4">
      <div className="w-full sm:w-96">
        <ComboOpciones
          id="inscripcion-establecimiento"
          label="Establecimiento"
          size="sm"
          todos={false}
          value={actual ? String(actual) : ""}
          options={opciones.map((e) => ({ value: String(e.id), label: e.nombre }))}
          onChange={(v) => {
            if (!v || Number(v) === actual) return
            onCambio()
            elegir(Number(v))
          }}
        />
      </div>
    </div>
  )
}
