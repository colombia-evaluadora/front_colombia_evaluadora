import { useRef } from "react"
import { useStore } from "@tanstack/react-form"

import { useAppForm } from "@/lib/forms"

import type { CompetenciaEscrita } from "@/features/evaluacion-desempeno/api/mutations/valoracion"
import { makeCompetenciasFormSchema } from "@/features/evaluacion-desempeno/api/schema"

export interface ValoresCompetencias {
  competencias: CompetenciaEscrita[]
  observaciones: string
}

/**
 * Formulario de puntajes, sustentos y evidencias por competencia: el borrador de la valoración del evaluador (D.2.FIC.5)
 * y la preliminar del apoyo (D.2.FIC.20). Un mismo formulario con dos salidas: «Guardar borrador» admite lo incompleto
 * y «Registrar» (o «Enviar al evaluador») exige cada competencia completa; `modo` se fija antes de validar.
 */
export function useFormCompetencias(inicial: ValoresCompetencias, etiquetaPuntaje: string, onSubmit: (valores: ValoresCompetencias, modo: "borrador" | "completo") => void) {
  const modo = useRef<"borrador" | "completo">("borrador")
  const form = useAppForm({
    defaultValues: inicial,
    validators: { onSubmit: makeCompetenciasFormSchema(() => modo.current, etiquetaPuntaje) },
    onSubmit: ({ value }) => onSubmit(value, modo.current),
  })
  const cambios = useStore(form.store, (s) => JSON.stringify(s.values) !== JSON.stringify(inicial))
  /** Valida en el modo pedido y, si pasa, llama a `onSubmit`. */
  const enviar = (m: "borrador" | "completo") => {
    modo.current = m
    void form.handleSubmit()
  }
  return { form, cambios, enviar }
}

export type FormCompetencias = ReturnType<typeof useFormCompetencias>["form"]

