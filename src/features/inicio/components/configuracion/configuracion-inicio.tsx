import { useState } from "react"

import { MarcoOpciones } from "@/components/marco-opciones"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { IconoAyuda } from "@/components/titulo-con-ayuda"
import { useNotify } from "@/components/notice/notice-context"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { FloppyDiskIcon, LockIcon, SpinnerIcon, XIcon } from "@/components/ui/icons"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"

import { useGuardarCorte, useGuardarIndicadoresApagados } from "@/features/inicio/api/mutations/configuracion"
import { useCorteQuery, useIndicadoresApagadosQuery } from "@/features/inicio/api/query/use-configuracion-query"
import type { ContextoInicio, CorteIndicadores, IndicadoresApagados, ModoConfiguracion } from "@/features/inicio/api/types/inicio"

// Textos de la ⓘ del prototipo (H.1.ATE.1); el del corte sin «13»: aquí son 15 indicadores.
const AYUDA_APAGADOS =
  "Indicadores que nacen apagados. Horas efectivas: horas programadas del horario de clase frente a las dictadas; lo enciende el Administrador territorial y lo ve el Supervisor territorial."
const AYUDA_CORTE =
  "Cada cuánto se miden los indicadores territoriales (matrícula contratada, extraedad, inclusión, planes, registro de asistencia y alertas) y qué día del mes. Rige desde el siguiente corte."

const soloDigitos = (v: string) => v.replace(/\D/g, "").slice(0, 2)

function Candado({ visible }: { visible: boolean }) {
  if (!visible) return null
  return <LockIcon aria-label="Solo lectura" className="absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" />
}

function Tarjeta({ titulo, ayuda, children }: { titulo: string; ayuda: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4">
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-sm font-semibold">{titulo}</h3>
        <IconoAyuda titulo={titulo} ayuda={ayuda} />
      </div>
      {children}
    </section>
  )
}

interface BotonesGuardarProps {
  /** Hay algo distinto de lo guardado: aparece Cancelar. */
  cambios: boolean
  habilitado: boolean
  guardando: boolean
  onCancelar: () => void
  onGuardar: () => void
}

/** Sin cambios solo Guardar, deshabilitado; con cambios, Cancelar (vuelve a lo guardado) y Guardar (CLAUDE.md §13). */
function BotonesGuardar({ cambios, habilitado, guardando, onCancelar, onGuardar }: BotonesGuardarProps) {
  return (
    <div className="flex flex-wrap gap-2">
      {cambios && (
        <Button type="button" size="sm" variant="outline" color="neutral" disabled={guardando} onClick={onCancelar}>
          <XIcon data-icon="inline-start" />
          Cancelar
        </Button>
      )}
      <Button type="button" size="sm" color="primary" variant="fill" disabled={!habilitado || guardando} onClick={onGuardar}>
        {guardando ? <SpinnerIcon data-icon="inline-start" className="animate-spin" /> : <FloppyDiskIcon data-icon="inline-start" />}
        Guardar
      </Button>
    </div>
  )
}

function NotaSoloConsulta() {
  return <p className="text-xs text-muted-foreground">Solo consulta: lo cambia el Administrador territorial.</p>
}

/** Indicadores apagados (Regla 43): hoy solo Horas efectivas, apagada por defecto; vale para todo el territorio. */
function FormApagados({ actual, modo }: { actual: IndicadoresApagados; modo: ModoConfiguracion }) {
  const { notify } = useNotify()
  const [horas, setHoras] = useState(actual.horasEfectivas)
  const [error, setError] = useState<unknown>(null)
  const guardar = useGuardarIndicadoresApagados({
    mutationConfig: { onSuccess: () => notify("Indicadores apagados guardados."), onError: setError },
  })
  const consulta = modo === "CONSULTAR"
  return (
    <Tarjeta titulo="Indicadores apagados" ayuda={AYUDA_APAGADOS}>
      <ErrorNoticeBanner error={error} />
      <MarcoOpciones id="inicio-horas-efectivas-marco" label="Horas efectivas" required soloLectura={consulta}>
        <label
          htmlFor="inicio-horas-efectivas"
          className="flex w-fit cursor-pointer items-center gap-2 text-sm has-disabled:cursor-not-allowed has-disabled:opacity-60"
        >
          <Switch
            round
            id="inicio-horas-efectivas"
            aria-labelledby="inicio-horas-efectivas-marco-label"
            checked={horas}
            disabled={consulta}
            onCheckedChange={setHoras}
          />
          {horas ? "Sí" : "No"}
        </label>
      </MarcoOpciones>
      {consulta && <NotaSoloConsulta />}
      {!consulta && (
        <BotonesGuardar
          cambios={horas !== actual.horasEfectivas}
          habilitado={horas !== actual.horasEfectivas}
          guardando={guardar.isPending}
          onCancelar={() => {
            setError(null)
            setHoras(actual.horasEfectivas)
          }}
          onGuardar={() => {
            setError(null)
            guardar.mutate({ horasEfectivas: horas })
          }}
        />
      )}
    </Tarjeta>
  )
}

/** Corte de los 15 indicadores territoriales: Meses entre cortes (1 a 12) y Día del corte (1 a 28). */
function FormCorte({ actual, modo }: { actual: CorteIndicadores; modo: ModoConfiguracion }) {
  const { notify } = useNotify()
  const [meses, setMeses] = useState(String(actual.mesesEntreCortes))
  const [dia, setDia] = useState(String(actual.diaCorte))
  const [error, setError] = useState<unknown>(null)
  const guardar = useGuardarCorte({ mutationConfig: { onSuccess: () => notify("Corte de los indicadores guardado."), onError: setError } })
  const consulta = modo === "CONSULTAR"
  const errorMeses = Number(meses) >= 1 && Number(meses) <= 12 ? null : "Entre 1 y 12."
  const errorDia = Number(dia) >= 1 && Number(dia) <= 28 ? null : "Entre 1 y 28."
  const cambios = Number(meses) !== actual.mesesEntreCortes || Number(dia) !== actual.diaCorte
  return (
    <Tarjeta titulo="Corte de los indicadores" ayuda={AYUDA_CORTE}>
      <ErrorNoticeBanner error={error} />
      {/* Uno debajo del otro: en la columna de 300 px el rótulo flotante no cabe en media columna. */}
      <div className="flex flex-col gap-4 pt-2">
        <Field variant="outlined" data-invalid={Boolean(errorMeses) || undefined}>
          <FieldLabel htmlFor="inicio-corte-meses">Meses entre cortes*</FieldLabel>
          <div className="relative">
            <Input
              placeholder="Agregar"
              id="inicio-corte-meses"
              inputMode="numeric"
              disabled={consulta}
              className={consulta ? "pr-9" : undefined}
              value={meses}
              aria-invalid={Boolean(errorMeses)}
              onChange={(e) => setMeses(soloDigitos(e.target.value))}
            />
            <Candado visible={consulta} />
          </div>
          {errorMeses && <FieldError>{errorMeses}</FieldError>}
        </Field>
        <Field variant="outlined" data-invalid={Boolean(errorDia) || undefined}>
          <FieldLabel htmlFor="inicio-corte-dia">Día del corte*</FieldLabel>
          <div className="relative">
            <Input
              placeholder="Agregar"
              id="inicio-corte-dia"
              inputMode="numeric"
              disabled={consulta}
              className={consulta ? "pr-9" : undefined}
              value={dia}
              aria-invalid={Boolean(errorDia)}
              onChange={(e) => setDia(soloDigitos(e.target.value))}
            />
            <Candado visible={consulta} />
          </div>
          {errorDia && <FieldError>{errorDia}</FieldError>}
        </Field>
      </div>
      {consulta ? (
        <NotaSoloConsulta />
      ) : (
        <p className="text-xs text-muted-foreground">Vale para los 15 indicadores territoriales y queda en la Bitácora.</p>
      )}
      {!consulta && (
        <BotonesGuardar
          cambios={cambios}
          habilitado={cambios && !errorMeses && !errorDia}
          guardando={guardar.isPending}
          onCancelar={() => {
            setError(null)
            setMeses(String(actual.mesesEntreCortes))
            setDia(String(actual.diaCorte))
          }}
          onGuardar={() => {
            setError(null)
            guardar.mutate({ mesesEntreCortes: Number(meses), diaCorte: Number(dia) })
          }}
        />
      )}
    </Tarjeta>
  )
}

/**
 * Configuración del inicio (columna derecha, siempre visible y no plegable): Indicadores apagados y Corte de los
 * indicadores. La edita el Administrador territorial y la consulta el Supervisor territorial; los demás roles no
 * la ven (Administración del Sistema, Sección 4.5).
 */
export function ConfiguracionInicio({ config }: { config: NonNullable<ContextoInicio["configuracionInicio"]> }) {
  const apagados = useIndicadoresApagadosQuery()
  const corte = useCorteQuery()
  return (
    <section aria-labelledby="inicio-configuracion" className="flex flex-col gap-3">
      <h2 id="inicio-configuracion" className="text-base font-semibold">
        Configuración del inicio
      </h2>
      {apagados.data ? (
        <FormApagados key={String(apagados.data.horasEfectivas)} actual={apagados.data} modo={config.indicadoresApagados} />
      ) : (
        <Skeleton className="h-24 rounded-lg" />
      )}
      {corte.data ? (
        <FormCorte key={`${corte.data.mesesEntreCortes}-${corte.data.diaCorte}`} actual={corte.data} modo={config.corte} />
      ) : (
        <Skeleton className="h-32 rounded-lg" />
      )}
    </section>
  )
}
