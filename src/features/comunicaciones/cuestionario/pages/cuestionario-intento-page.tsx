import { useEffect, useState } from "react"
import { format } from "date-fns"
import { useNavigate } from "@tanstack/react-router"

import { TableScreen, TableScreenBody, TableScreenFooter, TableScreenHeader, TableScreenTitle } from "@/components/layout/table-screen"
import { NoticeOutlet, NoticeProvider, useNotify } from "@/components/notice/notice-context"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { ArrowLeftIcon, ArrowRightIcon, CheckIcon, ClockIcon, XIcon } from "@/components/ui/icons"
import { Spinner } from "@/components/ui/spinner"
import { paths } from "@/config/paths"
import { getErrorMessage } from "@/lib/api-client"
import { cn } from "@/lib/utils"
import { cuestionarioIntentoRoute } from "@/router"
import {
  useFinalizarIntento,
  useResponderPregunta,
} from "@/features/comunicaciones/cuestionario/api/mutations/use-acciones-intento"
import { useIntentoEstudianteQuery } from "@/features/comunicaciones/cuestionario/api/query/use-cuestionario-estudiante-query"
import type { IntentoEstudiante, RespuestaIntento } from "@/features/comunicaciones/cuestionario/api/types"
import { PreguntaIntentoCampo } from "@/features/comunicaciones/cuestionario/components/pregunta-intento"
import { useRelojIntento } from "@/features/comunicaciones/cuestionario/hooks/use-reloj-intento"
import { crearColaGuardado } from "@/features/comunicaciones/cuestionario/lib/cola-guardado"
import { conBorrador, estaRespondida, formatoReloj, sinResponder } from "@/features/comunicaciones/cuestionario/lib/intento"

/** W.19.CUE.2: presentación del intento, una pregunta a la vez, con el reloj del servidor y guardado automático. */
export function CuestionarioIntentoPage() {
  return (
    <NoticeProvider>
      <Contenido />
    </NoticeProvider>
  )
}

function Contenido() {
  const { intentoId } = cuestionarioIntentoRoute.useParams()
  const q = useIntentoEstudianteQuery(Number(intentoId))

  if (q.isPending) return <Spinner className="m-6" />
  if (q.isError || !q.data) {
    return (
      <p className="p-6 text-sm text-muted-foreground">
        {q.isError ? getErrorMessage(q.error) : "El intento no existe."}{" "}
        <button type="button" onClick={() => void q.refetch()} className="font-medium text-primary underline">
          Reintentar
        </button>
      </p>
    )
  }
  return <Intento intento={q.data} recibidoEn={q.dataUpdatedAt} onVencido={q.refetch} />
}

function Intento({
  intento: i,
  recibidoEn,
  onVencido,
}: {
  intento: IntentoEstudiante
  recibidoEn: number
  onVencido: () => unknown
}) {
  const { actividadId } = cuestionarioIntentoRoute.useParams()
  const navigate = useNavigate()
  const { notify } = useNotify()
  const [actual, setActual] = useState(0)
  const [confirmar, setConfirmar] = useState(false)
  const responder = useResponderPregunta(i.pkIntento)
  const finalizar = useFinalizarIntento(i.pkIntento)
  const enCurso = i.estado === "EN_CURSO"
  const restante = useRelojIntento(enCurso ? i.segundosRestantes : null, recibidoEn)
  const vencido = restante === 0
  const [borradores, setBorradores] = useState<Record<number, RespuestaIntento>>({})
  const [sinGuardar, setSinGuardar] = useState(0)
  const [cola] = useState(() =>
    crearColaGuardado<RespuestaIntento>(
      (r) =>
        responder.mutateAsync(r).catch((e) => {
          notify(getErrorMessage(e), { variant: "error" })
          throw e
        }),
      setSinGuardar,
    ),
  )
  const guardar = (r: RespuestaIntento, espera?: number) => {
    setBorradores((prev) => ({ ...prev, [r.pkPregunta]: r }))
    cola.programar(r.pkPregunta, r, espera)
  }
  const preguntas = i.preguntas.map((x) => conBorrador(x, borradores[x.pkPregunta]))
  const p = preguntas[actual]
  const total = preguntas.length
  const pendientes = sinResponder(preguntas)

  // Cerrar o recargar con respuestas sin confirmar pide confirmación.
  useEffect(() => {
    if (!enCurso || sinGuardar === 0) return
    const avisar = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener("beforeunload", avisar)
    return () => window.removeEventListener("beforeunload", avisar)
  }, [enCurso, sinGuardar])

  async function entregar() {
    if (!(await cola.vaciar())) {
      notify("No se pudieron guardar todas las respuestas. Revise la conexión e intente de nuevo.", { variant: "error" })
      return
    }
    finalizar.mutate(undefined, {
      onSuccess: volver,
      onError: (e) => notify(getErrorMessage(e), { variant: "error" }),
    })
  }
  const volver = () => void navigate({ to: paths.app.comunicacionesCuestionario.getHref(actividadId) })

  // Al llegar a cero se envía lo que esperaba y el servidor cierra el intento al releerlo.
  useEffect(() => {
    if (vencido) void cola.vaciar().then(() => onVencido())
  }, [vencido, onVencido, cola])

  return (
    <TableScreen>
      <TableScreenHeader>
        <TableScreenTitle
          action={
            enCurso ? (
              <span className="flex items-center gap-3 text-sm font-normal">
                <span
                  className={cn("flex items-center gap-1 font-semibold tabular-nums", (restante ?? 0) < 300 && "text-red")}
                  aria-label="Tiempo restante"
                  role="timer"
                >
                  <ClockIcon aria-hidden className="size-4" />
                  {formatoReloj(restante ?? 0)}
                </span>
                {sinGuardar > 0 ? (
                  <span className="text-yellow">Cambios sin guardar</span>
                ) : (
                  i.guardadoEn && (
                    <span className="text-muted-foreground">Guardado {format(new Date(i.guardadoEn), "HH:mm")}</span>
                  )
                )}
              </span>
            ) : (
              <Button size="sm" variant="outline" color="neutral" onClick={volver}>
                <ArrowLeftIcon data-icon="inline-start" aria-hidden />
                Volver
              </Button>
            )
          }
        >
          {i.titulo} · Intento {i.numero}
          {!enCurso && " · finalizado"}
        </TableScreenTitle>
        <NoticeOutlet className="mx-(--screen-spacing) my-4" />
      </TableScreenHeader>
      <TableScreenBody contentClassName="space-y-4">
        {p && (
          <PreguntaIntentoCampo
            key={p.pkPregunta}
            p={p}
            pkIntento={i.pkIntento}
            numero={actual + 1}
            total={total}
            soloLectura={!enCurso || vencido}
            onGuardar={guardar}
          />
        )}
      </TableScreenBody>
      <TableScreenFooter>
        <Button variant="outline" color="neutral" disabled={actual === 0} onClick={() => setActual(actual - 1)}>
          <ArrowLeftIcon data-icon="inline-start" aria-hidden />
          Anterior
        </Button>
        <nav aria-label="Preguntas" className="flex flex-wrap gap-1">
          {preguntas.map((x, n) => (
            <Button
              key={x.pkPregunta}
              size="icon-sm"
              variant={n === actual ? "fill" : estaRespondida(x) ? "soft" : "outline"}
              color={n === actual ? "primary" : "neutral"}
              aria-current={n === actual ? "step" : undefined}
              aria-label={`Pregunta ${n + 1}${estaRespondida(x) ? ", respondida" : ""}`}
              onClick={() => setActual(n)}
            >
              {n + 1}
            </Button>
          ))}
        </nav>
        <span className="flex gap-2">
          {actual < total - 1 && (
            <Button variant="outline" color="neutral" onClick={() => setActual(actual + 1)}>
              <ArrowRightIcon data-icon="inline-start" aria-hidden />
              Siguiente
            </Button>
          )}
          {enCurso && (
            <Button disabled={vencido || finalizar.isPending} onClick={() => setConfirmar(true)}>
              <CheckIcon data-icon="inline-start" aria-hidden />
              Finalizar
            </Button>
          )}
        </span>
      </TableScreenFooter>

      <AlertDialog open={confirmar} onOpenChange={setConfirmar}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Finalizar el intento</AlertDialogTitle>
            <AlertDialogDescription>
              {pendientes.length > 0
                ? `Sin responder: pregunta${pendientes.length > 1 ? "s" : ""} ${pendientes.join(", ")}. `
                : "Respondió todas las preguntas. "}
              Después de finalizar no podrá cambiar sus respuestas.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>
              <XIcon data-icon="inline-start" aria-hidden />
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction onClick={() => void entregar()}>
              <CheckIcon data-icon="inline-start" aria-hidden />
              Finalizar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </TableScreen>
  )
}
