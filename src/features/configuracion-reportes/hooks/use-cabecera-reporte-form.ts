import { useStore } from "@tanstack/react-form"

import { useAppForm } from "@/lib/forms"

import { cabeceraReporteSchema } from "@/features/configuracion-reportes/api/schema-reportes-externos"
import type { CabeceraReporteValores } from "@/features/configuracion-reportes/api/types-reportes-externos"

export const CABECERA_VACIA: CabeceraReporteValores = { nombre: "", sistemaDestino: "", unidad: "", formato: "", periodicidad: "", vigenteDesde: "" }

/** Formulario de la cabecera de un reporte externo (crear y configurar); `hayCambios` compara contra lo cargado. */
export function useCabeceraReporteForm({ inicial, onGuardar }: { inicial: CabeceraReporteValores; onGuardar: (v: CabeceraReporteValores) => void }) {
  const form = useAppForm({
    defaultValues: inicial,
    validators: { onSubmit: cabeceraReporteSchema },
    onSubmit: ({ value }) => onGuardar(value),
  })
  const valores = useStore(form.store, (s) => s.values)
  const hayCambios = JSON.stringify(valores) !== JSON.stringify(inicial)
  return { form, hayCambios }
}

export type CabeceraReporteForm = ReturnType<typeof useCabeceraReporteForm>["form"]
