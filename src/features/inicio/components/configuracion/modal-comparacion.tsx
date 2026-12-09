import { useState } from "react"

import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { useNotify } from "@/components/notice/notice-context"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { FloppyDiskIcon, SpinnerIcon, XIcon } from "@/components/ui/icons"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"

import { useCatalogo } from "@/features/gestion-estudiantil/commons/api/use-catalogo"
import { useGuardarComparacion } from "@/features/inicio/api/mutations/configuracion"
import { useComparacionQuery } from "@/features/inicio/api/query/use-configuracion-query"
import type { ComparacionTarjeta, CompararCon } from "@/features/inicio/api/types/inicio"

function Formulario({ codigo, comparacion, onCerrar }: { codigo: string; comparacion: ComparacionTarjeta; onCerrar: () => void }) {
  const { notify } = useNotify()
  const opciones = useCatalogo("COMPARAR_CON")
  const [valor, setValor] = useState<CompararCon>(comparacion.compararCon)
  const [error, setError] = useState<unknown>(null)
  const consulta = comparacion.modo === "CONSULTAR"
  const cambios = valor !== comparacion.compararCon
  const guardar = useGuardarComparacion({
    mutationConfig: {
      onSuccess: () => {
        notify("Comparación de la tarjeta guardada.")
        onCerrar()
      },
      onError: setError,
    },
  })

  return (
    <>
      <div className="flex flex-col gap-3">
        <ErrorNoticeBanner error={error} />
        <Field variant="outlined">
          <FieldLabel htmlFor="inicio-comparar-con">
            <span>
              Comparar con
              {!consulta && <span data-required-mark="">*</span>}
            </span>
          </FieldLabel>
          <Select
            items={Object.fromEntries(opciones.map((o) => [o.codigo, o.label]))}
            value={valor}
            disabled={consulta}
            onValueChange={(v) => v && setValor(v as CompararCon)}
          >
            <SelectTrigger id="inicio-comparar-con">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {opciones.map((o) => (
                <SelectItem key={o.codigo} value={o.codigo}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {!consulta && <FieldDescription>Elija con qué período se compara la cifra de esta tarjeta.</FieldDescription>}
        </Field>
        <p className="text-xs text-muted-foreground">
          {consulta
            ? "La comparación la ven todas las personas que usan esta tarjeta."
            : "El cambio lo verán todas las personas que usan esta tarjeta y queda en la Bitácora."}
        </p>
      </div>
      <DialogFooter>
        {!consulta && <p className="text-xs text-muted-foreground sm:mr-auto">Los campos marcados con * son obligatorios</p>}
        <Button type="button" variant="outline" color="neutral" disabled={guardar.isPending} onClick={onCerrar}>
          <XIcon data-icon="inline-start" />
          {cambios ? "Cancelar" : "Cerrar"}
        </Button>
        {!consulta && (
          <Button
            type="button"
            color="primary"
            variant="fill"
            disabled={!cambios || guardar.isPending}
            onClick={() => {
              setError(null)
              guardar.mutate({ codigo, compararCon: valor })
            }}
          >
            {guardar.isPending ? <SpinnerIcon data-icon="inline-start" className="animate-spin" /> : <FloppyDiskIcon data-icon="inline-start" />}
            Guardar
          </Button>
        )}
      </DialogFooter>
    </>
  )
}

/**
 * Configurar la comparación (H.1.CMP.1 y 2) o, en solo consulta, verla (H.1.CMP.3): con qué período se compara la
 * variación de una tarjeta. Rige para todas las personas que usan la tarjeta.
 */
export function ModalComparacion({ codigo, titulo, onCerrar }: { codigo: string | null; titulo: string; onCerrar: () => void }) {
  const q = useComparacionQuery(codigo)
  const consulta = q.data?.modo === "CONSULTAR"
  return (
    <Dialog open={codigo != null} onOpenChange={(abierto) => !abierto && onCerrar()}>
      {/* Sin X en la esquina: el pie ya tiene Cerrar o Cancelar (CLAUDE.md §13). */}
      <DialogContent className="sm:max-w-lg" showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>
            {consulta ? "Ver la comparación" : "Configurar la comparación"} — {titulo}
          </DialogTitle>
          <DialogDescription className="sr-only">Base de la variación frente al período anterior.</DialogDescription>
        </DialogHeader>
        {q.isError ? (
          <ErrorNoticeBanner error={q.error} />
        ) : q.data && codigo ? (
          <Formulario key={codigo} codigo={codigo} comparacion={q.data} onCerrar={onCerrar} />
        ) : (
          <Skeleton className="h-24" />
        )}
      </DialogContent>
    </Dialog>
  )
}
