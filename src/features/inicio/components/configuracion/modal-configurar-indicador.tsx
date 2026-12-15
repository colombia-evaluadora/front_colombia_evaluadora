import { useState } from "react"
import { useStore } from "@tanstack/react-form"
import { z } from "zod"

import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { useNotify } from "@/components/notice/notice-context"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { FloppyDiskIcon, LockIcon, SpinnerIcon, XIcon } from "@/components/ui/icons"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { FormDisabledProvider, useAppForm } from "@/lib/forms"

import { useGuardarConfiguracionIndicador } from "@/features/inicio/api/mutations/configuracion"
import { useConfiguracionIndicadorQuery } from "@/features/inicio/api/query/use-configuracion-query"
import type { ConfiguracionIndicador } from "@/features/inicio/api/types/inicio"

const FORM_ID = "inicio-configurar-indicador"

/** Umbral: hasta 3 enteros y un decimal, con coma o punto («70,5»). */
const aDecimal = (v: string) => {
  const limpio = v.replace(".", ",").replace(/[^\d,]/g, "")
  const [entero = "", decimal] = limpio.split(",")
  return decimal === undefined ? entero.slice(0, 3) : `${entero.slice(0, 3)},${decimal.slice(0, 1)}`
}
const aNumero = (v: string) => (v.trim() === "" ? null : Number(v.replace(",", ".")))
const aTexto = (n: number | null) => (n == null ? "" : String(n).replace(".", ","))

/** Campo de solo lectura con candado (CLAUDE.md §13). */
function CampoSoloLectura({ id, label, valor, descripcion }: { id: string; label: string; valor: string; descripcion?: string | null }) {
  return (
    <Field variant="outlined" data-disabled>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <div className="relative">
        <Input placeholder="Agregar" id={id} value={valor || "—"} disabled readOnly className="pr-9" />
        <LockIcon aria-hidden className="absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" />
      </div>
      {descripcion && <FieldDescription>{descripcion}</FieldDescription>}
    </Field>
  )
}

function esquema(config: ConfiguracionIndicador) {
  return z
    .object({ plazo: z.string(), medio: z.string(), alto: z.string() })
    .superRefine((v, ctx) => {
      const plazo = config.plazo
      if (plazo?.editable) {
        const n = Number(v.plazo)
        if (v.plazo.trim() === "") ctx.addIssue({ code: "custom", path: ["plazo"], message: `${plazo.rotulo} es obligatorio.` })
        else if (!Number.isInteger(n) || n < plazo.min || n > plazo.max)
          ctx.addIssue({ code: "custom", path: ["plazo"], message: `Debe estar entre ${plazo.min} y ${plazo.max} días hábiles.` })
      }
      if (!config.umbrales) return
      const medio = aNumero(v.medio)
      const alto = aNumero(v.alto)
      if ((medio == null) !== (alto == null)) {
        const path = medio == null ? "medio" : "alto"
        ctx.addIssue({ code: "custom", path: [path], message: "Complete los dos niveles o ninguno." })
        return
      }
      for (const [k, n] of [["medio", medio], ["alto", alto]] as const) {
        if (n != null && (n < 0 || n > 100)) ctx.addIssue({ code: "custom", path: [k], message: "Debe estar entre 0 y 100." })
      }
      if (medio != null && alto != null && medio >= alto) {
        ctx.addIssue({ code: "custom", path: ["medio"], message: "Nivel Medio desde debe ser menor que Nivel Alto desde" })
      }
    })
}

function Formulario({ codigo, config, onCerrar }: { codigo: string; config: ConfiguracionIndicador; onCerrar: () => void }) {
  const { notify } = useNotify()
  const [error, setError] = useState<unknown>(null)
  const consulta = config.modo === "CONSULTAR"
  const inicial = { plazo: config.plazo ? String(config.plazo.valor) : "", medio: aTexto(config.umbralMedio), alto: aTexto(config.umbralAlto) }
  const guardar = useGuardarConfiguracionIndicador({
    mutationConfig: {
      onSuccess: () => {
        notify("Configuración del indicador guardada.")
        onCerrar()
      },
      onError: setError,
    },
  })
  const schema = esquema(config)
  const form = useAppForm({
    defaultValues: inicial,
    validators: { onChange: schema, onSubmit: schema },
    onSubmit: ({ value }) => {
      setError(null)
      guardar.mutate({
        codigo,
        plazo: config.plazo?.editable ? Number(value.plazo) : null,
        umbralMedio: aNumero(value.medio),
        umbralAlto: aNumero(value.alto),
      })
    },
  })
  const valores = useStore(form.store, (s) => s.values)
  // Guardar sin cambios = deshabilitado; sin cambios, «Cerrar» en lugar de «Cancelar» (CLAUDE.md §13).
  const cambios = JSON.stringify(valores) !== JSON.stringify(inicial)

  return (
    <>
      <form
        id={FORM_ID}
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          void form.handleSubmit()
        }}
      >
        <ErrorNoticeBanner error={error} />
        {config.textoLectura && <p className="text-xs text-muted-foreground">{config.textoLectura}</p>}
        <FormDisabledProvider disabled={consulta}>
          {config.plazo && (!config.plazo.editable || consulta) && (
            <CampoSoloLectura
              id="inicio-plazo"
              label={config.plazo.rotulo}
              valor={inicial.plazo}
              descripcion={config.plazo.nota}
            />
          )}
          {config.plazo?.editable && !consulta && (
            <form.AppField name="plazo">
              {(f) => (
                <f.NumberField label={config.plazo!.rotulo} required maxDigits={3} />
              )}
            </form.AppField>
          )}
          {config.umbrales && (
            <div className="flex flex-col gap-2">
              {consulta ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  <CampoSoloLectura id="inicio-medio" label="Nivel Medio desde (%)" valor={inicial.medio} />
                  <CampoSoloLectura id="inicio-alto" label="Nivel Alto desde (%)" valor={inicial.alto} />
                </div>
              ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                <form.AppField name="medio">
                  {(f) => <f.TextField label="Nivel Medio desde (%) · opcional" transform={aDecimal} placeholder="Agregar" />}
                </form.AppField>
                <form.AppField name="alto">
                  {(f) => <f.TextField label="Nivel Alto desde (%) · opcional" transform={aDecimal} placeholder="Agregar" />}
                </form.AppField>
              </div>
              )}
              <p className="text-xs text-muted-foreground">
                Bajo: por debajo de Nivel Medio. Nivel Medio debe ser menor que Nivel Alto.
              </p>
              <p className="text-xs text-muted-foreground">
                Si los deja vacíos, la tarjeta muestra solo la cifra, sin nivel; complete los dos o ninguno.
              </p>
            </div>
          )}
        </FormDisabledProvider>
        {!consulta && <p className="text-xs text-muted-foreground">El cambio rige para lo que se calcule desde ahora y queda en la Bitácora.</p>}
      </form>
      <DialogFooter>
        {config.plazo?.editable && !consulta && <p className="text-xs text-muted-foreground sm:mr-auto">Los campos marcados con * son obligatorios</p>}
        <Button type="button" variant="outline" color="neutral" disabled={guardar.isPending} onClick={onCerrar}>
          <XIcon data-icon="inline-start" />
          {cambios && !consulta ? "Cancelar" : "Cerrar"}
        </Button>
        {!consulta && (
          <Button type="submit" form={FORM_ID} color="primary" variant="fill" disabled={!cambios || guardar.isPending}>
            {guardar.isPending ? (
              <SpinnerIcon data-icon="inline-start" className="animate-spin" />
            ) : (
              <FloppyDiskIcon data-icon="inline-start" />
            )}
            Guardar
          </Button>
        )}
      </DialogFooter>
    </>
  )
}

/**
 * Configurar indicador (H.1.IND.CNF.1 y 3 y sus letras) o, en solo consulta, Ver configuración (H.1.IND.CNF.2 y
 * 3): el plazo del indicador cuando lo tiene y los umbrales Nivel Medio desde y Nivel Alto desde (Regla 47).
 */
export function ModalConfigurarIndicador({
  codigo,
  titulo,
  onCerrar,
}: {
  codigo: string | null
  titulo: string
  onCerrar: () => void
}) {
  const config = useConfiguracionIndicadorQuery(codigo)
  const consulta = config.data?.modo === "CONSULTAR"
  return (
    <Dialog open={codigo != null} onOpenChange={(abierto) => !abierto && onCerrar()}>
      {/* Sin X en la esquina: el pie ya tiene Cerrar o Cancelar (CLAUDE.md §13). */}
      <DialogContent className="sm:max-w-lg" showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>
            {consulta ? "Ver configuración" : "Configurar indicador"} — {titulo}
          </DialogTitle>
          <DialogDescription className="sr-only">Plazo y umbrales del nivel de la tarjeta.</DialogDescription>
        </DialogHeader>
        {config.isError ? (
          <ErrorNoticeBanner error={config.error} />
        ) : config.data && codigo ? (
          <Formulario key={codigo} codigo={codigo} config={config.data} onCerrar={onCerrar} />
        ) : (
          <Skeleton className="h-32" />
        )}
      </DialogContent>
    </Dialog>
  )
}
