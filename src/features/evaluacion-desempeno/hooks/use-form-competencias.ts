import { useRef } from "react"
import { useStore } from "@tanstack/react-form"

import { useAppForm } from "@/lib/forms"

import type { CompetenciaEscrita } from "@/features/evaluacion-desempeno/api/mutations/valoracion"
import { makeCompetenciasFormSchema } from "@/features/evaluacion-desempeno/api/schema"

export interface ValoresCompetencias {
  competencias: CompetenciaEscrita[]
  observaciones: string
}

type ModoEnvio = "borrador" | "completo"

/**
 * Formulario de puntajes, sustentos y evidencias por competencia: el borrador de la valoración del evaluador (D.2.FIC.5)
 * y la preliminar del apoyo (D.2.FIC.20). Un mismo formulario con dos salidas: «Guardar borrador» admite lo incompleto
 * y «Registrar» (o «Enviar al evaluador») exige cada competencia completa; `modo` se fija antes de validar.
 */
export function useFormCompetencias(inicial: ValoresCompetencias, etiquetaPuntaje: string, onSubmit: (valores: ValoresCompetencias, modo: ModoEnvio) => void) {
  const modo = useRef<ModoEnvio>("borrador")
  // Un schema por modo, armados con el modo fijo: el ref solo se lee dentro del validador (al enviar), nunca en render,
  // que es lo que el React Compiler no admite.
  const schemaBorrador = makeCompetenciasFormSchema(() => "borrador", etiquetaPuntaje)
  const schemaCompleto = makeCompetenciasFormSchema(() => "completo", etiquetaPuntaje)
  const form = useAppForm({
    defaultValues: inicial,
    validators: {
      onSubmit: ({ formApi }) => formApi.parseValuesWithSchema(modo.current === "completo" ? schemaCompleto : schemaBorrador),
    },
    onSubmit: ({ value }) => onSubmit(value, modo.current),
  })
  const cambios = useStore(form.store, (s) => JSON.stringify(s.values) !== JSON.stringify(inicial))
  /** Valida en el modo pedido y, si pasa, llama a `onSubmit`. */
  const enviar = (m: ModoEnvio) => {
    modo.current = m
    void form.handleSubmit()
  }
  return { form, cambios, enviar }
}

export type FormCompetencias = ReturnType<typeof useFormCompetencias>["form"]
