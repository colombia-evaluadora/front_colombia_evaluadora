import { format } from "date-fns"
import { Link, useNavigate } from "@tanstack/react-router"

import { FichaDatos } from "@/components/ficha-datos"
import { TableScreen, TableScreenBody, TableScreenHeader, TableScreenTitle } from "@/components/layout/table-screen"
import { NoticeOutlet, NoticeProvider, useNotify } from "@/components/notice/notice-context"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ArrowCounterClockwiseIcon, ArrowLeftIcon, ControlPointIcon } from "@/components/ui/icons"
import { Spinner } from "@/components/ui/spinner"
import { paths } from "@/config/paths"
import { getErrorMessage } from "@/lib/api-client"
import { cuestionarioInicioRoute } from "@/router"
import { useIniciarIntento } from "@/features/comunicaciones/cuestionario/api/mutations/use-acciones-intento"
import { useCuestionarioEstudianteQuery } from "@/features/comunicaciones/cuestionario/api/query/use-cuestionario-estudiante-query"
import type { CuestionarioEstudiante, EstadoCuestionarioEstudiante } from "@/features/comunicaciones/cuestionario/api/types"
import { ResultadoCuestionario } from "@/features/comunicaciones/cuestionario/components/resultado-cuestionario"
import { accionInicio } from "@/features/comunicaciones/cuestionario/lib/intento"

const ESTADO: Record<EstadoCuestionarioEstudiante, { label: string; color: "success" | "info" | "muted" }> = {
  DISPONIBLE: { label: "Disponible", color: "success" },
  POR_ABRIR: { label: "Por abrir", color: "info" },
  CERRADO: { label: "Cerrado", color: "muted" },
}

const fechaHora = (iso: string) => format(new Date(iso), "dd/MM HH:mm")

/** W.19.CUE.1 y W.19.CUE.3: instrucciones, límites e intentos; debajo, el estado del último intento. */
export function CuestionarioInicioPage() {
  return (
    <NoticeProvider>
      <Contenido />
    </NoticeProvider>
  )
}

function Contenido() {
  const { actividadId } = cuestionarioInicioRoute.useParams()
  const q = useCuestionarioEstudianteQuery(Number(actividadId))

  if (q.isPending) return <Spinner className="m-6" />
  if (q.isError || !q.data) {
    return (
      <p className="p-6 text-sm text-muted-foreground">
        {q.isError ? getErrorMessage(q.error) : "El cuestionario no existe."}{" "}
        <button type="button" onClick={() => void q.refetch()} className="font-medium text-primary underline">
          Reintentar
        </button>
      </p>
    )
  }
  return <Inicio c={q.data} actividadId={Number(actividadId)} />
}

function Inicio({ c, actividadId }: { c: CuestionarioEstudiante; actividadId: number }) {
  const { notify } = useNotify()
  const navigate = useNavigate()
  const iniciar = useIniciarIntento(actividadId)
  const accion = accionInicio(c)
  const estado = ESTADO[c.estado]
  const irAlIntento = (pk: number) =>
    void navigate({ to: paths.app.comunicacionesCuestionarioIntento.getHref(actividadId, pk) })

  return (
    <TableScreen>
      <TableScreenHeader>
        <TableScreenTitle
          action={
            <Button
              size="sm"
              variant="outline"
              color="neutral"
              render={<Link to={paths.app.comunicacionesEspacios.getHref()} />}
              nativeButton={false}
            >
              <ArrowLeftIcon data-icon="inline-start" aria-hidden />
              Volver
            </Button>
          }
        >
          <span className="flex min-w-0 items-center gap-2">
            <span className="min-w-0 truncate">{[c.titulo, c.grupo, c.asignatura].filter(Boolean).join(" · ")}</span>
            <Badge variant="soft" color={estado.color} className="shrink-0">
              {estado.label}
            </Badge>
          </span>
        </TableScreenTitle>
        <NoticeOutlet className="mx-(--screen-spacing) my-4" />
      </TableScreenHeader>
      <TableScreenBody contentClassName="space-y-4">
        <section className="space-y-1">
          <h2 className="text-base font-semibold">Instrucciones</h2>
          <p className="text-sm whitespace-pre-line">{c.instrucciones}</p>
        </section>
        <FichaDatos
          datos={[
            { etiqueta: "Abre", valor: fechaHora(c.apertura) },
            { etiqueta: "Cierra", valor: fechaHora(c.cierre) },
            { etiqueta: "Duración", valor: c.duracionMin ? `${c.duracionMin} minutos por intento` : "Sin límite de tiempo" },
            { etiqueta: "Intentos", valor: `usó ${c.intentosUsados} de ${c.intentosPermitidos}` },
          ]}
        />
        {accion && (
          <div className="flex justify-end">
            {accion === "REANUDAR" ? (
              <Button onClick={() => irAlIntento(c.intentoEnCurso ?? 0)}>
                <ArrowCounterClockwiseIcon data-icon="inline-start" aria-hidden />
                Reanudar intento
              </Button>
            ) : (
              <Button
                disabled={iniciar.isPending}
                aria-busy={iniciar.isPending}
                onClick={() =>
                  iniciar.mutate(undefined, {
                    onSuccess: (r) => irAlIntento(r.pkIntento),
                    onError: (e) => notify(getErrorMessage(e), { variant: "error" }),
                  })
                }
              >
                <ControlPointIcon data-icon="inline-start" aria-hidden />
                Nuevo intento
              </Button>
            )}
          </div>
        )}
        {c.resultado && <ResultadoCuestionario c={c} actividadId={actividadId} />}
      </TableScreenBody>
    </TableScreen>
  )
}
