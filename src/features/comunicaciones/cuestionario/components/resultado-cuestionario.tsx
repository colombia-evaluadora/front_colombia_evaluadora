import { format } from "date-fns"
import { Link } from "@tanstack/react-router"

import { Badge } from "@/components/ui/badge"
import { paths } from "@/config/paths"
import type { CuestionarioEstudiante } from "@/features/comunicaciones/cuestionario/api/types"

const numero = (n: number) => n.toLocaleString("es-CO", { maximumFractionDigits: 1 })

/**
 * W.19.CUE.3: sin publicar solo se informa la recepción; publicado, porcentaje, nota y comentarios.
 * Las soluciones, cuando cerraron las ventanas de todo el grupo.
 */
export function ResultadoCuestionario({ c, actividadId }: { c: CuestionarioEstudiante; actividadId: number }) {
  const r = c.resultado
  if (!r) return null
  return (
    <section className="space-y-3 rounded-md border p-4" aria-label="Estado de su intento">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-base font-semibold">Estado de su intento</h2>
        {/* La valoración por medio alternativo no tiene intento. */}
        {r.numero != null && r.finalizadoEn && (
          <span className="text-sm text-muted-foreground">
            Intento {r.numero} finalizado {format(new Date(r.finalizadoEn), "dd/MM HH:mm")}
          </span>
        )}
      </div>
      {r.publicado ? (
        <>
          <p className="flex flex-wrap items-center gap-2">
            <Badge variant="soft" color="success">
              Resultado publicado
            </Badge>
            <span className="font-semibold tabular-nums">
              {r.porcentaje != null && `${numero(r.porcentaje)} %`}
              {r.nota != null ? ` · ${numero(r.nota)}` : r.valoracion ? ` · ${r.valoracion}` : ""}
              {r.numero != null && ` (intento ${r.numero})`}
            </span>
          </p>
          {r.comentarios && (
            <div>
              <h3 className="text-sm font-medium">Comentarios del docente</h3>
              <p className="text-sm whitespace-pre-line">{r.comentarios}</p>
            </div>
          )}
        </>
      ) : (
        <p className="flex flex-wrap items-center gap-2 text-sm">
          <Badge variant="soft" color="info">
            Resultado en revisión
          </Badge>
          Sus respuestas fueron recibidas.
        </p>
      )}
      <div>
        <h3 className="text-sm font-medium">Soluciones</h3>
        {c.solucionesDisponibles && c.ultimoIntento ? (
          <Link
            className="text-sm font-medium text-primary hover:underline"
            to={paths.app.comunicacionesCuestionarioIntento.getHref(actividadId, c.ultimoIntento)}
          >
            Ver sus respuestas con las soluciones
          </Link>
        ) : (
          <p className="text-sm text-muted-foreground">Disponibles cuando cierren las ventanas de todo el grupo.</p>
        )}
      </div>
    </section>
  )
}
