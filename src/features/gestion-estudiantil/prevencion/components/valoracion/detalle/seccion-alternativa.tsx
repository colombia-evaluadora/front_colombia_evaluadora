import { FichaDatos } from "@/components/ficha-datos"
import { Badge } from "@/components/ui/badge"

import { SeccionPlegable } from "@/features/gestion-estudiantil/commons/components/seccion-plegable"
import { abreviarPersona, formatFecha } from "@/features/gestion-estudiantil/commons/utils/formatos"
import type { AlternativaValoracion, EstadoAlternativa } from "@/features/gestion-estudiantil/prevencion/api/types"

const ESTADO: Record<EstadoAlternativa, { label: string; color: "muted" | "warning" | "success" | "destructive" }> = {
  SIN_ALTERNATIVA: { label: "Sin alternativa", color: "muted" },
  ACORDADA: { label: "Acordada, sin iniciar", color: "warning" },
  INICIADA: { label: "Iniciada", color: "success" },
  CANCELADA: { label: "Cancelada", color: "destructive" },
}

/** Alternativa educativa de la valoración (G.8.VAL.3a): estado, inicio o cancelación y las canceladas anteriores. */
export function SeccionAlternativa({ alternativa: a }: { alternativa: AlternativaValoracion }) {
  const e = ESTADO[a.estado]
  return (
    <SeccionPlegable encuadrada comoSeccion titulo="Alternativa educativa" contentClassName="flex flex-col gap-4 px-4 py-4">
      <FichaDatos
        datos={[
          {
            etiqueta: "Estado",
            valor: (
              <Badge variant="soft" color={e.color}>
                <span>{e.label}</span>
              </Badge>
            ),
          },
          ...(a.alternativa_educativa
            ? [
                { etiqueta: "Alternativa acordada", valor: a.alternativa_educativa, ancho: true },
                { etiqueta: "Fecha acordada de inicio", valor: formatFecha(a.fecha_acordada) },
              ]
            : []),
          ...(a.estado === "INICIADA"
            ? [
                { etiqueta: "Fecha de inicio", valor: formatFecha(a.fecha_inicio) },
                { etiqueta: "Inicio", valor: a.inicio_a_tiempo ? "A tiempo" : "Tarde" },
                { etiqueta: "Confirmado por", valor: abreviarPersona(a.inicio_confirmado_por ?? "") },
                { etiqueta: "Evidencia de participación", valor: a.evidencia ?? "", ancho: true },
              ]
            : []),
          ...(a.estado === "CANCELADA"
            ? [
                { etiqueta: "Cancelada el", valor: formatFecha(a.cancelada_en) },
                { etiqueta: "Cancelada por", valor: abreviarPersona(a.cancelada_por ?? "") },
                { etiqueta: "Motivo de la cancelación", valor: a.motivo_cancelacion ?? "", ancho: true },
              ]
            : []),
          ...a.anteriores.map((x, i) => ({
            etiqueta: `Cancelada anterior ${i + 1}`,
            valor: `${x.alternativa_educativa} · ${x.motivo ?? ""}`,
            ancho: true,
          })),
        ]}
      />
    </SeccionPlegable>
  )
}
