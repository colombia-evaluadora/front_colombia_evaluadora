import { Link } from "@tanstack/react-router"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { paths } from "@/config/paths"
import { useMisPuestosQuery } from "@/features/comunicaciones/procesos/api/puesto-jornada"
import { horarioPuesto } from "@/features/comunicaciones/procesos/lib/puestos"

/**
 * Puestos de votación donde la persona es jurado (M.4.PUE.3), en la pestaña Mis procesos. Sin puestos no
 * muestra nada: la mayoría de las personas no son jurado.
 */
export function MisPuestos() {
  const q = useMisPuestosQuery()
  const puestos = (q.data ?? []).filter((p) => p.estado !== "CERRADO")
  if (!puestos.length) return null
  return (
    <section aria-labelledby="mis-puestos" className="flex flex-col gap-2 pt-2">
      <h2 id="mis-puestos" className="text-base font-semibold">Mis puestos de votación</h2>
      {puestos.map((p) => (
        <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-4">
          <div>
            <p className="font-medium">
              {p.nombre} · {p.lugar}{" "}
              <Badge variant="soft" color={p.estado === "ABIERTO" ? "success" : "neutral"}>
                {p.estado === "ABIERTO" ? "Abierto" : "Borrador"}
              </Badge>
            </p>
            <p className="text-sm text-muted-foreground">
              {p.procesoNombre} · {p.eleccionNombre} · {horarioPuesto(p)}
            </p>
          </div>
          <Button size="sm" nativeButton={false} render={<Link to={paths.app.comunicacionesPuestoJornada.getHref(p.id)} />}>
            Atender puesto
          </Button>
        </div>
      ))}
    </section>
  )
}
