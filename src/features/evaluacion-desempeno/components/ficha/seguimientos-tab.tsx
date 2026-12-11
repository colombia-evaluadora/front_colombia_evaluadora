import { useState, type ReactNode } from "react"

import { FichaDatos } from "@/components/ficha-datos"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { useNotify } from "@/components/notice/notice-context"
import { ChatTextIcon } from "@/components/ui/icons"
import { Skeleton } from "@/components/ui/skeleton"

import { useSeguimientosQuery } from "@/features/evaluacion-desempeno/api/query/use-evaluaciones-query"
import type { Seguimiento } from "@/features/evaluacion-desempeno/api/types"
import { BarraPestana, BotonAccionPestana, BotonConMotivo } from "@/features/evaluacion-desempeno/components/ficha/barra-pestana"
import { DialogRegistrarSeguimiento } from "@/features/evaluacion-desempeno/components/ficha/dialog-seguimiento"
import type { PestanaFichaProps } from "@/features/evaluacion-desempeno/components/ficha/mapa-pestanas"
import { DialogObservacionesEvaluado } from "@/features/evaluacion-desempeno/components/mi-evaluacion/dialogos-mi-evaluacion"
import { fecha } from "@/features/evaluacion-desempeno/lib/formato"

const texto = (t: string | null) => t || "—"

/**
 * Seguimientos (D.2.FIC.4): todos los ítems del cronograma congelado, también los que aún no se registran
 * («Seguimiento II · hasta el 30/09/2026 · Aún no registrado»). Lo registrado es de solo lectura (Regla 16). El
 * evaluador registra el seguimiento y el apoyo sus observaciones con el mismo modal (D.2.FIC.14 y 14a); el evaluado
 * escribe las suyas en Mi evaluación con «Registrar observaciones» en cada seguimiento registrado (D.6.MIE.9 y 12).
 */
export function SeguimientosTab({ ficha }: PestanaFichaProps) {
  const { notify } = useNotify()
  const q = useSeguimientosQuery(ficha.id)
  const [registrar, setRegistrar] = useState(false)
  const [observar, setObservar] = useState<Seguimiento | null>(null)
  const evaluado = ficha.funcion === "EVALUADO"
  const comoApoyo = ficha.funcion === "APOYO"
  const puede = comoApoyo ? ficha.puede.observarSeguimiento : ficha.puede.registrarSeguimiento

  // «Registrar seguimiento» va en la línea del primer seguimiento, a la derecha, para no dejar una fila vacía encima;
  // sin seguimientos que mostrar, va en su propia barra.
  const registrarBoton = (
    <BotonAccionPestana
      visible={ficha.funcion === "EVALUADOR" || comoApoyo}
      disabled={!puede}
      motivo={
        ficha.estado !== "EN_SEGUIMIENTO"
          ? "Los seguimientos se registran con la evaluación En seguimiento."
          : "No hay seguimientos por registrar: los de las etapas ya iniciadas están registrados."
      }
      onClick={() => setRegistrar(true)}
    >
      Registrar seguimiento
    </BotonAccionPestana>
  )
  const sinItems = q.isError || q.data?.length === 0

  return (
    <div className="flex flex-col gap-4">
      {sinItems ? <BarraPestana>{registrarBoton}</BarraPestana> : null}
      {q.isError ? <ErrorNoticeBanner error={q.error} /> : null}
      {q.isPending ? <Skeleton className="h-64 w-full" /> : null}
      {q.data?.length === 0 ? <p className="text-sm text-muted-foreground">El cronograma del ciclo no tiene etapas de seguimiento.</p> : null}
      {q.data?.map((s, i) => (
        <ItemSeguimiento
          key={s.id}
          s={s}
          hoy={ficha.hoy}
          accion={
            <>
              {i === 0 ? registrarBoton : null}
              {/* El evaluado escribe sus observaciones en cada seguimiento registrado, una vez y hasta el cierre de la
              etapa (D.6.MIE.9 y 12). */}
              {evaluado && s.registrado ? (
                <BotonConMotivo
                  variant="outline"
                  color="neutral"
                  icono={<ChatTextIcon data-icon="inline-start" />}
                  disabled={!s.puedeObservarEvaluado}
                  motivo={
                    s.observacionesEvaluado
                      ? "Ya registró sus observaciones en este seguimiento."
                      : `Las observaciones se registraban hasta el ${fecha(s.observacionesEvaluadoHasta)}, cierre de la etapa.`
                  }
                  onClick={() => setObservar(s)}
                >
                  Registrar observaciones
                </BotonConMotivo>
              ) : null}
            </>
          }
        />
      ))}

      {observar ? (
        <DialogObservacionesEvaluado
          seguimiento={observar}
          onClose={() => setObservar(null)}
          onHecho={() => {
            setObservar(null)
            notify("Observaciones registradas.", { variant: "success" })
          }}
        />
      ) : null}
      {registrar && (
        <DialogRegistrarSeguimiento
          ficha={ficha}
          onClose={() => setRegistrar(false)}
          onHecho={() => {
            setRegistrar(false)
            notify(comoApoyo ? "Observaciones del apoyo registradas." : "Seguimiento registrado.", { variant: "success" })
          }}
        />
      )}
    </div>
  )
}

function ItemSeguimiento({ s, hoy, accion }: { s: Seguimiento; hoy: string; accion?: ReactNode }) {
  const titulo = s.registrado ? `${s.etapa} · ${fecha(s.fecha)}` : `${s.etapa} · hasta el ${fecha(s.hasta)}`
  return (
    <section className="flex flex-col gap-3" aria-label={titulo}>
      <div className="flex flex-wrap items-end justify-between gap-2 border-b border-border pb-2">
        <h3 className="flex flex-wrap items-baseline gap-x-2 text-base font-medium">
          {titulo}
          {s.registrado ? null : <span className="text-sm font-normal text-muted-foreground">Aún no registrado</span>}
        </h3>
        <div className="flex flex-wrap items-end justify-end gap-2">{accion}</div>
      </div>
      {s.registrado || s.observacionesApoyo ? (
        <FichaDatos
          datos={[
            ...(s.registrado
              ? [
                  { etiqueta: "Observaciones del evaluador", valor: texto(s.observacionesEvaluador), ancho: true },
                  { etiqueta: "Acuerdos", valor: texto(s.acuerdos) },
                  {
                    etiqueta: "Observaciones del evaluado",
                    // Mientras la etapa sigue abierta, se dice hasta cuándo puede escribirlas (D.6.MIE.12).
                    valor:
                      s.observacionesEvaluado ||
                      (hoy <= s.observacionesEvaluadoHasta ? `Las registra el evaluado, hasta el ${fecha(s.observacionesEvaluadoHasta)}.` : "—"),
                  },
                ]
              : []),
            {
              etiqueta: "Observaciones del apoyo",
              valor: s.observacionesApoyo ? `${s.observacionesApoyo}${s.fechaApoyo ? ` (${fecha(s.fechaApoyo)})` : ""}` : "—",
              ancho: true,
            },
          ]}
        />
      ) : null}
    </section>
  )
}
