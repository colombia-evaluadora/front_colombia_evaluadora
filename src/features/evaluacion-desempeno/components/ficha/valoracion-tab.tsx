import { useState, type ReactNode } from "react"
import { useStore } from "@tanstack/react-form"

import { FichaDatos } from "@/components/ficha-datos"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { useNotify } from "@/components/notice/notice-context"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ArrowCounterClockwiseIcon, CheckIcon, FloppyDiskIcon } from "@/components/ui/icons"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { getErrorMessage } from "@/lib/api-client"
import { cn } from "@/lib/utils"

import { useDeshacerBasePreliminar, useGuardarBorradorValoracion, type BorradorValoracion } from "@/features/evaluacion-desempeno/api/mutations/valoracion"
import { useEvidenciasQuery } from "@/features/evaluacion-desempeno/api/query/use-evaluaciones-query"
import { useValoracionesQuery } from "@/features/evaluacion-desempeno/api/query/use-valoracion-query"
import type { FichaEvaluacion, ResultadoRegistroValoracion, Valoracion, ValoracionesEvaluacion } from "@/features/evaluacion-desempeno/api/types"
import { AvisoPestana, BotonConMotivo } from "@/features/evaluacion-desempeno/components/ficha/barra-pestana"
import { DialogAvisoConsecutiva, DialogRegistrarValoracion } from "@/features/evaluacion-desempeno/components/ficha/dialogos-valoracion"
import type { PestanaFichaProps } from "@/features/evaluacion-desempeno/components/ficha/mapa-pestanas"
import { TablaCompetenciasEditable, TablaCompetenciasLectura } from "@/features/evaluacion-desempeno/components/ficha/tabla-competencias"
import { useFormCompetencias, type ValoresCompetencias } from "@/features/evaluacion-desempeno/hooks/use-form-competencias"
import { useLista } from "@/features/evaluacion-desempeno/hooks/use-lista"
import { decimales, fecha } from "@/features/evaluacion-desempeno/lib/formato"
import { calcularValoracion, calificacionFinal, nivelDe, OBSERVACIONES_GENERALES_MAX } from "@/features/evaluacion-desempeno/lib/valoracion"

/**
 * Valoración (D.2.FIC.5, 5a, 5a-bis, 5b, 6, 6a y 15): solo la recibe el evaluador (Regla 3; el back responde 403 al
 * apoyo, al superior y a quien administra). Un bloque por valoración del ciclo con su peso y estado; la que está en
 * borrador se escribe aquí: puntaje, sustento y evidencias por competencia, con la vista previa de promedios,
 * calificación y nivel (lo que vale es lo que calcula el back). En Mi evaluación (fase 4) el evaluado la ve en solo
 * lectura desde Notificada.
 */
export function ValoracionTab({ ficha }: PestanaFichaProps) {
  const q = useValoracionesQuery(ficha.id)
  const [elegidaId, setElegidaId] = useState<number | null>(null)
  const [aviso, setAviso] = useState<ResultadoRegistroValoracion | null>(null)

  if (q.isError) return <ErrorNoticeBanner error={q.error} />
  if (!q.data) return <Skeleton className="h-96 w-full" />
  const data = q.data
  if (data.reservada) return <AvisoPestana>Su valoración se verá cuando la evaluación esté notificada.</AvisoPestana>
  if (!data.valoraciones.length) return <AvisoPestana>El cronograma del ciclo no tiene etapas de valoración.</AvisoPestana>

  const porDefecto = data.valoraciones.find((v) => v.puedeEditar) ?? data.valoraciones.at(-1)!
  const actual = data.valoraciones.find((v) => v.id === elegidaId) ?? porDefecto
  const selector = <SelectorValoraciones valoraciones={data.valoraciones} actual={actual} onElegir={setElegidaId} />

  return (
    <div className="flex flex-col gap-4">
      {actual.puedeEditar ? (
        <BorradorValoracion
          // Se vuelve a montar cuando cambia lo guardado (guardar, usar la preliminar como base, deshacer).
          key={`${actual.id}:${JSON.stringify(actual.competencias)}:${actual.observacionesGenerales}`}
          ficha={ficha}
          data={data}
          valoracion={actual}
          selector={selector}
          onRegistrada={(r) => r.avisoConsecutiva && setAviso(r)}
        />
      ) : (
        <ValoracionLectura data={data} valoracion={actual} selector={selector} />
      )}
      {aviso ? <DialogAvisoConsecutiva evaluado={ficha.evaluado.nombre} resultado={aviso} onClose={() => setAviso(null)} /> : null}
    </div>
  )
}

/** «Valoración I · 40 % · Registrada | Valoración final · 60 % · Borrador» (D.2.FIC.5). */
function SelectorValoraciones({ valoraciones, actual, onElegir }: { valoraciones: Valoracion[]; actual: Valoracion; onElegir: (id: number) => void }) {
  if (valoraciones.length < 2) {
    const v = valoraciones[0]
    return <span className="text-sm font-medium">{`${v.nombre} · ${v.peso} % · ${v.estado === "REGISTRADA" ? "Registrada" : "Borrador"}`}</span>
  }
  return (
    <div role="group" aria-label="Valoraciones del ciclo" className="inline-flex flex-wrap">
      {valoraciones.map((v, i) => {
        const activa = v.id === actual.id
        return (
          <button
            key={v.id}
            type="button"
            aria-pressed={activa}
            onClick={() => onElegir(v.id)}
            className={cn(
              "h-10 border px-4 text-sm transition-colors focus-visible:z-20 focus-visible:ring-2 focus-visible:ring-ring/20 focus-visible:outline-none",
              activa ? "relative z-10 border-primary bg-primary-22 text-primary" : "border-input bg-background text-foreground hover:bg-primary-22",
              i > 0 && "-ml-px",
              i === 0 && "rounded-l-sm",
              i === valoraciones.length - 1 && "rounded-r-sm",
            )}
          >
            {`${v.nombre} · ${v.peso} % · ${v.estado === "REGISTRADA" ? "Registrada" : "Borrador"}`}
          </button>
        )
      })}
    </div>
  )
}

/** Línea de la pestaña: el selector de valoraciones a la izquierda y las acciones a la derecha. */
function Barra({ selector, children }: { selector: ReactNode; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      {selector}
      <div className="flex flex-wrap items-center justify-end gap-2">{children}</div>
    </div>
  )
}

function Dato({ etiqueta, valor, destacado }: { etiqueta: string; valor: string; destacado?: boolean }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <span className="text-xs text-muted-foreground">{etiqueta}</span>
      <span className={cn("text-lg font-semibold tabular-nums", destacado && "text-primary")}>{valor}</span>
    </div>
  )
}

/** Promedios, peso, calificación de esta valoración, final y nivel (D.2.FIC.5 y 5a). */
function Resultados({ data, valoracion, calculo }: { data: ValoracionesEvaluacion; valoracion: Valoracion; calculo: { promedioFuncional: number | null; promedioComportamental: number | null; calificacion: number | null } }) {
  const niveles = useLista("ED_NIVEL_DESEMPENO")
  const otras = data.valoraciones.filter((v) => v.id !== valoracion.id)
  const final = calificacionFinal(data.valoraciones.map((v) => ({ peso: v.peso, calificacion: v.id === valoracion.id ? calculo.calificacion : v.calificacion })))
  const con = otras.length ? ` (con ${otras.map((v) => `la ${v.nombre}: ${decimales(v.calificacion)}`).join(", ")})` : ""
  return (
    <div className="grid grid-cols-2 gap-x-6 gap-y-3 rounded-md border border-border px-4 py-3 md:grid-cols-3 xl:grid-cols-6" aria-label="Resultado de la valoración">
      <Dato etiqueta="Promedio funcional" valor={decimales(calculo.promedioFuncional)} />
      <Dato etiqueta="Promedio comportamental" valor={decimales(calculo.promedioComportamental)} />
      <Dato etiqueta="Peso de la valoración" valor={`${valoracion.peso} %`} />
      <Dato etiqueta="Calificación de esta valoración" valor={decimales(calculo.calificacion)} />
      <Dato etiqueta={`Calificación final${con}`} valor={final == null ? "—" : String(final)} destacado />
      <Dato etiqueta="Nivel de desempeño" valor={niveles.etiqueta(nivelDe(final))} />
    </div>
  )
}

const valoresDe = (v: Valoracion): ValoresCompetencias => ({
  competencias: v.competencias.map((c) => ({
    competenciaId: c.id,
    puntaje: c.puntaje == null ? "" : String(c.puntaje),
    sustento: c.sustento,
    evidencias: c.evidencias.map((x) => x.id),
  })),
  observaciones: v.observacionesGenerales ?? "",
})

function BorradorValoracion({
  ficha,
  data,
  valoracion,
  selector,
  onRegistrada,
}: {
  ficha: FichaEvaluacion
  data: ValoracionesEvaluacion
  valoracion: Valoracion
  selector: ReactNode
  onRegistrada: (r: ResultadoRegistroValoracion) => void
}) {
  const { notify } = useNotify()
  const evidencias = useEvidenciasQuery(ficha.id)
  const guardar = useGuardarBorradorValoracion()
  const deshacer = useDeshacerBasePreliminar()
  const [registrar, setRegistrar] = useState<{ borrador: BorradorValoracion | null } | null>(null)
  const inicial = valoresDe(valoracion)
  const final = valoracion.tipo === "VALORACION_FINAL"

  const { form, cambios, enviar } = useFormCompetencias(inicial, "El puntaje", (valores, modo) => {
    const cambiado = JSON.stringify(valores) !== JSON.stringify(inicial)
    if (modo === "completo") return setRegistrar({ borrador: cambiado ? valores : null })
    guardar.mutate(
      { valoracionId: valoracion.id, borrador: valores },
      {
        onSuccess: () => notify("Borrador guardado. Solo lo ve el evaluador.", { variant: "success" }),
        onError: (e) => notify(getErrorMessage(e), { variant: "error" }),
      },
    )
  })
  const valores = useStore(form.store, (s) => s.values)
  const calculo = calcularValoracion(
    valoracion.competencias.map((c, i) => {
      const p = valores.competencias[i]?.puntaje ?? ""
      return { tipo: c.tipo, peso: c.pesoRelativo, puntaje: p === "" ? null : Number(p) }
    }),
  )

  return (
    <>
      {valoracion.basePreliminar ? (
        <AvisoPestana
          accion={
            <Button
              size="sm"
              variant="outline"
              color="neutral"
              disabled={deshacer.isPending}
              onClick={() =>
                deshacer.mutate(valoracion.id, {
                  onSuccess: () => notify("Se restauró su borrador anterior.", { variant: "info" }),
                  onError: (e) => notify(getErrorMessage(e), { variant: "error" }),
                })
              }
            >
              {deshacer.isPending ? <Spinner data-icon="inline-start" /> : <ArrowCounterClockwiseIcon data-icon="inline-start" />}
              Deshacer
            </Button>
          }
        >
          Se copió la valoración preliminar de {valoracion.basePreliminar.autor} a su borrador.
        </AvisoPestana>
      ) : null}
      <Barra selector={selector}>
        <Badge variant="soft" color="info">
          Borrador: solo lo ve el evaluador
        </Badge>
        <BotonConMotivo variant="outline" color="neutral" icono={<FloppyDiskIcon data-icon="inline-start" />} disabled={!cambios} pendiente={guardar.isPending} onClick={() => enviar("borrador")}>
          Guardar borrador
        </BotonConMotivo>
        <BotonConMotivo
          icono={<CheckIcon data-icon="inline-start" />}
          disabled={!valoracion.puedeRegistrar || guardar.isPending}
          motivo={valoracion.motivoNoRegistra}
          onClick={() => enviar("completo")}
        >
          {final ? "Registrar valoración final" : "Registrar valoración intermedia"}
        </BotonConMotivo>
      </Barra>
      <form
        id="desempeno-valoracion"
        noValidate
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          enviar("borrador")
        }}
      >
        <TablaCompetenciasEditable
          form={form}
          competencias={valoracion.competencias}
          evidencias={(evidencias.data ?? []).map((x) => ({ id: x.id, descripcion: x.descripcion }))}
          etiquetas={{ puntaje: "Puntaje (1 a 100)", sustento: "Sustento (20 a 1000 caracteres)", evidencias: "Evidencias" }}
        />
        <Resultados data={data} valoracion={valoracion} calculo={calculo} />
        <form.AppField name="observaciones">
          {(f) => <f.TextareaField label="Observaciones generales" rows={3} maxLength={OBSERVACIONES_GENERALES_MAX} placeholder="Agregar" />}
        </form.AppField>
      </form>
      {registrar ? (
        <DialogRegistrarValoracion
          valoracion={valoracion}
          evaluado={ficha.evaluado.nombre}
          borrador={registrar.borrador}
          onClose={() => setRegistrar(null)}
          onHecho={(r) => {
            setRegistrar(null)
            notify(
              final ? "Valoración final registrada. La evaluación quedó Valorada: ya se puede notificar." : `${valoracion.nombre} registrada. La evaluación sigue En seguimiento.`,
              { variant: "success" },
            )
            onRegistrada(r)
          }}
        />
      ) : null}
    </>
  )
}

/** Valoración registrada (o la que el evaluador ya no puede escribir): solo lectura con el nivel por competencia. */
function ValoracionLectura({ data, valoracion, selector }: { data: ValoracionesEvaluacion; valoracion: Valoracion; selector: ReactNode }) {
  return (
    <>
      <Barra selector={selector}>
        {valoracion.estado === "REGISTRADA" ? (
          <Badge variant="soft" color="success">
            {`Registrada el ${fecha(valoracion.registradaEl)}`}
          </Badge>
        ) : (
          <Badge variant="soft" color="neutral">
            Sin registrar
          </Badge>
        )}
      </Barra>
      <TablaCompetenciasLectura
        filas={valoracion.competencias.map((c) => ({ ...c, puntaje: c.puntaje, nivel: c.nivel }))}
        etiquetaPuntaje="Puntaje"
        conNivel
        storageKey="desempeno-valoracion-column-visibility"
      />
      <Resultados data={data} valoracion={valoracion} calculo={valoracion} />
      {valoracion.observacionesGenerales ? (
        <FichaDatos datos={[{ etiqueta: "Observaciones generales", valor: valoracion.observacionesGenerales, ancho: true }]} />
      ) : null}
    </>
  )
}
