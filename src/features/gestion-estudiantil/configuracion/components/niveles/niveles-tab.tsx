import type { ReactNode } from "react"

import { TableScreenBody } from "@/components/layout/table-screen"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { InfoIcon } from "@/components/ui/icons"
import { Skeleton } from "@/components/ui/skeleton"

import { useNivelesConvivenciaQuery } from "@/features/gestion-estudiantil/configuracion/api/query/use-configuracion-query"
import { CampoNumerico, REJILLA_CAMPOS } from "@/features/gestion-estudiantil/configuracion/components/campo-numerico"
import { EncabezadoConfiguracion } from "@/features/gestion-estudiantil/configuracion/components/encabezado-configuracion"

interface Props {
  tabs: ReactNode
  establecimiento: number | null
}

const aTexto = (v: number | string | null) => (v == null ? "" : String(Number(v)))
const sinCambio = () => {}

/** Niveles de convivencia (§3.6): solo consulta; los umbrales se fijan con el engranaje de la tarjeta del Inicio. */
export function NivelesTab({ tabs, establecimiento }: Props) {
  const { data, isPending, error } = useNivelesConvivenciaQuery(establecimiento)

  if (establecimiento == null || isPending || !data) {
    return (
      <>
        <EncabezadoConfiguracion tabs={tabs} />
        <TableScreenBody>
          {error ? <ErrorNoticeBanner error={error} /> : <Skeleton className="h-16 w-full max-w-md" />}
        </TableScreenBody>
      </>
    )
  }
  return (
    <>
      <EncabezadoConfiguracion tabs={tabs} />
      <TableScreenBody>
        <div className="flex flex-col gap-4 pb-6">
          <Alert>
            <InfoIcon aria-hidden="true" />
            <AlertDescription>
              El nivel de convivencia del establecimiento es el porcentaje de estudiantes involucrados en casos de convivencia; sin
              umbrales no se muestra el nivel. Los cambia el Administrador del establecimiento desde el engranaje de la tarjeta
              Convivencia por tipo de situación del Inicio.
            </AlertDescription>
          </Alert>
          <div className={REJILLA_CAMPOS}>
            <CampoNumerico
              id="niveles-medio"
              label="Umbral del nivel Medio (%)"
              inputMode="decimal"
              required={false}
              disabled
              value={aTexto(data.umbral_medio)}
              ayuda="Desde este porcentaje el nivel es Medio."
              onChange={sinCambio}
            />
            <CampoNumerico
              id="niveles-alto"
              label="Umbral del nivel Alto (%)"
              inputMode="decimal"
              required={false}
              disabled
              value={aTexto(data.umbral_alto)}
              ayuda="Desde este porcentaje el nivel es Alto."
              onChange={sinCambio}
            />
          </div>
        </div>
      </TableScreenBody>
    </>
  )
}
