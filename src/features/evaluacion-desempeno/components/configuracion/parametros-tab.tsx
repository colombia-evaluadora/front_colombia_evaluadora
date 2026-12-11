import type { ReactNode } from "react"
import { useStore } from "@tanstack/react-form"

import { TableScreenBody } from "@/components/layout/table-screen"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { useNotify } from "@/components/notice/notice-context"
import { Skeleton } from "@/components/ui/skeleton"
import { FormDisabledProvider, useAppForm } from "@/lib/forms"

import { AccionesFormulario, EncabezadoConfiguracion } from "@/features/gestion-estudiantil/configuracion/components/encabezado-configuracion"
import { useGuardarParametros } from "@/features/evaluacion-desempeno/api/mutations/configuracion"
import { useParametrosDesempenoQuery } from "@/features/evaluacion-desempeno/api/query/use-configuracion-query"
import { parametrosFormSchema } from "@/features/evaluacion-desempeno/api/schema"
import type { Parametros } from "@/features/evaluacion-desempeno/api/types"

interface Props {
  tabs: ReactNode
  aviso: ReactNode
  puedeEditar: boolean
}

/** Campos en el orden del prototipo (D.5.PAR.1), con su ayuda. */
const CAMPOS: { campo: keyof Parametros; label: string; ayuda?: string }[] = [
  { campo: "diasResolverRecursos", label: "Días para resolver recursos" },
  { campo: "diasDecidirImpedimento", label: "Días para decidir un impedimento" },
  { campo: "diasDecidirRecusacion", label: "Días para decidir una recusación" },
  { campo: "plazoInterponerRecursos", label: "Plazo para interponer recursos" },
  { campo: "diasAbrirNotificacionElectronica", label: "Días para abrir la notificación electrónica" },
  { campo: "diasFijacionEdicto", label: "Días de fijación del edicto" },
  { campo: "diasRecordatorioRecurso", label: "Días del recordatorio de recurso" },
  { campo: "grupoMinimoResultados", label: "Grupo mínimo para mostrar resultados", ayuda: "Entre 3 y 20." },
]

/**
 * Parámetros de la evaluación (D.5.PAR.1; informe, Sección 8.3): registro único de la instalación, no se crea ni se
 * elimina. Los plazos cuentan días hábiles; cada cambio queda en la Bitácora y no altera los plazos de los recursos
 * ya presentados.
 */
export function ParametrosTab({ tabs, aviso, puedeEditar }: Props) {
  const q = useParametrosDesempenoQuery()
  if (q.data) return <FormParametros key={JSON.stringify(q.data)} inicial={q.data} tabs={tabs} aviso={aviso} puedeEditar={puedeEditar} />
  return (
    <>
      <EncabezadoConfiguracion tabs={tabs}>{aviso}</EncabezadoConfiguracion>
      <TableScreenBody>{q.isError ? <ErrorNoticeBanner error={q.error} /> : <Skeleton className="h-64 w-full" />}</TableScreenBody>
    </>
  )
}

function FormParametros({ inicial, tabs, aviso, puedeEditar }: Props & { inicial: Parametros }) {
  const { notify } = useNotify()
  const guardar = useGuardarParametros()
  const form = useAppForm({
    defaultValues: inicial,
    validators: { onSubmit: parametrosFormSchema },
    onSubmit: ({ value }) =>
      guardar.mutate(value, { onSuccess: () => notify("Parámetros guardados.", { variant: "success" }) }),
  })
  const cambios = useStore(form.store, (s) => JSON.stringify(s.values) !== JSON.stringify(inicial))

  return (
    <>
      <EncabezadoConfiguracion
        tabs={tabs}
        action={
          <AccionesFormulario
            guardando={guardar.isPending}
            cambios={cambios}
            deshabilitado={!puedeEditar}
            onCancelar={() => form.reset(inicial)}
            onGuardar={() => void form.handleSubmit()}
          />
        }
      >
        {aviso}
      </EncabezadoConfiguracion>
      <TableScreenBody>
        <form
          className="flex flex-col gap-4 pt-4 pb-6"
          onSubmit={(e) => {
            e.preventDefault()
            void form.handleSubmit()
          }}
        >
          <ErrorNoticeBanner error={guardar.error} />
          <FormDisabledProvider disabled={!puedeEditar}>
            <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
              {CAMPOS.map((c) => (
                <form.AppField key={c.campo} name={c.campo}>
                  {(f) => <f.NumberField label={c.label} required valueAs="number" maxDigits={3} description={c.ayuda} />}
                </form.AppField>
              ))}
            </div>
          </FormDisabledProvider>
          <p className="text-xs text-muted-foreground">
            Los plazos cuentan días hábiles: de lunes a viernes, sin los festivos de la entidad, hasta las 11:59 p. m. Los campos
            marcados con * son obligatorios
          </p>
        </form>
      </TableScreenBody>
    </>
  )
}
