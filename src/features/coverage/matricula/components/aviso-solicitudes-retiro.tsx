import { useState } from "react"
import { useQuery } from "@tanstack/react-query"

import { Button } from "@/components/ui/button"
import { CaretDownIcon, WarningIcon } from "@/components/ui/icons"
import { useIsMobile } from "@/hooks/use-mobile"
import { cn } from "@/lib/utils"
import { fetchSolicitudesPendientes } from "@/features/coverage/matricula/api/query/fetch-solicitudes-pendientes"
import { matriculaKeys } from "@/features/coverage/matricula/api/query-keys"

/** Conteo de la Sección 2.2, en las Sedes y Jornadas del usuario. Cuelga de la lista: se refresca al responder. */
function useSolicitudesPendientesQuery() {
  return useQuery({
    queryKey: matriculaKeys.solicitudesPendientes(),
    queryFn: fetchSolicitudesPendientes,
  })
}

const estudiantes = (n: number) => `${n} ${n === 1 ? "estudiante" : "estudiantes"}`

interface Props {
  /** El filtro ya está aplicado: el enlace no se ofrece. */
  filtrando: boolean
  onFiltrar: () => void
}

/**
 * Aviso fijo sobre la lista (Sección 2.2): cuántos estudiantes tienen una
 * solicitud de retiro sin responder (origen) o una anulación pendiente
 * (destino), con un enlace que filtra la lista a ellos.
 */
export function AvisoSolicitudesRetiro({ filtrando, onFiltrar }: Props) {
  const { data } = useSolicitudesPendientesQuery()
  const movil = useIsMobile()
  // En celular el aviso entra contraído a una línea (ocupaba cuatro renglones sobre la lista); se despliega con ⌄.
  const [abierto, setAbierto] = useState(false)
  if (!data || (data.retiros === 0 && data.anulaciones === 0)) return null

  const partes = [
    data.retiros > 0 ? { n: data.retiros, texto: "con solicitud de retiro sin responder" } : null,
    data.anulaciones > 0 ? { n: data.anulaciones, texto: "con anulación pendiente" } : null,
  ].filter((p): p is { n: number; texto: string } => p != null)

  const total = partes.reduce((suma, p) => suma + p.n, 0)
  const contraido = movil && !abierto
  const verEstudiantes = (texto: string) =>
    !filtrando ? (
      <Button type="button" variant="link" color="primary" size="sm" className="h-auto shrink-0 px-0 text-foreground" onClick={onFiltrar}>
        {texto}
      </Button>
    ) : null

  // Escritorio: una línea («33 estudiantes con… · 12 estudiantes con…  Ver estudiantes»). Celular: contraído a una
  // línea («45 solicitudes pendientes  Ver ⌄», el enlace sigue filtrando); desplegado, el texto completo con
  // «Ver estudiantes» debajo y ⌃ para volver a contraerlo.
  return (
    <div
      role="status"
      className={cn(
        "mx-(--screen-spacing) mt-4 flex gap-3 rounded-md border border-yellow-stroke bg-yellow-22 px-4 py-2.5 text-sm sm:items-center",
        contraido ? "items-center" : "items-start",
      )}
    >
      <WarningIcon className={cn("size-5 shrink-0 text-yellow sm:mt-0", !contraido && "mt-px")} aria-hidden />
      {contraido ? (
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <p className="min-w-0 flex-1 truncate">
            <strong className="font-semibold">
              {total} {total === 1 ? "solicitud pendiente" : "solicitudes pendientes"}
            </strong>
          </p>
          {verEstudiantes("Ver")}
        </div>
      ) : (
        <div className="flex min-w-0 flex-1 flex-col items-start gap-1 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-3">
          <p className="min-w-0 flex-1">
            {partes.map((p, i) => (
              <span key={p.texto}>
                {i > 0 ? " · " : null}
                <strong className="font-semibold">{estudiantes(p.n)}</strong> {p.texto}
              </span>
            ))}
          </p>
          {verEstudiantes("Ver estudiantes")}
        </div>
      )}
      {movil ? (
        <Button
          type="button"
          variant="ghost"
          color="neutral"
          size="icon-sm"
          className="-my-1 -mr-2 shrink-0"
          aria-expanded={abierto}
          aria-label={abierto ? "Contraer el aviso" : "Ver el detalle del aviso"}
          onClick={() => setAbierto((v) => !v)}
        >
          <CaretDownIcon className={cn("transition-transform", abierto && "rotate-180")} />
        </Button>
      ) : null}
    </div>
  )
}
