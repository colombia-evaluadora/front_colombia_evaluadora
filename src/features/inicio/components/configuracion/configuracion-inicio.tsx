import { useState } from "react"

import { MarcoOpciones } from "@/components/marco-opciones"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { useNotify } from "@/components/notice/notice-context"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { FloppyDiskIcon, SpinnerIcon } from "@/components/ui/icons"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"

import { useGuardarCorte, useGuardarIndicadoresApagados } from "@/features/inicio/api/mutations/configuracion"
import { useCorteQuery, useIndicadoresApagadosQuery } from "@/features/inicio/api/query/use-configuracion-query"
import type { ContextoInicio, CorteIndicadores, IndicadoresApagados, ModoConfiguracion } from "@/features/inicio/api/types/inicio"

const soloDigitos = (v: string) => v.replace(/\D/g, "").slice(0, 2)

function Tarjeta({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4">
      <h3 className="text-sm font-semibold">{titulo}</h3>
      {children}
    </section>
  )
}

function BotonGuardar({ habilitado, guardando, onClick }: { habilitado: boolean; guardando: boolean; onClick: () => void }) {
  return (
    <Button type="button" size="sm" color="primary" variant="fill" className="w-fit" disabled={!habilitado || guardando} onClick={onClick}>
      {guardando ? <SpinnerIcon data-icon="inline-start" className="animate-spin" /> : <FloppyDiskIcon data-icon="inline-start" />}
      Guardar
    </Button>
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
    <Tarjeta titulo="Indicadores apagados">
      <ErrorNoticeBanner error={error} />
      <MarcoOpciones id="inicio-horas-efectivas-marco" label="Horas efectivas" required>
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
        <BotonGuardar
          habilitado={horas !== actual.horasEfectivas}
          guardando={guardar.isPending}
          onClick={() => {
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
    <Tarjeta titulo="Corte de los indicadores">
      <ErrorNoticeBanner error={error} />
      {/* Uno debajo del otro: en la columna de 300 px el rótulo flotante no cabe en media columna. */}
      <div className="flex flex-col gap-4 pt-2">
        <Field variant="outlined" data-invalid={Boolean(errorMeses) || undefined}>
          <FieldLabel htmlFor="inicio-corte-meses">Meses entre cortes</FieldLabel>
          <Input placeholder="Agregar"
            id="inicio-corte-meses"
            inputMode="numeric"
            disabled={consulta}
            value={meses}
            aria-invalid={Boolean(errorMeses)}
            onChange={(e) => setMeses(soloDigitos(e.target.value))}
          />
          {errorMeses && <FieldError>{errorMeses}</FieldError>}
        </Field>
        <Field variant="outlined" data-invalid={Boolean(errorDia) || undefined}>
          <FieldLabel htmlFor="inicio-corte-dia">Día del corte</FieldLabel>
          <Input placeholder="Agregar"
            id="inicio-corte-dia"
            inputMode="numeric"
            disabled={consulta}
            value={dia}
            aria-invalid={Boolean(errorDia)}
            onChange={(e) => setDia(soloDigitos(e.target.value))}
          />
          {errorDia && <FieldError>{errorDia}</FieldError>}
        </Field>
      </div>
      {consulta ? (
        <NotaSoloConsulta />
      ) : (
        <p className="text-xs text-muted-foreground">Vale para los 15 indicadores territoriales y queda en la Bitácora.</p>
      )}
      {!consulta && (
        <BotonGuardar
          habilitado={cambios && !errorMeses && !errorDia}
          guardando={guardar.isPending}
          onClick={() => {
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
