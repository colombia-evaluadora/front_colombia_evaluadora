import { useMemo } from "react"

import { FormDisabledProvider } from "@/lib/forms/form-disabled-provider"

import { useListaPkQuery } from "@/features/configuracion-reportes/api/query/use-reportes-externos-query"
import { LIMITES_REPORTE, type OpcionLista } from "@/features/configuracion-reportes/api/types-reportes-externos"
import type { CabeceraReporteForm } from "@/features/configuracion-reportes/hooks/use-cabecera-reporte-form"
import { CampoSoloLectura } from "@/features/evaluacion-desempeno/components/campos"

const aOpciones = (lista: OpcionLista[] | undefined) => (lista ?? []).map((o) => ({ value: String(o.id), label: o.nombre }))

/**
 * Campos de la cabecera de un reporte externo (R.3.REP.4 y CFG.1). `version` solo se pasa al configurar: la asigna el sistema.
 * Las listas de unidad y formato salen de `/select/:CATEGORIA`.
 */
export function CamposCabeceraReporte({
  form,
  version,
  soloLectura = false,
  cambiaUnidad = true,
}: {
  form: CabeceraReporteForm
  version?: string
  soloLectura?: boolean
  cambiaUnidad?: boolean
}) {
  const unidades = useListaPkQuery("UNIDAD_REPORTE")
  const formatos = useListaPkQuery("FORMATO_ARCHIVO_REPORTE")
  const opcionesUnidad = useMemo(() => aOpciones(unidades.data), [unidades.data])
  const opcionesFormato = useMemo(() => aOpciones(formatos.data), [formatos.data])

  return (
    <FormDisabledProvider disabled={soloLectura}>
      <form.AppField name="nombre">
        {(f) => <f.TextField label="Nombre" required maxLength={LIMITES_REPORTE.nombreMax} showCounter />}
      </form.AppField>
      <form.AppField name="sistemaDestino">
        {(f) => <f.TextField label="Sistema destino" required maxLength={LIMITES_REPORTE.sistemaMax} />}
      </form.AppField>
      <form.AppField name="unidad">
        {(f) => <f.SelectField label="Unidad de reporte" required options={opcionesUnidad} disabled={soloLectura || !cambiaUnidad} />}
      </form.AppField>
      <form.AppField name="formato">{(f) => <f.SelectField label="Formato del archivo" required options={opcionesFormato} />}</form.AppField>
      <form.AppField name="periodicidad">
        {(f) => <f.TextField label="Periodicidad" maxLength={LIMITES_REPORTE.periodicidadMax} />}
      </form.AppField>
      {version != null ? <CampoSoloLectura id="reporte-version" label="Versión de la estructura" valor={version} required /> : null}
      <form.AppField name="vigenteDesde">{(f) => <f.DateField label="Vigente desde" required />}</form.AppField>
    </FormDisabledProvider>
  )
}
